import { describe, it, expect } from "vitest";
import { concurrencyOf, type Concurrency } from "../src/concurrency.js";
import { partitionOf } from "../src/partition.js";
import { registry } from "@ouronet/talos-registry";

/**
 * THE THREE VERDICTS THE PAPYRUS NOW SHOWS — owner ruling 2026-10-28.
 *
 * *"if its paralelizable would show paralle, if it's sequential it should show sequential free
 * (no defpacts) or sequential constraint (defpacts)."*
 *
 * DRIVEN OFF THE REAL REGISTRY, not fixtures. A classifier of registry data tested only against
 * hand-written `PartitionMeta` objects proves it handles the shapes I imagined — which is the
 * mistake that made the migration matrix wrong four times. Every entrypoint that carries a
 * partition is classified here, and the counts are asserted, so a registry release that adds a
 * shape this function does not know about fails rather than falling through silently.
 */

type Entry = { execution?: { partition?: { kind?: string; shape?: string } } };
const ENTRYPOINTS = (registry as unknown as { entrypoints: Record<string, Entry> }).entrypoints;

const withPartition = Object.entries(ENTRYPOINTS)
  .filter(([, e]) => !!e.execution?.partition);

describe("the registry's partitions, classified", () => {
  it("the population is what was measured — so a release that changes it is visible", () => {
    // 2.15.0: 453 entrypoints, 34 carrying a partition. If these move, the mapping below has to
    // be re-read against the new data rather than assumed to still hold.
    //
    // WAS 447/34 AT 2.13.0, and this delta is six gains with no reclassification. PureV31 put
    // UNITY on chain and brought the Ouronet-side surface of it: `LQD|C_WrapUnity`,
    // `LQD|C_UnwrapUnity`, `VST|C_Bless`, `VST|C_CreateBlessedLink`, `VST|C_RepurposeBlessed`
    // and `AQP-SCR|C_SetSingleShareWeight`. Every one is a PLAIN CLIENT -- one transaction, no
    // slicing, no cursor -- so none carries a partition block. Verified by filtering
    // `withPartition` for the six by name: none present. The classification below
    // (20 list/partition, 4 list/reduction, 8 architectural, 2 cursor) is therefore untouched.
    //
    // ONE OF THE SIX IS WORTH A CONSUMER'S ATTENTION ANYWAY, though not this test's: the two
    // wrap entrypoints carry NO `preview`, the first in the registry's history to carry none.
    // See @ouronet/talos-registry 2.15.0's CHANGELOG.
    //
    // WAS 441/34 AT 2.12.0. THE POPULATION MOVED AND THE PARTITION COUNT DID NOT, which is the
    // answer this test exists to force someone to check. PureV23 added the six Equity company
    // entrypoints -- IssueShares, RetireShares, PauseCompany, SetCompanyBranding,
    // UpgradeCompanyBranding, RotateCompanyCreator -- and every one is a PLAIN CLIENT: one
    // transaction, no slicing, no cursor, so none carries a partition block. Verified by
    // filtering `withPartition` for the six by name: none present. The classification below
    // (20 list/partition, 4 list/reduction, 8 architectural, 2 cursor) is therefore untouched.
    //
    // WAS 442/36 AT 2.9.0, and that delta was three losses and one gain rather than drift. V18
    // moved `AQP-POOL|CCp_BatchDrain*` to the admin band, which the registry does not index,
    // and `AQP-EVCT|Cp_EvictMultiRewards` arrived with a partition block of its own.
    //
    // WAS 453/34 AT 2.15.0. PureV38 added three — `AQP-DSA|CC_IssueAgency`, `C_CloseAgency` and
    // `CC_ReopenAgency` — and none carries a partition, so the count below is untouched again.
    // Checked rather than assumed, because two of the three are `CC_` (heavy): heaviness is
    // about the gas a SINGLE transaction reaches, while a partition is about a call being CUT
    // INTO several, and conflating the two is how a fused op would end up classified as a
    // pager. `CC_IssueAgency` fuses five legs into ONE transaction; there is nothing to slice.
    //
    // THE THREE ALSO CARRY NO `preview`, which is this release's version of the note above
    // about the wrap pair — and that pair now PAIRS, so they are no longer the exception.
    // See @ouronet/talos-registry 2.16.0's CHANGELOG for both halves.
    //
    // WAS 456/34 AT 2.16.0. PureV44 added FIVE — `AQP-FVT|C_LatchFarmTemplate`,
    // `C_ClearFarmTemplate`, `C_RegisterScoreEntity`, `C_AdmitScoreEntity` and
    // `C_RecomputeMemberCounts` — the farm-template surface. Measured, not assumed: all five
    // report `execution.mode: "direct"` and none carries a partition block, so `withPartition`
    // is untouched at 34 and the mapping below needs no new entry.
    //
    // TWO OF THE FIVE ARE `CC_` (heavy) AND STILL CARRY NO PARTITION, which is the same
    // distinction the 2.15.0 note had to make: heaviness is about the gas ONE transaction
    // reaches, a partition is about a call being CUT INTO several. `C_LatchFarmTemplate`
    // reads the farm's membership to derive its exemplar — heavy — but it is one write and
    // there is nothing to slice. `C_RecomputeMemberCounts` is the same shape.
    //
    // THIS ASSERTION IS WHY PAPYRUS SITS UPSTREAM OF NOTHING AND DOWNSTREAM OF THE REGISTRY.
    // It reads the registry through a workspace SYMLINK, so the data moves the instant the
    // package next door changes, with no install step in between — and the monorepo runs every
    // workspace's tests before publishing any of them. A stale count here does not fail
    // papyrus later, it BLOCKS talos-registry's own publish. It did exactly that on 2026-11-26.
    // WAS 461/34 AT 2.18.0. PureV45 added TWO -- `AQP-FVT|C_RejectScoreEntity` and
    // `C_WithdrawScoreEntity`, the pending queue's two exits. Measured: both report
    // `execution.mode: "direct"` with no partition block, so `withPartition` is untouched at 34
    // and the mapping below needs no new entry. A row DROP has nothing to slice.
    //
    // THIS ASSERTION HAS NOW BLOCKED TWO CONSECUTIVE PUBLISHES (2.18.0 and 2.19.0), and the
    // cost is always paid by talos-registry rather than by papyrus. The monorepo runs every
    // workspace's tests before publishing ANY of them, and papyrus reads the registry through a
    // workspace SYMLINK -- so the moment the registry regenerates next door, this number is
    // stale and the sibling's release dies on it. talos-registry's own tests were green both
    // times.
    //
    // IF YOU ARE BUMPING talos-registry: update this line IN THE SAME COMMIT. Measure it, do
    // not guess -- `node -e` over `../talos-registry/src/data/registry.json`, counting
    // `Object.keys(entrypoints).length` and the entries with `execution.partition`. The second
    // number moving is the interesting one; it means a new entrypoint is PARTITIONED and the
    // concurrency mapping below needs a real decision, not a new total.
    //
    // WAS 463/34 AT 2.21.0. PureV63 added THREE -- `AQP-FVT|C_IssueScoreFromLatchedTemplate`
    // (register an LP to the farm) and the two agency setters, `AQP-DSA|C_SetAgencyAdminName`
    // and `C_SetAgencySlots`. MEASURED, not assumed: all three report
    // `execution.mode: "direct"` with no partition block, so `withPartition` stays at 34 and
    // the mapping below needs no new entry. Only the total moves -- which the note above calls
    // the uninteresting half, and it is.
    //
    // PureV65 (zero comments, zero dot calls, 19 interface bumps) adds NO entrypoint at all, so
    // neither number moves across that deploy.
    //
    // WAS 466/34 AT 2.25.0. THIS IS THE THIRD CONSECUTIVE PUBLISH IT HAS BLOCKED, and the one
    // the note above predicted in those words: talos-registry 2.26.0 regenerated from the chain
    // after PureV73/V75 and added ONE -- `TS02-C3.AQP-FVT|C_InjectCurrent` -- without updating
    // this line in the same commit. The cost landed, again, on a sibling's release: ouronet-core
    // 5.5.0 died here with every one of its own 968 specs green.
    //
    // MEASURED, not assumed: `C_InjectCurrent` reports `execution.mode: "direct"` with
    // `partition: null`, so `withPartition` stays at 34 and the mapping below needs no new
    // entry. Only the total moves -- the half this file's own note calls the uninteresting one.
    //
    // THE INSTRUCTION ABOVE IS NOW ENFORCED RATHER THAN WRITTEN DOWN. `talos-registry` carries
    // its own test asserting this literal matches its registry, so the next regeneration fails
    // in the package that CAUSED it instead of in whichever sibling happens to publish next. A
    // rule that has been ignored three times is not a rule, it is a comment.
    // WAS 478/34 AT 2.26.0. PureV80 is the first deploy to move the PARTITION count, and it
    // moves it DOWN -- 34 -> 32 -- which is the safe direction and the reason this one does
    // not need a mapping decision. Both losses are deletions, not reclassifications:
    // `AQP-FVT|Cp_FvtFixSlice` (a fed slice over the stale-user list) and
    // `AQP-FVT|CC_Inject` (a cursor whose pager walked the same set). V80 makes a score
    // INCAPABLE of going stale -- the Elite tier and the aggregate promile are propagated
    // eagerly by the transaction that moves them -- so there is no set left to traverse and
    // the surviving `C_Inject` carries no partition at all.
    //
    // THE RULE THE NOTE ABOVE STATES IS UNCHANGED AND STILL THE POINT: a partition count that
    // RISES means a newly partitioned entrypoint needs a real entry in the mapping below. A
    // count that falls because the entrypoints were deleted needs only that the mapping no
    // longer names them, which the `no fall-through` case below verifies directly.
    //
    // The total moves 478 -> 488: ten net additions, dominated by TS02-C4's seventeen
    // `ELITE|C_*` doors arriving against the nine inject/unstale entrypoints that left.
    //
    // 524 -> 525 WITH PureV89 (sent 2027-01-01, the same day): ONE more --
    // `TS02-C3.AQP-STAKE|C_StakeTrueFungibleMulti`, the STAKE twin of V88's reassign door. Same
    // motive and a measured one: V88's 219-leg dispersal landed in FIVE transactions for
    // 9,351,751 gas against 21,689,760 unpacked, a 56.9% saving, so the same collapse was
    // applied to staking. It is NOT a partition either -- one transaction, one shared custody
    // transfer, N credit legs -- so `withPartition` stays at 32 again.
    //
    // 523 -> 524 WITH PureV88 (sent 2027-01-01): ONE more --
    // `TS02-C3.AQP-STAKE|C_ReassignTrueFungibleStakeBeneficiaryMulti`, the many-leg true-fungible
    // reassignment. It exists because a 219-leg Elite Dispersal took 271 SECONDS to construct as
    // one transaction per recipient, and construction cost scales with transaction COUNT.
    // 488 -> 523 WITH PureV81 (sent 2026-12-26): thirty-five more, and all but one are
    // TS02-C4 twins. V80 partitioned the true-fungible surface only; V81 finished the job --
    // eleven DPOF doors (the whole ortofungible half of the Elite class had NO orchestrated
    // twin, and `V|ELITEAURYN` exists on chain), seventeen VST doors, six ATS doors, plus
    // `ELITE|C_UpdateEliteAccountSquared`.
    //
    // THE PARTITION COUNT DOES NOT MOVE, and that is the point of checking it separately: a
    // twin is not a partitioned entrypoint. Each new door is one transaction that calls the
    // same unmodified core its generic calls and then resettles -- nothing is cut into slices,
    // so `withPartition` stays at 32 while the total grows by 35.
    expect(Object.keys(ENTRYPOINTS).length).toBe(525);
    expect(withPartition.length).toBe(32);
  });

  it("classifies every partitioned entrypoint, with no fall-through to the default", () => {
    /**
     * THE FALL-THROUGH IS THE POINT OF THIS TEST. `concurrencyOf` deliberately answers
     * `sequential-free` for anything it does not recognise, which is the safe reading — but it
     * means an unrecognised shape is INDISTINGUISHABLE from a real `cursor` in the output. So
     * recognition is asserted structurally here: every entry must match one of the four known
     * (kind, shape) pairs.
     */
    const KNOWN = new Set([
      "list/partition", "list/reduction", "cursor/undefined", "architectural/undefined",
    ]);
    const unknown = withPartition
      .map(([k, e]) => [k, `${e.execution!.partition!.kind}/${e.execution!.partition!.shape}`])
      .filter(([, sig]) => !KNOWN.has(sig as string));
    expect(unknown, "an unrecognised partition shape reads as `sequential-free` by default — "
      + "which is SAFE but silent. Read the new shape and give it an explicit branch.")
      .toEqual([]);
  });

  it("maps the four shapes onto the three verdicts, by count", () => {
    const tally = new Map<Concurrency, number>();
    for (const [key] of withPartition) {
      const v = concurrencyOf(partitionOf(key));
      tally.set(v.kind, (tally.get(v.kind) ?? 0) + 1);
    }
    // 19 list/partition → parallel; 4 reduction + 1 cursor → sequential-free; 8 defpacts.
    //
    // WAS 20/6/8 AT 2.26.0, and PureV80's two deletions land one in each of the first two:
    // `AQP-FVT|Cp_FvtFixSlice` was the list/partition (parallel 20 → 19) and
    // `AQP-FVT|CC_Inject` was one of the two cursors (sequential-free 6 → 5). The defpact
    // count is untouched -- the SWP eight below are the whole of it and V80 went nowhere near
    // them.
    //
    // THE CURSOR COUNT IS NOW ONE, which is worth noticing rather than just recording: the
    // `cursor` branch of `concurrencyOf` is exercised by exactly `CC_SweepRevokeAnchor`. If
    // that one is ever deleted too, this tally stops covering the branch at all while still
    // passing -- the fall-through case above is what would still catch an unknown shape, but
    // nothing would catch a cursor being misclassified.
    expect(Object.fromEntries(tally)).toEqual({
      "parallel": 19,
      "sequential-free": 5,
      "sequential-constrained": 8,
    });
  });

  it("the eight constrained ones are exactly the defpact-routed SWP operations", () => {
    const constrained = withPartition
      .map(([k]) => [k, concurrencyOf(partitionOf(k)).kind] as const)
      .filter(([, k]) => k === "sequential-constrained")
      .map(([k]) => k)
      .sort();
    // NAMES TAKEN FROM THE REGISTRY, not from the defpact twins. The first draft of this list
    // was written from the `TS01-CP.*` side and three of eight were wrong — `C_AddLiquidity`
    // is not `C_AddStandardLiquidity`, `C_IssueStable` is not `C_IssueStablePool`. The
    // `architectural` partition is declared on the SINGLE-SHOT entrypoint, and its `via` names
    // the pact twin; the two families are spelled differently and only one is indexed here.
    expect(constrained).toEqual([
      "TS01-C3.SWP|C_AddFrozenLiquidity",
      "TS01-C3.SWP|C_AddGlacialLiquidity",
      "TS01-C3.SWP|C_AddIcedLiquidity",
      "TS01-C3.SWP|C_AddLiquidity",
      "TS01-C3.SWP|C_AddSleepingLiquidity",
      "TS01-C3.SWP|C_IssueStable",
      "TS01-C3.SWP|C_IssueStandard",
      "TS01-C3.SWP|C_IssueWeighted",
    ]);
  });
});

