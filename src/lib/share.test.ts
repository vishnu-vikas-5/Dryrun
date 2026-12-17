import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare } from "./share";

describe("share links", () => {
  it("round-trips code through the URL hash", async () => {
    const code = "def f(x):\n    return x * 2  # ünïcode ✓\n\nprint(f(21))\n";
    const hash = await encodeShare("python", code);
    expect(hash.startsWith("py=")).toBe(true);
    expect(hash).toMatch(/^py=[A-Za-z0-9_-]+$/);
    expect(await decodeShare("#" + hash)).toEqual({ lang: "python", code });
  });

  it("rejects malformed hashes", async () => {
    expect(await decodeShare("#nope")).toBeNull();
    expect(await decodeShare("#py=!!!")).toBeNull();
  });
});
