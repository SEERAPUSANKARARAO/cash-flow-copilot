// The frontend's single link to the Python backend. All forecasting + AI lives
// server-side; these are the typed calls the UI makes.
//
// Set NEXT_PUBLIC_API_BASE to point at the backend (defaults to localhost:8000).

import type {
  BusinessData,
  ForecastOptions,
  ForecastResult,
  Tone,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

const url = (p: string) => `${API_BASE}${p}`;

async function post<T>(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(url(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`${path} failed (${res.status})`);
  return res.json() as Promise<T>;
}

export async function fetchDemoData(signal?: AbortSignal): Promise<BusinessData> {
  const res = await fetch(url("/api/demo-data"), { signal });
  if (!res.ok) throw new Error(`demo-data failed (${res.status})`);
  return res.json() as Promise<BusinessData>;
}

export const fetchForecast = (
  data: BusinessData,
  options: ForecastOptions,
  signal?: AbortSignal,
) => post<ForecastResult>("/api/forecast", { data, options }, signal);

export const fetchAdvisory = (
  data: BusinessData,
  options: ForecastOptions,
  signal?: AbortSignal,
) =>
  post<{ advisory: string; source: "groq" | "mock" }>(
    "/api/advisory",
    { data, options },
    signal,
  );

export interface DraftEmailBody {
  businessName: string;
  tone: Tone;
  invoice: {
    id: string;
    customer: string;
    email: string;
    amount: number;
    dueDate: string;
    daysLate: number;
    status: string;
  };
}

export const draftEmail = (body: DraftEmailBody) =>
  post<{ subject: string; body: string; source: "groq" | "mock" }>(
    "/api/draft-email",
    body,
  );

export interface ExtractedInvoice {
  customer: string | null;
  amount: number | null;
  dueDate: string | null;
  email: string | null;
  source?: string;
  error?: string;
}

/** Upload a PDF invoice — the backend reads it and extracts the fields. */
export async function extractInvoice(file: File): Promise<ExtractedInvoice> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(url("/api/extract-invoice"), {
    method: "POST",
    body: fd,
  });
  if (!res.ok) throw new Error(`extract-invoice failed (${res.status})`);
  return res.json() as Promise<ExtractedInvoice>;
}

/** Extract fields from raw invoice text (e.g. OCR'd from a photo in the browser). */
export const extractText = (text: string) =>
  post<ExtractedInvoice>("/api/extract-text", { text });
