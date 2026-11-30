# Portfolio chat (Cloudflare Worker)

The backend for the chat bubble on the portfolio. It answers recruiter questions in Varsha's voice (first person), using only her approved profile. The site itself stays on GitHub Pages; this Worker is the only server.

## How a question is handled

```
visitor question
  │
  ├─ 1. Scope guard (GPT-4o mini) ── OUT_OF_SCOPE ─▶ fixed "let's keep this to my career" reply
  │                                └ GREETING ─────▶ fixed greeting
  ▼ IN_SCOPE
  2. Answer model (GPT-6 Luna), sees only src/profile.md
  ▼
  3a. Code check: any email, phone or link not in profile.md? ─ yes ─▶ fixed "let's discuss directly" reply
  ▼
  3b. Privacy check (GPT-4o mini, separate from the answer model): anything private or off-topic? ─ UNSAFE ─▶ same fixed reply
  ▼ SAFE
  answer shown
```

Each check fails closed: if a model errors or returns something unreadable, the visitor gets a fixed reply instead of the draft. Logs record which stage decided, never the visitor's text.

## Files

- `src/profile.md`: **the only source of truth.** Edit this to change what the bot knows, then redeploy. Every email, phone number and link in it is automatically allowlisted, and nothing else is.
- `src/prompts.js`: the three system prompts.
- `src/pipeline.js`: the guard → answer → privacy-check flow.
- `src/providers.js`: sends each call to OpenAI (`openai:<model>`) or Cloudflare Workers AI (`@cf/...`).
- `src/index.js`: HTTP handler, CORS (your site plus localhost / private network addresses for testing) and per-IP rate limit (8 per minute).
- `wrangler.toml`: model per stage, allowed origins, rate limit.

## Deploy

```powershell
cd worker
npm install
npx wrangler login                        # first time only
npx wrangler secret put OPENAI_API_KEY    # first time only, or when the key changes; paste the key when asked
npm run deploy
```

The site calls `https://varsha-portfolio-chat.knowaboutvarsha.workers.dev/api/chat` (set as `CHAT_API_URL` in `../script.js`).

## Test

```powershell
npm test                                    # unit tests, no network, no cost
npm run eval -- https://varsha-portfolio-chat.knowaboutvarsha.workers.dev   # ~29 live questions: on-topic, follow-up, off-topic, injection (about 2 cents)
npm run logs                                # live logs: scope label and privacy verdict per request
```

## Cost

With the OpenAI models, one answered question costs about $0.0007 (roughly 1,400 questions per dollar). Off-topic questions and greetings stop at the guard and cost almost nothing. **Set a monthly budget in the OpenAI dashboard (Settings → Limits)**: the per-IP rate limit slows abuse but does not cap total spend.

To go back to free open-source models, set the three `*_MODEL` values in `wrangler.toml` to the Workers AI models listed in the comment there. The free tier is 10,000 neurons a day (about 50 answered questions), resetting at 00:00 UTC (4 PM Pacific). Avoid "reasoning" models on Workers AI (Gemma 4, Qwen3, gpt-oss) for the two checks: they spend their small token budget thinking and return no verdict.
