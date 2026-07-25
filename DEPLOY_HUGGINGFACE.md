# Deploy to Hugging Face Spaces (live URL)

The app is packaged as a **Docker Space** (Next.js standalone server on port 7860).
The image has been built and verified locally. Follow these steps to go live.

## 1. Create the Space

1. Go to **https://huggingface.co/new-space**
2. **Owner:** your username · **Space name:** `cash-flow-copilot`
3. **Select the SDK: `Docker`** → choose the **Blank** template
4. **Hardware:** `CPU basic` (free) · **Visibility:** Public
5. Click **Create Space**

## 2. Add your Groq key as a Space secret

In the new Space: **Settings** → **Variables and secrets** → **New secret**
- **Name:** `GROQ_API_KEY`
- **Value:** your Groq key (from console.groq.com)

(Optional) add a **variable** `GROQ_MODEL` = `llama-3.3-70b-versatile`.

> The key lives only as a Space secret — it is injected as an env var at runtime and is
> never in the code or the image.

## 3. Push the code to the Space

You need a Hugging Face **write** token: https://huggingface.co/settings/tokens →
**New token** → type **Write**.

From this project folder:

```bash
git remote add space https://huggingface.co/spaces/<YOUR_HF_USERNAME>/cash-flow-copilot
git push space main
```

When prompted:
- **Username:** your Hugging Face username
- **Password:** paste the **write token** (not your account password)

## 4. Watch it build

The Space auto-builds the Docker image (~3–5 min). Watch the **Building** logs on the Space
page. When it says **Running**, your live URL is:

```
https://<YOUR_HF_USERNAME>-cash-flow-copilot.hf.space
```

That URL goes in your submission (see `SUBMISSION.md`).

## Notes

- The `README.md` front-matter (`sdk: docker`, `app_port: 7860`) configures the Space — keep it.
- Free CPU Spaces sleep after inactivity and wake on the next visit (a few seconds).
- To redeploy after code changes: commit, then `git push space main` again.
- You can keep pushing to GitHub (`origin`) and Hugging Face (`space`) from the same repo.
