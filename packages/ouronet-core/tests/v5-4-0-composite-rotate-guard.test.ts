/**
 * v5.4.0 — `rotateGuard` gains a `"composite"` mode.
 *
 * `UEV_EnforceGuardProtocol` (ouronet-ns.DALOS) admitted only `k:`/`w:`/`r:` in the
 * account-guard slot until the owner's 2026-12-18 ruling added `u:` — a composite
 * `(create-user-guard ...)`. That makes `(ouronet-ns.U|G.UEV_GuardOfAny [...])` /
 * `UEV_GuardOfAll` INSTALLABLE as an Ouronet account's own guard, which was refused
 * before. `rotateGuard` previously had no way to emit one: `mode` was only
 * `"define"` (a fresh keyset, `(read-keyset "ks")`) or `"existing"` (a named
 * keyset-ref, `(keyset-ref-guard "...")`) — neither can express "either of these
 * two guards may act alone" / "both of these must sign."
 *
 * `"composite"` wraps N member guards — each itself a `"keyset-ref"` or an inline
 * `"keyset"` — in `U|G.UEV_GuardOfAny` (any one member) or `UEV_GuardOfAll` (every
 * member), matching the deployed module's own two combinators exactly (confirmed
 * against `OuroborosNetwork/_onchain/Ouronet/1_SOVEREIGN/STAGE_01/1_Utilities/
 * 02_U_G.pact`: `UEV_GuardOfAny` is `(create-user-guard (UEV_Any guards))`,
 * `UEV_GuardOfAll` is `(create-user-guard (UEV_All guards))`).
 *
 * Harness follows `v4-5-1-rotation-gas-price.test.ts`: network + signing are
 * `vi.mock`-replaced, and the emitted command is read off the transaction handed
 * to `dirtyRead`/`submit` (`JSON.parse(tx.cmd).payload.exec`) rather than by
 * stubbing the fluent Pact builder.
 */

import { describe, it, expect, expectTypeOf, vi, beforeEach, afterEach } from "vitest";

// ─── Capture buffers ─────────────────────────────────────────────────────────
let simulatedCmd: { code: string; data: Record<string, unknown> } | null = null;
let submittedCmd: { code: string; data: Record<string, unknown> } | null = null;

function captureExec(tx: { cmd: string }) {
  return JSON.parse(tx.cmd).payload.exec as { code: string; data: Record<string, unknown> };
}

vi.mock("@stoachain/stoa-core/network", async () => {
  const actual = await vi.importActual<typeof import("@stoachain/stoa-core/network")>(
    "@stoachain/stoa-core/network",
  );
  return {
    ...actual,
    getFailoverClient: vi.fn(() => ({
      dirtyRead: vi.fn(async (tx: { cmd: string }) => {
        simulatedCmd = captureExec(tx);
        return { result: { status: "success", data: {} }, gas: 50_000 };
      }),
      submit: vi.fn(async (tx: { cmd: string }) => {
        submittedCmd = captureExec(tx);
        return { requestKey: "stub-request-key" };
      }),
      poll: vi.fn(async () => ({ result: { status: "success" } })),
    })),
  };
});

vi.mock("@stoachain/stoa-core/signing", async () => {
  const actual = await vi.importActual<typeof import("@stoachain/stoa-core/signing")>(
    "@stoachain/stoa-core/signing",
  );
  return {
    ...actual,
    universalSignTransaction: vi.fn(async (tx: unknown) => tx),
  };
});

import { rotateGuard, type RotateGuardParams } from "../src/interactions/guardFunctions";

const gasStationKey = { publicKey: "gaspub", privateKey: "gaspriv" };
const accountGuardKeys = [{ publicKey: "accountpub", privateKey: "accountpriv" }];

function baseParams(overrides: Partial<RotateGuardParams>): RotateGuardParams {
  return {
    patronAddress: "Ѻ.PATRON",
    accountAddress: "Ѻ.ACCOUNT",
    mode: "composite",
    safe: true,
    gasStationKey,
    patronGuardKeys: [],
    accountGuardKeys,
    newGuardKeys: [],
    ...overrides,
  } as RotateGuardParams;
}

