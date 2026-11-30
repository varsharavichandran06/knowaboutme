// Routes a model call to the right provider, so each stage can use any model.
//   "openai:<model>"  -> OpenAI Chat Completions (needs the OPENAI_API_KEY secret)
//   anything else     -> Cloudflare Workers AI (env.AI), e.g. "@cf/meta/llama-3.1-8b-instruct-fp8-fast"
// Both return a shape that pipeline.js's extractText() understands.

// Older non-reasoning OpenAI models take `temperature`; newer reasoning-capable ones take
// `reasoning_effort` instead (and reject temperature). We turn reasoning off: these calls are
// short lookups, and thinking only adds latency and cost.
const NON_REASONING = /^(gpt-4o|gpt-4\.1|gpt-3\.5)/;

export function makeModelRunner(env) {
    return {
        async run(model, input) {
            if (!model.startsWith('openai:')) return env.AI.run(model, input);

            if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY secret is not set');
            const name = model.slice('openai:'.length);
            const body = {
                model: name,
                messages: input.messages,
                max_completion_tokens: input.max_tokens,
            };
            if (NON_REASONING.test(name)) {
                if (input.temperature !== undefined) body.temperature = input.temperature;
            } else {
                body.reasoning_effort = 'none';
            }

            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(`OpenAI ${res.status}: ${data?.error?.message?.slice(0, 160) || 'request failed'}`);
            return data;
        },
    };
}