describe("the classification refuses to guess PARALLEL", () => {
  /**
   * THE ASYMMETRY. Calling a parallel op sequential costs wall-clock time; calling a SEQUENTIAL
   * op parallel invites firing N transactions at once against an operation whose batch N+1
   * depends on batch N — and for a `reduction` that means sending calls whose arguments are
   * nonce ids that do not exist yet. So `parallel` requires positive evidence.
   */
  const notParallel = (p: unknown, why: string) =>
    expect(concurrencyOf(p as never).kind, why).not.toBe("parallel");

  it("needs BOTH kind:list and shape:partition", () => {
    notParallel({ kind: "list", reason: "x" }, "a list with no declared shape");
    notParallel({ kind: "list", shape: "reduction", reason: "x" }, "a reduction");
    notParallel({ kind: "cursor", reason: "x" }, "a pager");
    notParallel({ kind: "architectural", steps: 3, reason: "x" }, "a defpact");
    notParallel({ kind: "something-new", shape: "partition", reason: "x" }, "an unknown kind");
    // And the one positive case, so the test is not vacuously satisfied by always-false.
    expect(concurrencyOf({ kind: "list", shape: "partition", axis: "xs", reason: "x" } as never)
      .kind).toBe("parallel");
  });

  it("no partition at all is SINGLE, not a split of unknown shape", () => {
    // Most of the 442 entrypoints are here, and it is a complete answer rather than a gap.
    for (const p of [null, undefined])
      expect(concurrencyOf(p).kind).toBe("single");
  });
});

