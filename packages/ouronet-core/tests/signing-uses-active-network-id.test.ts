/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * EVERY SIGNING SITE ASKS WHICH NETWORK IT IS ON.
 *
 * `KADENA_NETWORK` is the literal `"stoa"`. Correct for the mainnet fleet, wrong for a CLONE —
 * Ouronet runs a mocknet ("Homunculus") that is a byte copy of the live chain served under a
 * different network name, so that a change capable of halting block production can be proven
 * somewhere that is not mainnet.
 *
 * THE FAILURE IS ASYMMETRIC, WHICH IS WHY IT HID FOR WEEKS. Chainweb does not enforce
 * `networkId` on `/local` and does enforce it on `/send` — it sits inside the signed `cmd`. So
 * every READ against the mocknet worked perfectly and only the WRITE failed, as a bare browser
 * `Failed to fetch`: the node refuses, node failover moves to the next host, and that host is
 * cross-origin HTTPS. Reported against the Ouronet smart swap, 2026-12-20: nine green reads,
 * then a network error that named nothing.
 *
 * WHY THIS TEST IS HERE AND NOT IN THE APP. The fix was previously a `patch-package` patch in
 * the consumer, covering `crossChainFunctions` and nothing else — seventeen other modules had
 * never worked on the mocknet. A patch is version-pinned by filename, so either package bumping
 * would have stopped it applying SILENTLY, leaving a mode that looked supported and was not.
 * The rule belongs where the signing happens.
 *
 * `getActiveNetworkId()` defaults to `() => "stoa"`, so this asserts nothing about mainnet
 * behaviour — only that the question is asked.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "interactions");
const files = readdirSync(SRC).filter(f => f.endsWith(".ts"));

/** Source with block comments and line comments removed — a rule about CODE must not be
 *  satisfied or broken by prose that happens to quote the rejected form. */
const codeOf = (f: string) =>
  readFileSync(join(SRC, f), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

describe("interaction modules sign with the ACTIVE network id", () => {
  it("there are interaction modules to check", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it("NONE of them sign with the hardcoded KADENA_NETWORK", () => {
    const offenders = files.filter(f => /setNetworkId\(\s*KADENA_NETWORK\s*\)/.test(codeOf(f)));
    expect(offenders,
      "these would sign for mainnet regardless of the node they are sent to").toEqual([]);
  });

  it("nor pass it as a networkId to poll/listen", () => {
    const offenders = files.filter(f => /networkId:\s*KADENA_NETWORK\b/.test(codeOf(f)));
    expect(offenders, "a poll against the wrong network never resolves").toEqual([]);
  });

  it("every module that CALLS the accessor also IMPORTS it", () => {
    /* A first attempt at this swap replaced the calls and missed the imports. TypeScript catches
       that here — but the same edit applied to built `dist` (which is what a patch does) would
       have LOADED fine and thrown `ReferenceError` only when a user pressed Swap. */
    const broken = files.filter(f => {
      const s = codeOf(f);
      return s.includes("getActiveNetworkId()")
        && !/import\s*\{[^}]*\bgetActiveNetworkId\b[^}]*\}\s*from/s.test(s);
    });
    expect(broken).toEqual([]);
  });

  it("the accessor is re-exported from this package's own constants", () => {
    const consts = readFileSync(join(SRC, "..", "constants", "ouronet.ts"), "utf8");
    expect(consts).toMatch(/getActiveNetworkId/);
  });
});
