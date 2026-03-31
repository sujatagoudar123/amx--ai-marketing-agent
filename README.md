# AlphaMetricX — AI Marketing Audit

> 10 specialist AI agents. One complete marketing audit. Built for PR agencies.

Powered by **Claude Opus** (Anthropic). Deploy to Vercel in under 5 minutes.

---

## What It Does

Drop any website URL. Get a boardroom-ready audit in ~30 seconds across:

| Agent | What It Analyses |
|-------|-----------------|
| ✍️ Content & Messaging | Headline clarity, value prop, CTAs, narrative arc |
| 🎯 Conversion & UX | Friction points, trust signals, user journey flow |
| 🔍 SEO & Discoverability | Meta tags, heading structure, keyword gaps |
| ⚔️ Competitive Positioning | Differentiators, market gaps, messaging vs rivals |
| 🏆 Brand & Trust | Visual identity, voice, testimonials, premium positioning |
| 📰 **PR & Media Readiness** | Newsroom quality, story angles, press assets |
| ⭐ **Social Proof & Authority** | Case studies, endorsements, credibility signals |
| 📈 **Demand Generation** | Lead magnets, nurture paths, funnel gaps |
| 💡 **Thought Leadership** | Blog/insights depth, founder brand, category ownership |
| 🚀 **Growth & Partnerships** | Channel mix, PLG signals, partnership potential |

Each agent returns: score (0–100), grade, summary, strengths, improvements, quick wins, and a unique insight tailored to that dimension.

---

## Stack

- **Frontend**: React 19 + Vite 6 (deployed as Vercel static)
- **Backend**: Python 3.12 serverless functions (`/api/*.py`)
- **AI**: Anthropic Claude Opus via `anthropic` SDK
- **Deploy**: Vercel (zero config)

---

## Deploy to Vercel (5 minutes)

### 1. Fork / clone this repo

```bash
git clone https://github.com/YOUR_USERNAME/alphametricx.git
cd alphametricx
```

### 2. Push to GitHub

```bash
git init  # if not already a git repo
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/alphametricx.git
git push -u origin main
```

### 3. Import on Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repo
3. Vercel auto-detects Vite — keep defaults
4. Add Environment Variable:
   - **Key**: `ANTHROPIC_API_KEY`
   - **Value**: `sk-ant-...` (from [console.anthropic.com](https://console.anthropic.com))
5. Click **Deploy**

That's it. Vercel handles the Python serverless functions automatically.

---

## Local Development

### Frontend + Backend together

**Terminal 1 — Python backend:**
```bash
pip install anthropic
cp .env.example .env
# Edit .env with your ANTHROPIC_API_KEY
python dev_server.py
```

**Terminal 2 — React frontend:**
```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

The Vite dev server proxies `/api/*` → `localhost:5000` automatically.

---

## Project Structure

```
alphametricx/
├── api/
│   ├── audit.py          # POST /api/audit — main 10-agent endpoint
│   └── health.py         # GET /api/health — status check
├── src/
│   ├── App.jsx            # Full React application
│   ├── main.jsx           # Entry point
│   └── index.css          # Global styles + design tokens
├── public/
│   └── favicon.svg
├── dev_server.py          # Local dev only (not used on Vercel)
├── vercel.json            # Vercel routing + function config
├── requirements.txt       # Python deps (anthropic only)
├── package.json           # Node deps
├── vite.config.js         # Vite + dev proxy
└── index.html
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | ✅ Yes | From [console.anthropic.com](https://console.anthropic.com) |

Set in Vercel dashboard → Project → Settings → Environment Variables.

---

## Extending / Adding Agents

Add a new agent in `api/audit.py` in the `AGENTS` dict:

```python
"your_agent_key": {
    "name": "Your Agent Name",
    "icon": "🎨",
    "prompt": """You are a [specialist]. Analyse the website at {url}.
...
Return ONLY this JSON: {{"score": 70, "grade": "B-", ...}}"""
}
```

Then add `"your_agent_key"` to `AGENT_ORDER` in `src/App.jsx`.

---

## Notes

- Results are cached in-memory for 1 hour per URL (resets on Vercel cold start)
- The `/api/audit` function has a 60-second timeout (configurable in `vercel.json`)
- All 10 agents run in parallel using `ThreadPoolExecutor`
- Model: `claude-opus-4-5` (change in `api/audit.py` if needed)

---

## License

MIT — use freely for client work, internal tools, or SaaS products.
