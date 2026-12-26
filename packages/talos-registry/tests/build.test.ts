import { describe, expect, it } from "vitest";
import {
  buildCall, buildGhostCall, buildPreviewCall, capabilityRecipe, entrypointKeys,
  explainCall, formatDecimal, formatForType, getEntrypoint, parseCapability,
  planCall, registry, RegistryError, resolveByName, surfaceHash,
} from "../src/index.js";

describe("the snapshot", () => {
  it("was generated against the chain, not the repo alone", () => {
    // repo-only would describe what someone INTENDS to deploy, which is not a callable surface.
    expect(registry.generatedFrom).toBe("chain+repo");
    expect(registry.divergences).toHaveLength(0);
    expect(surfaceHash).toMatch(/^[0-9a-f]{16}$/);
  });
  it("carries a non-trivial surface", () => {
    expect(entrypointKeys().length).toBeGreaterThan(400);
  });
});

describe("buildCall rejects what Pact accepts silently", () => {
  const KEY = "TS01-C3.SWP|C_ChangeOwnership";

  it("builds the deployed 4-argument shape, in the deployed ORDER", () => {
    // The entity moved LAST when the sweep re-signed this. A count check alone would have
    // passed a transposed call.
    const code = buildCall(KEY, {
      patron: "p", executor: "e", executee: "n", swpair: "s",
    });
    expect(code).toBe(`(ouronet-ns.${KEY} "p" "e" "n" "s")`);
  });

  it("REFUSES a short call -- Pact would partially apply and yield a closure", () => {
    // This is the shipped bug: four arguments to a five-parameter reader returned
    // "Evaluation did not reduce to a value" rather than an arity error.
    expect(() => buildCall(KEY, { patron: "p", swpair: "s", executee: "n" }))
      .toThrow(/missing: executor/);
    expect(() => buildCall(KEY, { patron: "p", swpair: "s", executee: "n" }))
      .toThrow(/partially applies/);
  });

  it("refuses an argument the contract does not declare", () => {
    expect(() => buildCall(KEY, {
      patron: "p", executor: "e", executee: "n", swpair: "s", slippage: 1,
    })).toThrow(/unexpected: slippage/);
  });

  it("names near matches for a stale key instead of returning undefined", () => {
    expect(() => buildCall("TS01-C9.SWP|C_ChangeOwnership", {}))
      .toThrow(/The same function exists on: TS01-C3/);
  });
});

describe("Pact literal rendering", () => {
  it("never emits a bare integer in a decimal slot", () => {
    // Pact's decimal lexer rejects `5`; the amount must read `5.0`.
    expect(formatDecimal(5)).toBe("5.0");
    expect(formatForType(5, "decimal")).toBe("5.0");
    expect(formatForType(0, "decimal")).toBe("0.0");
  });
  it("does not emit exponent notation, which Pact cannot read", () => {
    expect(formatDecimal(1e-7)).not.toMatch(/e/i);
    expect(formatDecimal(1e-7)).toBe("0.0000001");
  });
  /**
   * THE SUBLIMATE OVERSPEND, AT ITS SOURCE. A MAX-fill button in the UI seeds a decimal input
   * with a full-precision on-chain balance string -- OURO declares 24 digits, so a real balance
   * can read "9.849999999999977033567654". Coercing that through a JS `number` and back via
   * `.toFixed(12)` ROUNDS it UP to "9.850000000000", which is MORE than the account holds; the
   * chain then refuses (or, worse, the margin is thin enough that it does not). A string that is
   * already a strict decimal literal must be passed straight through, never round-tripped.
   */
  it("never round-trips a decimal string through Number -- the balance stays exact", () => {
    const balance = "9.849999999999977033567654";
    expect(formatDecimal(balance)).toBe(balance);
    expect(formatForType(balance, "decimal")).toBe(balance);
    // Sanity check on the defect itself: the naive `Number(...).toFixed(12)` path this
    // closes really does rewrite the balance upward, which is why the string path exists.
    expect(Number(balance).toFixed(12)).toBe("9.850000000000");
  });
  it("separates list elements with SPACES, not commas", () => {
    expect(formatForType([1, 2, 3], "[integer]")).toBe("[1 2 3]");
    expect(formatForType([1, 2], "[decimal]")).toBe("[1.0 2.0]");
  });
  it("passes glyph accounts through verbatim rather than \\u-escaping them", () => {
    // JSON.stringify would mangle every Ouronet account, which is a glyph string.
    const acct = "Σ.ъΦĞρλξäF";
    expect(formatForType(acct, "string")).toBe(`"${acct}"`);
  });
  it("renders a guard as a read-keyset reference, not a literal", () => {
    // The convention across Ouronet: the code carries (read-keyset "ks") and the keyset
    // itself travels in the transaction's data under that name.
    expect(formatForType({ readKeyset: "ks" }, "guard")).toBe(`(read-keyset "ks")`);
    expect(formatForType("ks", "guard")).toBe(`(read-keyset "ks")`);
  });
  it("refuses a raw keyset object, which would inline something Pact cannot read", () => {
    expect(() => formatForType({ keys: ["k"], pred: "keys-all" }, "guard"))
      .toThrow(/NAME of the data key/);
  });
});