describe("each verdict says the defpact word, or does not", () => {
  it("only the constrained verdict mentions a defpact", () => {
    // The owner's distinction is precisely "no defpacts" vs "defpacts", so the WORD carries the
    // meaning and must appear on exactly one side of it.
    const v = (p: unknown) => concurrencyOf(p as never);
    expect(v({ kind: "architectural", steps: 3, via: "TS01-CP.X|Y", reason: "" }).why)
      .toMatch(/defpact/);
    for (const p of [{ kind: "cursor", reason: "" },
                     { kind: "list", shape: "reduction", reason: "" },
                     { kind: "list", shape: "partition", reason: "" }])
      expect(v(p).why, JSON.stringify(p)).toMatch(/No defpact is involved\.|independent slice/);
  });

  it("the labels are the owner's three words", () => {
    const label = (p: unknown) => concurrencyOf(p as never).label;
    expect(label({ kind: "list", shape: "partition", reason: "" })).toBe("parallel");
    expect(label({ kind: "cursor", reason: "" })).toBe("sequential · free");
    expect(label({ kind: "architectural", steps: 2, reason: "" })).toBe("sequential · constrained");
  });
});

/**
 * THE HOST-RENDER BLOCK STAYED IN OURONETUI, and deliberately.
 *
 * The original of this file carried a fourth `describe` asserting that `RegistryOpCFMModal`
 * actually renders this verdict — because a facility that is built, unit-tested and never
 * rendered is a shape this migration already produced once (the `blocked` prop existed for a
 * day before anything passed it).
 *
 * That assertion is about a FILE IN THE CONSUMER, so it cannot move here: this package has no
 * `src/components/`, and a test reading `process.cwd()` would silently pass over a missing file
 * or fail for a reason that has nothing to do with the classifier. It lives on in
 * `OuronetUI/src/__tests__/concurrency-of.test.ts`, which now contains only that block.
 *
 * So the split is by WHO OWNS THE FACT, not by convenience: the classifier's behaviour is the
 * package's, and whether a surface shows it is the surface's.
 */
