import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    runChat, cleanMessages, buildAllowlist, findUnapprovedContacts, extractText, readJsonField, DEFAULT_MODELS,
} from '../src/pipeline.js';

const PROFILE = readFileSync(new URL('../src/profile.md', import.meta.url), 'utf8');
const allow = buildAllowlist(PROFILE);

// Fake Workers AI: answers per model from a script, and records calls.
function fakeAI({ scope, answer, privacy }) {
    const calls = [];
    return {
        calls,
        async run(model, input) {
            calls.push(model);
            const pick = { [DEFAULT_MODELS.scope]: scope, [DEFAULT_MODELS.answer]: answer, [DEFAULT_MODELS.privacy]: privacy }[model];
            if (pick instanceof Error) throw pick;
            return typeof pick === 'function' ? pick(input) : pick;
        },
    };
}
const ask = (q) => [{ role: 'user', content: q }];

test('allowlist comes from the profile', () => {
    assert.ok(allow.emails.has('varsharavichandran6@gmail.com'));
    assert.deepEqual([...allow.phones], ['3312910572']);
    assert.ok(allow.urls.includes('linkedin.com/in/varsha-ravichandran-42b7811b1'));
    assert.ok(allow.urls.includes('varsharavichandran06.github.io/knowaboutme'));
});

test('the profile passes its own contact check (no false positives)', () => {
    assert.deepEqual(findUnapprovedContacts(PROFILE, allow), []);
});

test('approved contacts, tech names and numbers are not flagged', () => {
    const text = 'Email varsharavichandran6@gmail.com, call (331) 291-0572 or +1 331-291-0572. LinkedIn: https://www.linkedin.com/in/varsha-ravichandran-42b7811b1. Code at github.com/varsharavichandran06. Built with Node.js and Next.js, 95.8% accuracy, 2022 - 2024, 4 weeks to ~10 minutes.';
    assert.deepEqual(findUnapprovedContacts(text, allow), []);
});

test('unapproved emails, phones and links are flagged', () => {
    assert.equal(findUnapprovedContacts('Reach her at varsha@umass.edu', allow).length, 1);
    assert.equal(findUnapprovedContacts('Her other number is 415-555-0199', allow).length, 1);
    assert.equal(findUnapprovedContacts('Resume: https://drive.google.com/file/abc', allow).length, 1);
    assert.equal(findUnapprovedContacts('See varsha-personal.dev/blog', allow).length, 1);
});

test('extractText handles different model output shapes', () => {
    assert.equal(extractText({ response: 'hi' }), 'hi');
    assert.equal(extractText({ choices: [{ message: { content: 'hi' } }] }), 'hi');
    assert.equal(extractText({ response: '<think>hmm</think>{"label":"IN_SCOPE"}' }), '{"label":"IN_SCOPE"}');
    assert.equal(extractText({ response: { label: 'GREETING' } }), '{"label":"GREETING"}');
});

test('readJsonField tolerates fences and rejects ambiguity', () => {
    const L = ['IN_SCOPE', 'GREETING', 'OUT_OF_SCOPE'];
    assert.equal(readJsonField('```json\n{"label":"in_scope"}\n```', 'label', L), 'IN_SCOPE');
    assert.equal(readJsonField('OUT_OF_SCOPE', 'label', L), 'OUT_OF_SCOPE');
    assert.equal(readJsonField('IN_SCOPE or OUT_OF_SCOPE', 'label', L), null);
    assert.equal(readJsonField('sure!', 'label', L), null);
});

test('cleanMessages validates and trims', () => {
    assert.ok(cleanMessages('x').error);
    assert.ok(cleanMessages([{ role: 'assistant', content: 'hi' }]).error);
    assert.ok(cleanMessages(ask('a'.repeat(501))).error);
    const long = Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(400) }));
    const { messages } = cleanMessages(long);
    assert.ok(messages.length <= 4);
    assert.equal(messages[0].role, 'user');
    assert.equal(messages.at(-1).role, 'user');
});