describe("every entrypoint's ghost builds", () => {
  // 423 real assertions: the ghost dictionary must cover every declared type, and the
  // formatter must have a rule for each. A gap in either shows up here.
  it.each(entrypointKeys())("%s", (key) => {
    const { code, warning } = buildGhostCall(key);
    expect(code.startsWith(`(${registry.namespace}.${key} `)).toBe(true);
    expect(warning).toMatch(/NOT SUBMITTABLE/);
  });
});

describe("ambiguity is refused, not guessed", () => {
  it("resolves a unique bare name", () => {
    expect(resolveByName("DPTF|C_Transfer")).toBe("TS01-C1.DPTF|C_Transfer");
  });
  it("refuses a name that resolves to two modules with different execution modes", () => {
    // Guessing is silent both ways: a defpact treated as direct sits half-finished; a direct
    // call treated as a defpact has no pact to continue.
    expect(() => resolveByName("SWP|C_AddFrozenLiquidity"))
      .toThrow(/ambiguous.*TS01-C3.*TS01-CP|ambiguous/s);
  });
});

describe("execution plans carry the facts that live in different keys", () => {
  it("marks a cursor pager as strictly ordered", () => {
    const p = planCall("TS02-C3.AQP-FVT|CCp_SweepRecomputeChunk");
    expect(p.mode).toBe("indirect-sequential");
    expect(p.transactions).toBe("many-sequential");
    expect(p.warnings.join(" ")).toMatch(/STRICTLY ORDERED/);
  });
  it("marks a fed slice as parallel-safe", () => {
    const p = planCall("TS02-C2.DPNF|Cp_WipeSlice");
    expect(p.mode).toBe("indirect-parallel");
    expect(p.warnings.join(" ")).toMatch(/Order-independent/);
  });
  it("says continuations are not gas-sponsored", () => {
    const p = planCall("TS01-CP.SWP|C_IssueStandardPool");
    expect(p.mode).toBe("defpact");
    expect(p.sponsored).toBe("step-0-only");
    expect(p.warnings.join(" ")).toMatch(/NOT GAS-SPONSORED/);
    expect(p.preferInstead).toBe("TS01-C3.SWP|C_IssueStandard");
  });
  it("refuses to build an unsupported route without an explicit opt-in", () => {
    expect(() => buildCall("TS01-CP.SWP|C_IssueStandardPool", {} as never))
      .toThrow(/not the supported route/);
  });
  it("explains a call as text", () => {
    expect(explainCall("TS01-C1.DPTF|C_Transfer")).toMatch(/DPTF\|C_Transfer/);
  });
});

describe("capabilities", () => {
  it("names the reader that computes them, on the SALE module", () => {
    const r = capabilityRecipe("TS02-CPAD.SPARK|C_BuySparks");
    expect(r?.reader).toBe("DEMIPAD-SPARK.URC_Acquire");
    // the reader's `amount` is the entrypoint's `sparks-amount` -- a rename, not a gap
    expect(r?.argsFrom["amount"]).toBe("sparks-amount");
  });
  it("is null when GAS_PAYER alone suffices", () => {
    expect(capabilityRecipe("TS01-C1.DPTF|C_Transfer")).toBeNull();
  });
  it("parses the angle-bracket wrapping the contract emits", () => {
    const c = parseCapability(`<(coin.TRANSFER "alice" "c:pool" 9.595000000000)>`);
    expect(c.name).toBe("coin.TRANSFER");
    expect(c.args).toEqual(["alice", "c:pool", { decimal: "9.595000000000" }]);
  });
  it("refuses a shape it does not recognise rather than silently dropping a leg", () => {
    expect(() => parseCapability("coin.TRANSFER alice bob 1.0")).toThrow(RegistryError);
  });
});