beforeEach(() => {
  simulatedCmd = null;
  submittedCmd = null;
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("v5.4.0 — rotateGuard composite mode: UEV_GuardOfAny (custody grant)", () => {
  it("emits (ouronet-ns.U|G.UEV_GuardOfAny [...]) composing two keyset-ref members", async () => {
    await rotateGuard(
      baseParams({
        compositeCombinator: "any",
        compositeMembers: [
          { kind: "keyset-ref", ref: "ouronet-ns.dh_master-keyset" },
          { kind: "keyset-ref", ref: "ouronet-ns.dh_sc_dispenser-keyset" },
        ],
      }),
    );

    expect(submittedCmd!.code).toBe(
      '(ouronet-ns.TS01-C1.DALOS|C_RotateGuard "Ѻ.PATRON" "Ѻ.ACCOUNT" '
        + "(ouronet-ns.U|G.UEV_GuardOfAny "
        + '[(keyset-ref-guard "ouronet-ns.dh_master-keyset") (keyset-ref-guard "ouronet-ns.dh_sc_dispenser-keyset")]) '
        + "true)",
    );
  });

  it("defaults the combinator to UEV_GuardOfAny when compositeCombinator is omitted", async () => {
    await rotateGuard(
      baseParams({
        compositeMembers: [
          { kind: "keyset-ref", ref: "ouronet-ns.dh_master-keyset" },
          { kind: "keyset-ref", ref: "ouronet-ns.dh_sc_dispenser-keyset" },
        ],
      }),
    );

    expect(submittedCmd!.code).toContain("ouronet-ns.U|G.UEV_GuardOfAny");
  });

  it("composes UEV_GuardOfAll when compositeCombinator is 'all' (co-signer, not custody)", async () => {
    await rotateGuard(
      baseParams({
        compositeCombinator: "all",
        compositeMembers: [
          { kind: "keyset-ref", ref: "ouronet-ns.dh_master-keyset" },
          { kind: "keyset-ref", ref: "ouronet-ns.dh_sc_dispenser-keyset" },
        ],
      }),
    );

    expect(submittedCmd!.code).toContain("ouronet-ns.U|G.UEV_GuardOfAll");
    expect(submittedCmd!.code).not.toContain("UEV_GuardOfAny");
  });

  it("emits an inline (read-keyset ...) member via addData, alongside a keyset-ref member", async () => {
    await rotateGuard(
      baseParams({
        compositeCombinator: "any",
        compositeMembers: [
          { kind: "keyset-ref", ref: "ouronet-ns.dh_master-keyset" },
          { kind: "keyset", keys: ["ownerpub1", "ownerpub2"], pred: "keys-all" },
        ],
      }),
    );

    expect(submittedCmd!.code).toContain('(keyset-ref-guard "ouronet-ns.dh_master-keyset")');
    expect(submittedCmd!.code).toMatch(/\(read-keyset "[^"]+"\)/);
    const dataKeyMatch = submittedCmd!.code.match(/\(read-keyset "([^"]+)"\)/)!;
    expect(submittedCmd!.data[dataKeyMatch[1]]).toEqual({ keys: ["ownerpub1", "ownerpub2"], pred: "keys-all" });
  });

  it("supports restoring a SINGLE original guard with no admin branch (the revoke-custody case)", async () => {
    // Revoking custody is a plain rotation back to the account's own original
    // guard alone — not every composite call composes 2+ members. A
    // single-member "composite" wrapping is unnecessary Pact, so this is
    // really exercising that the general N-member path degrades correctly
    // at N=1 rather than asserting this is how a real revoke is built.
    await rotateGuard(
      baseParams({
        compositeCombinator: "any",
        compositeMembers: [{ kind: "keyset-ref", ref: "ouronet-ns.dh_sc_dispenser-keyset" }],
      }),
    );

    expect(submittedCmd!.code).toContain(
      '(ouronet-ns.U|G.UEV_GuardOfAny [(keyset-ref-guard "ouronet-ns.dh_sc_dispenser-keyset")])',
    );
  });

  it("refuses an empty compositeMembers list BEFORE any chain read (matches U|G's own on-chain enforce)", async () => {
    await expect(
      rotateGuard(baseParams({ compositeCombinator: "any", compositeMembers: [] })),
    ).rejects.toThrow(/compositeMembers/i);

    // Refused client-side: never even reached the simulated dirtyRead.
    expect(simulatedCmd).toBeNull();
  });

  it("refuses composite mode with compositeMembers entirely omitted", async () => {
    await expect(rotateGuard(baseParams({ compositeCombinator: "any" }))).rejects.toThrow(/compositeMembers/i);
    expect(simulatedCmd).toBeNull();
  });
});

describe("v5.4.0 — rotateGuard composite mode leaves the existing modes untouched", () => {
  it("'define' still emits (read-keyset \"ks\") with no U|G reference", async () => {
    await rotateGuard(
      baseParams({ mode: "define", newKeys: ["newpub"], newPred: "keys-all" }) as RotateGuardParams,
    );
    expect(submittedCmd!.code).toContain('(read-keyset "ks")');
    expect(submittedCmd!.code).not.toContain("U|G");
  });

  it("'existing' still emits (keyset-ref-guard ...) with no U|G reference", async () => {
    await rotateGuard(
      baseParams({ mode: "existing", keysetRef: "ouronet-ns.some-keyset" }) as RotateGuardParams,
    );
    expect(submittedCmd!.code).toContain('(keyset-ref-guard "ouronet-ns.some-keyset")');
    expect(submittedCmd!.code).not.toContain("U|G");
  });
});

describe("v5.4.0 — RotateGuardParams.mode widens to include 'composite'", () => {
  it("locks the discriminated union to exactly 'define' | 'existing' | 'composite'", () => {
    expectTypeOf<RotateGuardParams["mode"]>().toEqualTypeOf<"define" | "existing" | "composite">();
  });
});

describe("v5.4.0 — Pact-string escaping for interpolated keyset-ref/keyset-name values", () => {
  it("escapes a double-quote in a composite keyset-ref member, never breaking out of the Pact string literal", async () => {
    await rotateGuard(
      baseParams({
        compositeCombinator: "any",
        compositeMembers: [
          { kind: "keyset-ref", ref: 'ouronet-ns.dh_master-keyset' },
          { kind: "keyset-ref", ref: 'evil") (coin.transfer "a" "b" 999.0) ("ouronet-ns.x' },
        ],
      }),
    );
    // The malicious value must appear ESCAPED inside one quoted Pact string literal — never as
    // live, unescaped Pact code splicing a second top-level form into the command.
    expect(submittedCmd!.code).toContain('\\"');
    expect(submittedCmd!.code).not.toContain('coin.transfer "a" "b" 999.0)');
  });

  it("escapes a double-quote in an 'existing' mode keysetRef", async () => {
    await rotateGuard(
      baseParams({ mode: "existing", keysetRef: 'ns.evil") (coin.transfer "a" "b" 1.0) ("x' }) as RotateGuardParams,
    );
    expect(submittedCmd!.code).toContain('\\"');
    expect(submittedCmd!.code).not.toContain('coin.transfer "a" "b" 1.0)');
  });
});

/**
 * v5.4.2 — the SAME escaping gap found at v5.4.1 (member.ref/keysetRef/keysetName), left open at
 * the other two places this file interpolates a value straight into a Pact code string:
 * `patronAddress`/`accountAddress`, in both `getRotateGuardInfo`'s read and `rotateGuard`'s own
 * SIGNED `DALOS|C_RotateGuard` transaction builder. Found during the terminal adversarial
 * re-review of the composite-guard feature, three days after 5.4.1 shipped. An account/patron
 * address is chain-adjacent, user-supplied data (not a literal this package controls), so the
 * same injection class applies: an unescaped `"` terminates the string literal early and splices
 * whatever follows as live code into the real, multi-party-signed transaction.
 */
describe("v5.4.2 — Pact-string escaping for interpolated patron/account address values", () => {
  it("escapes a double-quote in accountAddress, never breaking out of the signed transaction's Pact string literal", async () => {
    await rotateGuard(
      baseParams({
        accountAddress: 'Ѻ.evil") (coin.transfer "a" "b" 999.0) ("Ѻ.x',
        mode: "existing",
        keysetRef: "ouronet-ns.dh_master-keyset",
      }) as RotateGuardParams,
    );
    expect(submittedCmd!.code).toContain('\\"');
    expect(submittedCmd!.code).not.toContain('coin.transfer "a" "b" 999.0)');
  });

  it("escapes a double-quote in patronAddress, never breaking out of the signed transaction's Pact string literal", async () => {
    await rotateGuard(
      baseParams({
        patronAddress: 'Ѻ.evil") (coin.transfer "a" "b" 999.0) ("Ѻ.x',
        mode: "existing",
        keysetRef: "ouronet-ns.dh_master-keyset",
      }) as RotateGuardParams,
    );
    expect(submittedCmd!.code).toContain('\\"');
    expect(submittedCmd!.code).not.toContain('coin.transfer "a" "b" 999.0)');
  });
});
