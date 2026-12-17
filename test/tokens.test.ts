import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => { process.env.LINK_SECRET = "test-secret-test-secret-test-secret"; });

describe("signed tokens", async () => {
  const { makeToken, readToken } = await import("@/lib/secret");
  it("round-trips and rejects tampering or the wrong purpose", () => {
    process.env.LINK_SECRET = "test-secret-test-secret-test-secret";
    const t = makeToken("email-ingest", 1, 32)!;
    expect(readToken("email-ingest", t, 32)).toBe(1);
    expect(readToken("email-ingest:1", t, 32)).toBeNull(); // a reset (rev 1) revokes the rev-0 key
    expect(readToken("cal-feed", t, 32)).toBeNull();
    expect(readToken("email-ingest", t.replace(/^1\./, "2."), 32)).toBeNull(); // someone else's id
    expect(readToken("email-ingest", t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"), 32)).toBeNull();
  });
});

describe("Telegram connect link", async () => {
  const { linkCode, readLinkCode, LINK_TTL_S } = await import("@/lib/link-code");
  it("works for an hour, then expires", () => {
    process.env.LINK_SECRET = "test-secret-test-secret-test-secret";
    const now = Date.UTC(2026, 11, 17, 7);
    const code = linkCode(1, now)!;
    expect(code).toMatch(/^1_[0-9a-z]+_[A-Za-z0-9_-]{20}$/);
    expect(code.length).toBeLessThanOrEqual(64); // Telegram's /start payload limit
    expect(readLinkCode(code, now + 5 * 60e3)).toBe(1);
    expect(readLinkCode(code, now + (LINK_TTL_S + 60) * 1e3)).toBeNull();
  });
  it("can't be re-pointed at another user or given a later expiry", () => {
    process.env.LINK_SECRET = "test-secret-test-secret-test-secret";
    const now = Date.UTC(2026, 11, 17, 7);
    const [, exp, sig] = linkCode(1, now)!.split(/_(?=[0-9a-z]+_)|_(?=[A-Za-z0-9_-]{20}$)/);
    expect(readLinkCode(`2_${exp}_${sig}`, now)).toBeNull();
    expect(readLinkCode(`1_${(parseInt(exp, 36) + 86400).toString(36)}_${sig}`, now)).toBeNull();
  });
});
