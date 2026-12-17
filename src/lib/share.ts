/**
 * Share links keep the program in the URL hash (#py=...), which browsers never
 * send to the server. The code is deflate-compressed and base64url-encoded.
 */
import type { Language } from "./tracer/types";

const PREFIX: Record<Language, string> = { python: "py", javascript: "js" };

function toB64url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const res = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeShare(lang: Language, code: string): Promise<string> {
  const raw = new TextEncoder().encode(code);
  if (typeof CompressionStream !== "undefined") {
    const z = await pipe(raw, new CompressionStream("deflate-raw"));
    return `${PREFIX[lang]}=${toB64url(z)}`;
  }
  return `${PREFIX[lang]}0=${toB64url(raw)}`;
}

export async function decodeShare(hash: string): Promise<{ lang: Language; code: string } | null> {
  const h = hash.replace(/^#/, "");
  const m = h.match(/^(py|js)(0?)=([A-Za-z0-9_-]*)$/);
  if (!m) return null;
  const lang: Language = m[1] === "py" ? "python" : "javascript";
  try {
    let bytes = fromB64url(m[3]);
    if (!m[2]) bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    return { lang, code: new TextDecoder().decode(bytes) };
  } catch {
    return null;
  }
}
