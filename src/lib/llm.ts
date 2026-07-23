import Groq from "groq-sdk";

// Single integration point for the language model. The app uses Groq (hosting
// open-source Llama models) for the advisory + email drafting. Everything works
// with OR without a key: if GROQ_API_KEY is absent, callers use a deterministic
// mock so the demo never breaks. Model is overridable via GROQ_MODEL.

export const hasLlmKey = (): boolean => Boolean(process.env.GROQ_API_KEY);

// Open-source Llama 3.3 70B on Groq — high quality + very fast. Override with
// GROQ_MODEL (see https://console.groq.com/docs/models for the current list).
const MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

export const LLM_LABEL = "Groq · Llama 3.3";

/**
 * One-shot text completion from the LLM. Returns the message text.
 * Throws if no key is configured — callers check hasLlmKey() and fall back.
 */
export async function llmText(
  system: string,
  user: string,
  maxTokens = 1024,
  temperature = 0.4,
): Promise<string> {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const completion = await groq.chat.completions.create({
    model: MODEL,
    max_tokens: maxTokens,
    temperature,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  return (completion.choices[0]?.message?.content ?? "").trim();
}
