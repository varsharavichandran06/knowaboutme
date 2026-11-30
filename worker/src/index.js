// Cloudflare Worker: POST /api/chat
// Answers questions about Varsha. Models are set per stage in wrangler.toml (OpenAI or Workers AI).

import PROFILE from './profile.md';
import { runChat, cleanMessages, cannedReplies, DEFAULT_MODELS } from './pipeline.js';
import { makeModelRunner } from './providers.js';

function corsHeaders(origin) {
    return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
    };
}

function json(body, status, origin) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', ...(origin ? corsHeaders(origin) : {}) },
    });
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const origin = request.headers.get('Origin') || '';
        const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
        // Any local dev server is fine: localhost, or a private home/office network address (10.x, 192.168.x, 172.16-31.x),
        // which is what dev servers print as their "network" URL. "null" (a file:// page) is not:
        // any website can send it from a sandboxed iframe.
        const isLocalDev = /^http:\/\/(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})(:\d+)?$/.test(origin);
        const originOk = allowed.includes(origin) || isLocalDev;

        if (url.pathname === '/health') return json({ ok: true }, 200);
        if (url.pathname !== '/api/chat') return json({ error: 'Not found' }, 404);

        if (request.method === 'OPTIONS') {
            return originOk ? new Response(null, { status: 204, headers: corsHeaders(origin) }) : new Response(null, { status: 403 });
        }
        if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, originOk ? origin : null);
        if (!originOk) return json({ error: 'Forbidden origin' }, 403);

        const canned = cannedReplies(PROFILE);

        // Per-visitor rate limit (configured in wrangler.toml).
        if (env.CHAT_RATE_LIMITER) {
            const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
            const { success } = await env.CHAT_RATE_LIMITER.limit({ key: ip });
            if (!success) {
                return json({ status: 'rate_limited', answer: "You're sending questions a bit fast. Please wait a minute and try again." }, 429, origin);
            }
        }

        let body;
        try {
            body = await request.json();
        } catch {
            return json({ error: 'Invalid JSON' }, 400, origin);
        }
        const cleaned = cleanMessages(body?.messages);
        if (cleaned.error) return json({ error: cleaned.error }, 400, origin);

        const models = {
            scope: env.SCOPE_MODEL || DEFAULT_MODELS.scope,
            answer: env.ANSWER_MODEL || DEFAULT_MODELS.answer,
            privacy: env.PRIVACY_MODEL || DEFAULT_MODELS.privacy,
        };

        try {
            // Logs record which stage decided, never the visitor's text.
            const result = await runChat({
                messages: cleaned.messages,
                ai: makeModelRunner(env),
                profile: PROFILE,
                models,
                log: (entry) => console.log(JSON.stringify(entry)),
            });
            return json(result, 200, origin);
        } catch (e) {
            console.log(JSON.stringify({ stage: 'handler', error: e.message }));
            return json({ status: 'error', answer: canned.unavailable }, 200, origin);
        }
    },
};