describe("ownership tells you whose key to ready", () => {
  it("distinguishes an entity from an account", () => {
    const own = getEntrypoint("TS01-C3.SWP|C_ToggleSwapCapability").ownership;
    const byReader = own.requires!.find(c => c.via === "reader");
    // `swpair` is a POOL ID. The account is what UR_OwnerKonto returns for it.
    expect(byReader?.subject).toBe("swpair");
    expect(byReader?.account).toMatch(/owner of/);
  });
  it("marks a conditional enforce as conditional", () => {
    const own = getEntrypoint("TS01-C1.DPTF|C_Transfer").ownership;
    const patron = own.requires!.find(c => c.account === "patron");
    // UEV_Patron enforces the patron's key only when self-paying; the gas station signs
    // on the sponsored path.
    expect(patron?.when).toBe("CONDITIONAL");
  });
});

describe("previews", () => {
  it("builds the cost preview, which lives on a different module", () => {
    const code = buildPreviewCall("TS01-C1.DPTF|C_ClearDispo", { patron: "p", account: "a" });
    expect(code).toBe(`(ouronet-ns.INFO-ONE.INFO_DPTF|ClearDispo "p" "a")`);
  });
  // THE LIST WAS EMPTY FOR THIS PACKAGE'S WHOLE HISTORY, and stopped being at 2.15.0. PureV31
  // put the Unity wrap pair on chain ahead of their `INFO_` readers, so they are the first
  // entrypoints the registry has ever carried with no preview.
  //
  // ASSERTED AS AN EXACT LIST, NOT RELAXED TO "SOME MAY LACK ONE". The point of the original
  // assertion was that a consumer can call `preview` on anything; what replaces it has to keep
  // saying which ones break that, or the next unpreviewable entrypoint arrives unannounced.
  // THE UNITY PAIR LEFT THIS LIST IN 2.16.0, AND NOT THE WAY THIS COMMENT PREDICTED. It said the
  // list goes back to `[]` when V32 ships the readers. V32 shipped them -- and the pair STILL did
  // not pair, because the `LQD` -> `LIQUID` category rename needs a `PREVIEW_ALIAS` entry in
  // `_registry.py` and theirs was never written, while the four Stoa wraps beside them had one.
  //
  // The lesson is about where the next failure of this shape will come from: this test watches
  // the SYMPTOM (an entrypoint with no preview) and cannot distinguish "the chain has no reader"
  // from "the generator cannot see the reader the chain has". For a whole round it reported the
  // pair correctly and for the wrong reason, and the exemption that excused them said "remove
  // once V32 is SENT" -- so the waiver and the real gap covered for each other.
  //
  // 2.16.0's three were PureV38's, and they were the first case: the readers did not exist yet.
  //
  // THE LIST IS EMPTY AGAIN AS OF 2.20.0, and this time for the reason the comment above
  // originally predicted: `INFO_AQP-DSA|IssueAgency`, `|ReopenAgency` and `|CloseAgency` are now
  // ON CHAIN and the generator pairs them. Previews 473 -> 476, and those three are the whole
  // difference.
  //
  // WHY THAT IS WORTH A SENTENCE RATHER THAN A SILENT DELETION. The last time this list was
  // expected to empty it did not, because the readers existed and the generator could not SEE
  // them -- a missing `PREVIEW_ALIAS` entry -- so the waiver and the real gap covered for each
  // other for a whole round. The distinction between "the chain has no reader" and "the
  // generator cannot see the reader the chain has" is invisible to this test, which is why
  // emptying it was checked against the registry rather than assumed: all 463 entrypoints now
  // resolve a preview, so there is nothing left to exempt.
  //
  // IT STAYS AN EXACT LIST, not a relaxed "some may lack one". An empty array is the strongest
  // form of this assertion and the next unpreviewable entrypoint has to announce itself.
  //
  // ANNOUNCED 2.24.0 (PureV63). One entrypoint ships ahead of its `INFO_` reader again:
  // `AQP-FVT|C_IssueScoreFromLatchedTemplate`, the "register an LP to the farm" op.
  // `INFO_AQP-FVT|IssueScoreFromLatchedTemplate` DOES NOT EXIST in `09_AQP-INFO.pact` and is
  // carried upstream in `PREVIEW_EXEMPT` as an acknowledged debt. It is listed here rather than
  // the assertion being relaxed, exactly as the note above requires -- a consumer pricing this
  // op has nothing to read and must check `.preview` first.
  //
  // THIS LIST MUST GO BACK TO EMPTY. The fix is a Pact change (write the reader, pair it), not
  // an entry here; the entry only stops the debt being silent in the meantime.
  //
  // SEVENTEEN MORE IN 2.27.0 (PureV80), AND THEY ARE A DIFFERENT CASE FROM EVERY ENTRY ABOVE.
  // `TS02-C4` is the Elite-Auryn orchestrator: each of its `ELITE|C_*` doors is the EXACT twin
  // of a generic op that already exists and is already previewed -- `ELITE|C_Transfer` against
  // `DPTF|C_Transfer`, `ELITE|C_Coil` against `ATS|C_Coil`, and so on. The two are partitioned
  // by an id guard (the generic refuses an Elite-Auryn id, the orchestrated one requires at
  // least one), and they call the SAME unmodified core function.
  //
  // THE PRICE IS IDENTICAL, MEASURED NOT ASSUMED: the resettle leg TS02-C4 adds collects no
  // IGNIS, and on the common path it is one decimal comparison and no write (the stored
  // Elite-DEB is read before the move and compared after -- if the tier did not cross, nothing
  // is written). So the twin's existing preview is the correct quote, and owner ruling
  // 2026-12-24 was explicit that no new `INFO_` readers are needed for them.
  //
  // THEY ARE LISTED RATHER THAN THE ASSERTION BEING RELAXED, for the reason the note above
  // gives: this test cannot tell "no reader exists" from "the generator cannot see it", so a
  // relaxed rule would hide the next real gap. A consumer pricing one of these must read the
  // GENERIC twin's preview; `.preview` is undefined here and must be checked first.
  //
  // UNLIKE the entry above, this list is NOT a debt to be paid by writing readers. Adding
  // seventeen `INFO_` functions that each duplicate an existing one would be seventeen more
  // things to keep in agreement with a price that is by construction the same.
  // GREW 18 -> 53 WITH PureV81, and the growth is checked rather than trusted -- see the
  // assertion below the list. V81 added 34 orchestrated twins (11 DPOF, 17 VST, 6 ATS) for the
  // same reason the original seventeen exist: a generic door refuses an Elite-Auryn id and the
  // `ELITE|` twin accepts one, both calling the SAME unmodified core.
  const KNOWN_UNPREVIEWABLE: string[] = [
    "TS02-C3.AQP-FVT|C_IssueScoreFromLatchedTemplate",
    "TS02-C4.ELITE|CC_WipeHeavyOrtoFungible",
    "TS02-C4.ELITE|C_AddQuantityOrtoFungible",
    "TS02-C4.ELITE|C_Awake",
    "TS02-C4.ELITE|C_Bless",
    "TS02-C4.ELITE|C_Brumate",
    "TS02-C4.ELITE|C_BulkTransfer",
    "TS02-C4.ELITE|C_BulkTransferOrtoFungible",
    "TS02-C4.ELITE|C_Burn",
    "TS02-C4.ELITE|C_BurnOrtoFungible",
    "TS02-C4.ELITE|C_ClearDispo",
    "TS02-C4.ELITE|C_Coil",
    "TS02-C4.ELITE|C_ColdRecovery",
    "TS02-C4.ELITE|C_Constrict",
    "TS02-C4.ELITE|C_Curl",
    "TS02-C4.ELITE|C_DirectRecovery",
    "TS02-C4.ELITE|C_Freeze",
    "TS02-C4.ELITE|C_Hibernate",
    "TS02-C4.ELITE|C_HotRecovery",
    "TS02-C4.ELITE|C_KickStart",
    "TS02-C4.ELITE|C_Merge",
    "TS02-C4.ELITE|C_Mint",
    "TS02-C4.ELITE|C_MintOrtoFungible",
    "TS02-C4.ELITE|C_MultiBulkTransfer",
    "TS02-C4.ELITE|C_MultiTransfer",
    "TS02-C4.ELITE|C_RepurposeBlessed",
    "TS02-C4.ELITE|C_RepurposeFrozen",
    "TS02-C4.ELITE|C_RepurposeHibernating",
    "TS02-C4.ELITE|C_RepurposeMerge",
    "TS02-C4.ELITE|C_RepurposeReserved",
    "TS02-C4.ELITE|C_RepurposeSleeping",
    "TS02-C4.ELITE|C_RepurposeSlumber",
    "TS02-C4.ELITE|C_RepurposeVested",
    "TS02-C4.ELITE|C_ResettleScores",
    "TS02-C4.ELITE|C_Reverse",
    "TS02-C4.ELITE|C_Sleep",
    "TS02-C4.ELITE|C_Slumber",
    "TS02-C4.ELITE|C_Transfer",
    "TS02-C4.ELITE|C_TransferOrtoFungible",
    "TS02-C4.ELITE|C_TransmitOrtoFungible",
    "TS02-C4.ELITE|C_Transmute",
    "TS02-C4.ELITE|C_Unvest",
    "TS02-C4.ELITE|C_UpdateEliteAccount",
    "TS02-C4.ELITE|C_UpdateEliteAccountSquared",
    "TS02-C4.ELITE|C_Vest",
    "TS02-C4.ELITE|C_VestedCoil",
    "TS02-C4.ELITE|C_VestedCurl",
    "TS02-C4.ELITE|C_Wipe",
    "TS02-C4.ELITE|C_WipeCleanOrtoFungible",
    "TS02-C4.ELITE|C_WipePureOrtoFungible",
    "TS02-C4.ELITE|C_WipeSlim",
    "TS02-C4.ELITE|C_WipeSlimOrtoFungible",
    "TS02-C4.ELITE|Cp_WipeSliceOrtoFungible",
  ];

  // A LIST IS NOT A REASON, so the list is checked against the reason it stands on. Every
  // `ELITE|` entry above is excused on the grounds that its GENERIC twin is already previewed
  // and the price is identical; this asserts exactly that, per entry. An entry added here
  // without a previewed generic of the same verb now fails -- which is what stops the list
  // growing into a place to hide a missing reader.
  //
  // ONE EXEMPTION, AND IT IS NOT A TWIN OF ANYTHING. `ELITE|C_ResettleScores` IS the resettle
  // leg rather than an orchestrated copy of a generic op, so there is no generic to quote. It
  // collects no IGNIS at all, which is why nothing is owed.
  const RESETTLE_LEG = "TS02-C4.ELITE|C_ResettleScores";
  it("every unpreviewable ELITE| door has a PREVIEWED generic twin of the same verb", () => {
    const previewed = entrypointKeys().filter((k) => getEntrypoint(k).preview);
    const orphans = KNOWN_UNPREVIEWABLE.filter((k) => k.startsWith("TS02-C4.ELITE|"))
      .filter((k) => k !== RESETTLE_LEG)
      .filter((k) => {
        // THE DPOF TWINS CARRY A SUFFIX THEIR GENERIC DOES NOT. `ELITE|C_Transfer` was already
        // taken by the true-fungible twin, so the ortofungible eleven are
        // `ELITE|C_TransferOrtoFungible` and so on, against a generic `DPOF|C_Transfer`. Owner
        // ruling 2026-12-26 chose that spelling for consistency with `AQP-STAKE|C_StakeOrtoFungible`.
        // Strip it before looking for the twin, or all eleven read as orphans.
        const verb = k.split("|").pop()!.replace(/OrtoFungible$/, "");
        return !previewed.some(
          (p) => !p.startsWith("TS02-C4.ELITE|") && p.split("|").pop() === verb,
        );
      });
    expect(orphans).toEqual([]);
  });

  it("every entrypoint has one -- the latched template, plus TS02-C4's previewed-by-twin doors", () => {
    const without = entrypointKeys().filter(k => !getEntrypoint(k).preview);
    expect(without.sort()).toEqual(KNOWN_UNPREVIEWABLE);
  });
});
