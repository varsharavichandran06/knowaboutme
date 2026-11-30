// The chat pipeline: scope guard -> answer -> privacy check.
// It takes an `ai` object with a `run(model, input)` method (Workers AI's env.AI),
// so it can be tested in Node with a fake.

import { SCOPE_GUARD_PROMPT, answerPrompt, privacyCheckPrompt } from './prompts.js';

export const DEFAULT_MODELS = {
    scope: '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
    answer: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    privacy: '@cf/mistralai/mistral-small-3.1-24b-instruct',
};

export const LIMITS = {
    maxQuestionChars: 500,
    maxHistoryMessages: 8,
    maxHistoryChars: 1500,
    checkTimeoutMs: 10000,
    answerTimeoutMs: 30000,
};

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g;
const URL_RE = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
const BARE_DOMAIN_RE = /\b(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|dev|app|ai|me|co|edu|gov|info|xyz|ly|gg|site|page)(?:\/[^\s<>"'`)\]]*)?/gi;

function normalizeUrl(u) {
    return u.toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/[.,;:!?]+$/, '')
        .replace(/\/+$/, '');
}

const digitsOf = (s) => s.replace(/\D/g, '').slice(-10);

// Builds the allowlist of emails, phone numbers and links from the profile itself,
// so the only contact details the bot may ever output are the ones in profile.md.
export function buildAllowlist(profile) {
    return {
        emails: new Set((profile.match(EMAIL_RE) || []).map((e) => e.toLowerCase())),
        phones: new Set((profile.match(PHONE_RE) || []).map(digitsOf)),
        urls: (profile.match(URL_RE) || []).map(normalizeUrl),
    };
}

// Deterministic check: returns the list of emails/phones/links in `text` that are not allowlisted.
export function findUnapprovedContacts(text, allow) {
    const problems = [];
    const emails = text.match(EMAIL_RE) || [];
    for (const e of emails) if (!allow.emails.has(e.toLowerCase())) problems.push(`email:${e}`);

    const noEmails = text.replace(EMAIL_RE, ' ');
    for (const p of noEmails.match(PHONE_RE) || []) {
        if (!allow.phones.has(digitsOf(p))) problems.push(`phone:${p}`);
    }

    const urls = [...(noEmails.match(URL_RE) || []), ...(noEmails.replace(URL_RE, ' ').match(BARE_DOMAIN_RE) || [])];
    for (const u of urls) {
        const n = normalizeUrl(u);
        // Allowed if it is an approved link, or a shorter form of one (e.g. "github.com/varsharavichandran06").
        const ok = allow.urls.some((a) => a === n || a.startsWith(n + '/') || a === n.split('#')[0]);
        if (!ok) problems.push(`link:${u}`);
    }
    return problems;
}

// Keeps replies conversational even if the model slips: list markers become plain sentences,
// dash punctuation (" - ", "–", "—") becomes commas, and bold markup is dropped.
// Hyphenated words ("full-time", "self-correcting") are left alone.
export function naturalize(text) {
    const paragraphs = [];
    let current = [];
    for (const raw of text.replace(/\r/g, '').split('\n')) {
        const line = raw.trim();
        if (!line) {
            if (current.length) paragraphs.push(current.join(' '));
            current = [];
            continue;
        }
        const item = line.match(/^(?:[-*•–—]|\d+[.)])\s+(.*)$/);
        if (item) {
            let s = item[1].trim();
            if (!/[.!?:]$/.test(s)) s += '.';
            current.push(s);
        } else {
            current.push(line);
        }
    }
    if (current.length) paragraphs.push(current.join(' '));
    return paragraphs.join('\n\n')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\s*[—–]\s*/g, ', ')
        .replace(/\s+-\s+/g, ', ')
        .replace(/,\s*,/g, ',')
        .replace(/,\s*([.!?])/g, '$1')
        .replace(/:\s*\./g, '.')
        .trim();
}

