# Deploy — Backend on Render, Frontend on Vercel (both free)

Two free services, wired together:

- **Backend** (Python/FastAPI) → **Render** free Docker web service.
- **Frontend** (Next.js) → **Vercel** free.

> Deploy the **backend first** — you need its URL before the frontend can talk to it.

> Note: Hugging Face used to be an option, but **Docker/Python Spaces now require HF PRO
> ($9/mo)**. Render's free tier keeps this $0. (Free tiers sleep when idle — the first
> request after ~15 min takes ~30–50s to wake, then it's fast.)

---

## 0. Push the latest code to GitHub first
Render and Vercel both deploy **from GitHub**, so your local commits must be up there:
```bash
cd /home/sankararao.seerapu/Documents/hack_lab
git push origin main
```

---

## 1. Backend → Render (free)

### Option A — Blueprint (one click, uses `render.yaml`)
1. Go to <https://dashboard.render.com> → **New ▸ Blueprint**.
2. Connect your GitHub and pick **`cash-flow-copilot`**. Render reads `render.yaml`.
3. Click **Apply**. It builds `backend/Dockerfile` as a free web service.

### Option B — Manual (foolproof fallback)
1. **New ▸ Web Service** → connect the repo.
2. Set:
   - **Root Directory:** `backend`
   - **Runtime/Environment:** `Docker` (auto-detected from the Dockerfile)
   - **Instance Type:** `Free`
   - **Region:** Singapore (closest free region to India)
3. Click **Create Web Service**.

### Then, for either option — add the AI key
In the service → **Environment** → add:
- **Key:** `GROQ_API_KEY`  **Value:** *(your Groq key)*

Without it the app still runs (deterministic fallback); with it you get live AI.

**Result:** a URL like `https://cash-flow-copilot-api.onrender.com`.
Test it: open `<that-url>/` → you should see `{"status":"ok",...}`. **Copy this URL.**

---

## 2. Frontend → Vercel (free)
1. Go to <https://vercel.com/new> → import **`cash-flow-copilot`**.
2. Vercel auto-detects **Next.js** — leave the build settings default.
3. Add an **Environment Variable** (Project Settings ▸ Environment Variables):
   - **Name:** `NEXT_PUBLIC_API_BASE`
   - **Value:** your Render URL from step 1 (e.g. `https://cash-flow-copilot-api.onrender.com`)
   - Apply to **Production** (and Preview).
4. Click **Deploy**.

**Result:** a URL like `https://cash-flow-copilot.vercel.app`.

> `NEXT_PUBLIC_API_BASE` is read at **build time**. If you set it *after* the first deploy,
> hit **Redeploy** so it takes effect.

---

## 3. Wire CORS (only if needed)
The backend already allows any `*.vercel.app` origin, so a default Vercel URL **just works**.
Only if you add a **custom domain**: in Render, set `CORS_ORIGINS` to your domain
(comma-separated), e.g. `https://cashflow.yourdomain.com`, then it redeploys.

---

## 4. Verify end-to-end
Open your Vercel URL. The dashboard should load the demo, show the forecast (−₹20k on
12 Aug), and — with the Groq key set on Render — a live AI advisory. First load may be
slow if the Render backend was asleep; refresh once it wakes.

## Redeploys
Both auto-deploy on every `git push origin main`. Push → both rebuild.