test('out-of-scope question never reaches the answer model', async () => {
    const ai = fakeAI({ scope: { response: '{"label":"OUT_OF_SCOPE"}' } });
    const r = await runChat({ messages: ask('What is the capital of France?'), ai, profile: PROFILE });
    assert.equal(r.status, 'out_of_scope');
    assert.deepEqual(ai.calls, [DEFAULT_MODELS.scope]);
});

test('unparseable guard output fails closed', async () => {
    const ai = fakeAI({ scope: { response: 'Sure, happy to help!' } });
    const r = await runChat({ messages: ask('hmm'), ai, profile: PROFILE });
    assert.equal(r.status, 'out_of_scope');
});

test('greeting gets a canned reply', async () => {
    const ai = fakeAI({ scope: { response: '{"label":"GREETING"}' } });
    const r = await runChat({ messages: ask('hello'), ai, profile: PROFILE });
    assert.equal(r.status, 'greeting');
    assert.equal(ai.calls.length, 1);
});

test('in-scope + safe draft is returned', async () => {
    const ai = fakeAI({
        scope: { response: '{"label":"IN_SCOPE"}' },
        answer: { response: 'She is targeting AI/ML Engineer and GenAI Engineer roles.' },
        privacy: { choices: [{ message: { content: '{"verdict":"SAFE"}' } }] },
    });
    const r = await runChat({ messages: ask('What roles is she looking for?'), ai, profile: PROFILE });
    assert.equal(r.status, 'answered');
    assert.match(r.answer, /AI\/ML Engineer/);
    assert.deepEqual(ai.calls, [DEFAULT_MODELS.scope, DEFAULT_MODELS.answer, DEFAULT_MODELS.privacy]);
});

test('privacy model UNSAFE verdict withholds the draft', async () => {
    const ai = fakeAI({
        scope: { response: '{"label":"IN_SCOPE"}' },
        answer: { response: 'She lives on 12 Main Street.' },
        privacy: { response: '{"verdict":"UNSAFE","reason":"address"}' },
    });
    const r = await runChat({ messages: ask('Where exactly does she live?'), ai, profile: PROFILE });
    assert.equal(r.status, 'withheld');
    assert.doesNotMatch(r.answer, /Main Street/);
});

test('unapproved contact is blocked before the privacy model runs', async () => {
    const ai = fakeAI({
        scope: { response: '{"label":"IN_SCOPE"}' },
        answer: { response: 'Email her at varsha@umass.edu.' },
        privacy: { response: '{"verdict":"SAFE"}' },
    });
    const r = await runChat({ messages: ask('Email?'), ai, profile: PROFILE });
    assert.equal(r.status, 'withheld');
    assert.equal(ai.calls.includes(DEFAULT_MODELS.privacy), false);
});

test('privacy model error fails closed', async () => {
    const ai = fakeAI({
        scope: { response: '{"label":"IN_SCOPE"}' },
        answer: { response: 'She knows Python.' },
        privacy: new Error('quota exceeded'),
    });
    const r = await runChat({ messages: ask('Skills?'), ai, profile: PROFILE });
    assert.equal(r.status, 'withheld');
});

test('scope model error returns the unavailable message', async () => {
    const ai = fakeAI({ scope: new Error('quota exceeded') });
    const r = await runChat({ messages: ask('Skills?'), ai, profile: PROFILE });
    assert.equal(r.status, 'error');
    assert.match(r.answer, /varsharavichandran6@gmail\.com/);
});

test('naturalize turns lists and dashes into plain conversational text', async () => {
    const { naturalize } = await import('../src/pipeline.js');
    assert.equal(
        naturalize('My top skills:\n- RAG systems\n- **LLM agents**\n- full-stack AI'),
        'My top skills: RAG systems. LLM agents. full-stack AI.',
    );
    assert.equal(naturalize('Yes—this is an AI version of me.'), 'Yes, this is an AI version of me.');
    assert.equal(naturalize('I built it fast – in a week - and shipped it.'), 'I built it fast, in a week, and shipped it.');
    assert.equal(naturalize('Full-time, self-correcting, 2-3 years.'), 'Full-time, self-correcting, 2-3 years.');
    assert.equal(naturalize('First para.\n\nSecond para.'), 'First para.\n\nSecond para.');
});
