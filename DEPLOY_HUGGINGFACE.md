# Deploy (two services)

The app is now two tiers, so it deploys as **two services**:

- **Backend** — Python/FastAPI ([`backend/`](backend/), [`backend/Dockerfile`](backend/Dockerfile))
- **Frontend** — Next.js UI (root [`Dockerfile`](Dockerfile)), pointed at the backend URL

For the **live demo the simplest path is local** (two terminals — see the README). Hosting
a public URL is optional; do it only if the submission needs a live link.

---

## Backend → Hugging Face Docker Space

1. Create a Space: **huggingface.co/new-space** → name `cashflow-copilot-api`, **SDK: Docker**,
   CPU basic, Public.
2. That Space is its own git repo. Push the **contents of `backend/`** to it (the
   `backend/Dockerfile` becomes the Space's root `Dockerfile`). Add a `README.md` with this
   front-matter so HF treats it as a Docker Space on port 7860:
   ```
   ---
   title: Cash-Flow Copilot API
   sdk: docker
   app_port: 7860
   ---
   ```
3. Space **Settings → secrets → `GROQ_API_KEY`** = your key.
4. Build finishes → backend URL is `https://<user>-cashflow-copilot-api.hf.space`.

(Or deploy the backend to **Render** — even simpler for FastAPI: New → Web Service → point at
the repo, root `backend/`, start command `python main.py`, add `GROQ_API_KEY`.)

## Frontend → Vercel (easiest) or Hugging Face

**Vercel (recommended for Next.js):**
1. vercel.com → New Project → import `SEERAPUSANKARARAO/cash-flow-copilot`.
2. Add env var **`NEXT_PUBLIC_API_BASE`** = your backend URL (from above).
3. Deploy → live frontend URL.

**Or Hugging Face Docker Space** (root `Dockerfile`): the backend URL must be passed at
**build time** — set a Space build arg / env `NEXT_PUBLIC_API_BASE=<backend url>` (Next.js
inlines `NEXT_PUBLIC_*` during `npm run build`).

---

## Notes
- Keep the backend's `GROQ_API_KEY` as a **secret** (never committed).
- `NEXT_PUBLIC_API_BASE` is **baked into the frontend at build time** — rebuild the frontend
  if the backend URL changes.
- Rotate the Groq key after the event.
- Simplest single-app (pre-split) version is in git history at commit `1c6b594`.
