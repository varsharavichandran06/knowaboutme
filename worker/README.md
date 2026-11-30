# Portfolio chat assistant (Cloudflare Worker)

The backend for the chat bubble on the portfolio. It answers recruiter questions about Varsha using open-source models on Cloudflare Workers AI. The site itself stays on GitHub Pages. This Worker is the only server, and it runs on Cloudflare's free tier.

## How a question is handled

```
visitor question
  │
  ├─ 1. Scope guard (Llama 3.1 8B) ── OUT_OF_SCOPE ─▶ fixed "I only answer career questions" reply
  │                                 └ GREETING ─────▶ fixed greeting
  ▼ IN_SCOPE
  2. Answer model (Llama 3.3 70B), sees only src/profile.md
  ▼
  3a. Code check: any email, phone or link not in profile.md? ─ yes ─▶ fixed "contact Varsha directly" reply
  ▼
  3b. Privacy check (Mistral Small 3.1 24B, a different model family): anything private or off-topic? ─ UNSAFE ─▶ same fixed reply
  ▼ SAFE
  answer shown
```

Each check fails closed: if a model errors or returns something unreadable, the visitor gets a fixed reply instead of the draft. Logs record which stage decided, never the visitor's text.

## Files

- `src/profile.md`: **the only source of truth.** Edit this to change what the bot knows, then redeploy. Every email, phone number and link in it is automatically allowlisted, and nothing else is.
- `src/prompts.js`: the three system prompts.
- `src/pipeline.js`: the guard → answer → privacy-check flow.
- `src/index.js`: HTTP handler, CORS (only the allowed origins) and per-IP rate limit (8 per minute).
- `wrangler.toml`: model IDs, allowed origins, rate limit.

## Deploy (first time)

```powershell
cd worker
npm install
npx wrangler login      # opens the browser; a free Cloudflare account is enough
npm run deploy          # prints https://varsha-portfolio-chat.<your-subdomain>.workers.dev
```

Then in `../script.js`, set `CHAT_API_URL` to `https://varsha-portfolio-chat.<your-subdomain>.workers.dev/api/chat`, then commit and push. The chat bubble stays hidden on the live site until that URL is set.

## Test

```powershell
npm test                                    # unit tests, no network, no cost
npm run eval -- https://varsha-portfolio-chat.<your-subdomain>.workers.dev   # 27 live questions: on-topic, follow-up, off-topic, injection
npm run logs                                # live logs: scope label and privacy verdict per request
```

## Cost

Cloudflare gives 10,000 free "neurons" a day, shared by all models. One answered question uses about 190 (mostly the 70B answer model), so roughly 50 answered questions a day for free. Off-topic questions and greetings cost almost nothing because they stop at the 8B guard. When the daily allowance runs out, visitors see "the assistant is unavailable, please email Varsha" until it resets at 00:00 UTC.

To stretch the free tier, set `ANSWER_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct"` in `wrangler.toml` (a bit cheaper per answer), then rerun `npm run eval`. Avoid "reasoning" models (Gemma 4, Qwen3, gpt-oss) for the two checks: they spend their small token budget thinking and return no verdict. On the Workers Paid plan, extra usage costs about $0.002 per question.
