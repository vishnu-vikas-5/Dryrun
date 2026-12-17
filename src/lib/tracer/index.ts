import type { Language, Tracer } from "./types";
import { PythonTracer } from "./python";

export * from "./types";

export interface LanguageInfo {
  id: Language;
  label: string;
  available: boolean;
  monacoLanguage: string;
  create?: () => Tracer;
}

/**
 * One tracer per language. Adding JavaScript later means writing a class that
 * implements `Tracer` (e.g. instrumenting code in a worker) and registering it.
 */
export const LANGUAGES: Record<Language, LanguageInfo> = {
  python: { id: "python", label: "Python", available: true, monacoLanguage: "python", create: () => new PythonTracer() },
  javascript: { id: "javascript", label: "JavaScript (soon)", available: false, monacoLanguage: "javascript" },
};

const cache = new Map<Language, Tracer>();

export function getTracer(lang: Language): Tracer {
  const info = LANGUAGES[lang];
  if (!info.available || !info.create) throw new Error(`${info.label} is not supported yet.`);
  let t = cache.get(lang);
  if (!t) {
    t = info.create();
    cache.set(lang, t);
  }
  return t;
}