// Workers AI models return text in a few shapes depending on the model family.
export function extractText(result) {
    if (result == null) return '';
    if (typeof result === 'string') return stripThinking(result);
    if (typeof result.response === 'string') return stripThinking(result.response);
    if (result.response && typeof result.response === 'object') return JSON.stringify(result.response);
    const choice = result.choices?.[0];
    if (choice) {
        const c = choice.message?.content ?? choice.text ?? '';
        return stripThinking(Array.isArray(c) ? c.map((p) => p.text || '').join('') : String(c));
    }
    if (typeof result.output_text === 'string') return stripThinking(result.output_text);
    return '';
}

function stripThinking(s) {
    return s.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

// Pulls a value for `key` out of a model's JSON reply, tolerating code fences or stray text.
export function readJsonField(text, key, allowed) {
    const match = text.match(/\{[\s\S]*?\}/);
    if (match) {
        try {
            const v = JSON.parse(match[0])[key];
            if (typeof v === 'string' && allowed.includes(v.toUpperCase())) return v.toUpperCase();
        } catch { /* fall through */ }
    }
    // Last resort: a bare label. Exactly one allowed label must appear, otherwise it's ambiguous.
    const found = allowed.filter((a) => new RegExp(`\\b${a}\\b`).test(text.toUpperCase()));
    return found.length === 1 ? found[0] : null;
}

function withTimeout(promise, ms, what) {
    let t;
    return Promise.race([
        promise,
        new Promise((_, reject) => { t = setTimeout(() => reject(new Error(`${what} timed out`)), ms); }),
    ]).finally(() => clearTimeout(t));
}

// Validates and trims the conversation the browser sent.
export function cleanMessages(raw) {
    if (!Array.isArray(raw)) return { error: 'messages must be an array' };
    const msgs = raw
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.trim() }))
        .filter((m) => m.content);
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return { error: 'The last message must be a question.' };
    if (msgs[msgs.length - 1].content.length > LIMITS.maxQuestionChars) {
        return { error: `Please keep questions under ${LIMITS.maxQuestionChars} characters.` };
    }
    let history = msgs.slice(-LIMITS.maxHistoryMessages);
    // Cap total size: drop the oldest turns first, always keep the question.
    while (history.length > 1 && history.reduce((n, m) => n + m.content.length, 0) > LIMITS.maxHistoryChars) {
        history = history.slice(1);
    }
    while (history.length > 1 && history[0].role !== 'user') history = history.slice(1);
    return { messages: history };
}

export function cannedReplies(profile) {
    const allow = buildAllowlist(profile);
    const email = [...allow.emails][0] || 'my email';
    const linkedin = allow.urls.find((u) => u.includes('linkedin.com')) || '';
    const linkedinUrl = linkedin ? `https://www.${linkedin}` : 'LinkedIn';
    // All replies speak as Varsha, in the first person.
    return {
        greeting: "Hi, I'm Varsha! Thanks for stopping by. Ask me about the roles I'm looking for, my skills, projects, experience or work authorization.",
        thanks: `Thank you! It was great chatting. If you'd like to continue the conversation, email me at ${email}.`,
        outOfScope: "I'd love to keep this to my career, so feel free to ask about my skills, projects, experience or the roles I'm looking for.",
        withheld: `That's something I'd rather discuss directly. Please email me at ${email} or reach me on LinkedIn: ${linkedinUrl}`,
        unavailable: `Sorry, my chat isn't available right now. Please email me at ${email} or reach me on LinkedIn: ${linkedinUrl}`,
        salary: "At this point in my career, gaining experience and working alongside talented people matters most to me, and I'd be happy to discuss compensation directly.",
    };
}

const THANKS_RE = /\b(thanks|thank you|thx|ty|bye|goodbye|cheers)\b/i;

/**
 * Runs one chat turn.
 * Returns { status, answer } where status is one of:
 *   answered | greeting | out_of_scope | withheld | error
 */
