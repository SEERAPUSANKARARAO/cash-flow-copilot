// Where the AI endpoints live.
//
// - Empty (default) → the built-in Next.js API routes (same origin). Nothing to configure.
// - Set NEXT_PUBLIC_API_BASE to the Python FastAPI backend (e.g. http://localhost:8000)
//   to use that instead — the UI is identical either way.
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

export const apiUrl = (path: string) => `${API_BASE}${path}`;