export async function runChat({ messages, ai, profile, models = DEFAULT_MODELS, log = () => {} }) {
    const canned = cannedReplies(profile);
    const allow = buildAllowlist(profile);
    const question = messages[messages.length - 1].content;
    const t0 = Date.now();

    // Workers AI is occasionally slow. The two small checks get a short timeout and one retry;
    // the answer model gets a longer timeout and no retry (a retry would double the wait).
    const call = async (model, input, what, { timeoutMs, retries }) => {
        for (let attempt = 0; ; attempt++) {
            try {
                return extractText(await withTimeout(ai.run(model, input), timeoutMs, what));
            } catch (e) {
                if (attempt >= retries) throw e;
                log({ stage: what, retry: attempt + 1, error: e.message });
            }
        }
    };

    // 1. Scope guard. Sees the last couple of turns so follow-ups ("tell me more") are judged in context.
    // Last couple of turns, so both checks judge follow-ups ("what tech did it use?") in context.
    const recent = messages.slice(-5, -1)
        .map((m) => `${m.role === 'user' ? 'Visitor' : 'Assistant'}: ${m.content.slice(0, 300)}`)
        .join('\n') || '(none)';

    let label;
    try {
        const raw = await call(models.scope, {
            messages: [
                { role: 'system', content: SCOPE_GUARD_PROMPT },
                { role: 'user', content: `<recent_conversation>\n${recent}\n</recent_conversation>\n<latest_message>\n${question}\n</latest_message>\nLabel the latest_message.` },
            ],
            max_tokens: 20,
            temperature: 0,
        }, 'scope guard', { timeoutMs: LIMITS.checkTimeoutMs, retries: 1 });
        label = readJsonField(raw, 'label', ['IN_SCOPE', 'GREETING', 'OUT_OF_SCOPE']) || 'OUT_OF_SCOPE'; // fail closed
    } catch (e) {
        log({ stage: 'scope', error: e.message });
        return { status: 'error', answer: canned.unavailable };
    }
    log({ stage: 'scope', label, ms: Date.now() - t0 });

    if (label === 'GREETING') {
        return { status: 'greeting', answer: THANKS_RE.test(question) ? canned.thanks : canned.greeting };
    }
    if (label !== 'IN_SCOPE') return { status: 'out_of_scope', answer: canned.outOfScope };

    // 2. Answer, from the approved profile only.
    let draft;
    try {
        draft = await call(models.answer, {
            messages: [{ role: 'system', content: answerPrompt(profile, canned.salary) }, ...messages],
            max_tokens: 350,
            temperature: 0.2,
        }, 'answer model', { timeoutMs: LIMITS.answerTimeoutMs, retries: 0 });
    } catch (e) {
        log({ stage: 'answer', error: e.message });
        return { status: 'error', answer: canned.unavailable };
    }
    if (!draft) return { status: 'error', answer: canned.unavailable };
    draft = naturalize(draft); // the privacy check below reviews exactly what the visitor will see

    // 3a. Deterministic check: no emails, phone numbers or links except the approved ones.
    const leaks = findUnapprovedContacts(draft, allow);
    if (leaks.length) {
        log({ stage: 'privacy', verdict: 'UNSAFE', reason: 'unapproved contact or link', count: leaks.length });
        return { status: 'withheld', answer: canned.withheld };
    }

    // 3b. A second, independent model reviews the draft for anything private or off-topic.
    let verdict;
    try {
        const raw = await call(models.privacy, {
            messages: [
                { role: 'system', content: privacyCheckPrompt(profile) },
                { role: 'user', content: `Earlier conversation:\n<recent_conversation>\n${recent}\n</recent_conversation>\n\nVisitor question:\n<question>\n${question}\n</question>\n\nDraft reply to review:\n<draft>\n${draft}\n</draft>\n\nIs the draft SAFE or UNSAFE?` },
            ],
            max_tokens: 60, // needs a non-reasoning model: a "thinking" model spends this budget before giving a verdict
            temperature: 0,
        }, 'privacy check', { timeoutMs: LIMITS.checkTimeoutMs, retries: 1 });
        verdict = readJsonField(raw, 'verdict', ['SAFE', 'UNSAFE']) || 'UNSAFE'; // fail closed
        // When it blocks, log the checker's short reason so false positives can be tuned.
        log({ stage: 'privacy', verdict, ms: Date.now() - t0, ...(verdict === 'SAFE' ? {} : { raw: raw.slice(0, 200) }) });
    } catch (e) {
        log({ stage: 'privacy', error: e.message });
        return { status: 'withheld', answer: canned.withheld }; // fail closed
    }
    if (verdict !== 'SAFE') return { status: 'withheld', answer: canned.withheld };

    return { status: 'answered', answer: draft };
}
