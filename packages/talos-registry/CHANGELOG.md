## 2.31.0 — 2027-01-01

**PureV89 LANDED: THE STAKE TWIN OF THE MULTI-LEG DOOR, AND THE ICO's FIRST DEADLINE. Surface
`cfc96d4099a2cee1` -> `9dbf8caae67afbba`; entrypoints 524 -> **525**, previews 485 -> **486**.**

### The one new entrypoint

`TS02-C3.AQP-STAKE|C_StakeTrueFungibleMulti` takes
`(patron, executor, pool-id, dptf-id, beneficiaries, amounts)` — the last two POSITIONALLY
ALIGNED lists — and stakes to N beneficiaries in ONE transaction. The contract performs ONE
custody transfer of the summed total and then credits N times, because the asset moves
owner -> vault regardless of who earns from it.

**ITS SHAPE IS NOT THE REASSIGN DOOR'S, AND THE DIFFERENCE IS A TRAP.** Six parameters, not
seven, and slot 1 is `executor` where the reassign door has `owner`:

| | |
|---|---|
| reassign | `patron, owner, pool-id, dptf-id, current-beneficiary, new-beneficiaries, amounts` |
| **stake** | `patron, executor, pool-id, dptf-id, beneficiaries, amounts` |

A consumer that copies its reassign call site and swaps the entrypoint name gets
`Arguments do not match` — `buildCall` rejects a SUPERSET as well as a missing key, and the
two produce the SAME message. Build from `EXECUTION_SPECS[entrypoint].params`, never by
spreading a form.

### There is NO unstake twin, and that is deliberate

An unstake's transfer runs vault -> owner with a per-`(owner, beneficiary)` sufficiency check
that cannot be collapsed onto a total, so the saving does not exist in that direction. The
contract omits `direction` from the capability rather than defaulting it.

### The preview diverges from the execution, as 455 of 472 now do

`AQP-INFO.INFO_AQP-STAKE|StakeTrueFungibleMulti` takes
`(patron, pool-id, owner-id, beneficiaries, dptf-id, amounts)` — the same six slots, REORDERED,
with the execution naming the CALLER (`executor`) and the preview naming the ROLE (`owner-id`).
Zipping the two lists positionally passes a pool id where a token id belongs. This is
`TOOLTIP-CANON.md`'s structural claim almost verbatim; `same` held at 17 for a second
consecutive round and has never once moved upward.

### 2.30.0 WAS NEVER PUBLISHED, AND THIS RELEASE DOES NOT REUSE ITS NUMBER

2.30.0 carries V88's surface and was built and installed locally into OuronetUI by hand, but
npm's `latest` is still 2.29.0. Folding V89 into 2.30.0 would have been tempting and wrong: it
would put TWO DIFFERENT CONTENTS behind one version string, which is the exact fault that cost
three debugging runs on 2027-01-01 — published 2.29.0 had 523 entrypoints while the source tree
at 2.29.0 had 524, so no pin could express the difference and nothing downstream could find it
by inspection. A version that was never published still must not be redefined once anything has
installed it.

### Contract change with no registry surface: the StoaICO now has a deadline

`STOAICO.A_Stake` refuses past block **1,000,000** (`SALE_CLOSE_HEIGHT`, a `defconst`, not a
stored field). Collection, unstaking and urSTOA redemption are UNAFFECTED and stay open for
ever — `wstoa-supply` is 0 and no `A_Inject` has run, so every distribution the sale exists to
make is still ahead of the close. `A_Stake` is admin-only and carries no registry entrypoint,
so nothing in this package changes; two new readers exist on chain for clients that want to
show the state (`UR_SaleCloseHeight`, `URC_SaleIsOpen`).

## 2.30.0 — 2027-01-01

**PureV88 LANDED: A MULTI-LEG BENEFICIARY REASSIGNMENT. Surface `2aa6d6db0914f58b` ->
`cfc96d4099a2cee1`; entrypoints 523 -> **524**, previews 483 -> **485**.**

### The one new entrypoint, and why a consumer cares

`TS02-C3.AQP-STAKE|C_ReassignTrueFungibleStakeBeneficiaryMulti` takes
`(patron, owner, pool-id, dptf-id, current-beneficiary, new-beneficiaries, amounts)` — the
last two POSITIONALLY ALIGNED lists — and reassigns N beneficiaries in ONE transaction. The
contract vacates the current beneficiary ONCE over the summed total and credits N times, so N
legs run the 11-phase stake chain N+1 times instead of 2N.

It is a SECOND DOOR, not a replacement: `C_ReassignTrueFungibleStakeBeneficiary` is unchanged
and still takes the scalar `new-beneficiary` / `amount` pair. A client picks per batch, and the
multi door is a LOSS at N=1 — its shared settle bundle costs 5,533 gas against the single
door's 5,137.

### THIS RELEASE IS NOT OPTIONAL FOR ANY CONSUMER THAT CALLS THE NEW DOOR

`buildCall` resolves the entrypoint out of THIS package's bundled `data/registry.json`. A
consumer pinned to 2.29.0 that names the multi entrypoint gets
`RegistryError: Unknown entrypoint ... not in surface 2aa6d6db0914f58b` — thrown at the first
call, after whatever preflight work the consumer has already paid for.

**That is not hypothetical; it happened on 2027-01-01.** OuronetUI wired the packed dispersal,
regenerated its own `executionSpecs.generated.ts` from the fresh snapshot, and shipped a test
asserting *"the entrypoint exists in the generated registry specs"* — which was TRUE. It
resolved `@ouronet/talos-registry` at the published 2.29.0, which did not have it. Two
artefacts, one of them regenerated and one of them pinned, and an assertion about the first
read as proof about the second.

**Worse, both artefacts carried the SAME VERSION NUMBER** — the source tree sat at 2.29.0 with
524 entrypoints in it while published 2.29.0 had 523, so no version pin could express the
difference and no inspection downstream could find it. This release exists to make that
difference expressible. Consumers should assert against `buildCall` itself, not against a
locally generated table; `surfaceHash` is the cheap check if you only want one.

### Also in the snapshot

Nineteen `moduleHash` fields moved — `RPS`, `AQP-FVT`, `AQP-STAKE`, `AQP-VCT`, `MTX-AQP`,
`AQP-DSA`, `AQP-EVCT`, `AQP-RPSC`, `AQP-INFO`, `TS02-C3`, `TS02-C4`, `AQP-BOOT`, `DSP` — plus
the two AppReads rebound onto the bumped interfaces. Four interfaces advanced:
`AcquisitionRewardPerShareV21`, `AcquisitionFarmsVaultsTreasuriesV18`, `AcquisitionStakeV2`,
`TalosStageTwo_ClientThreeV23`.

## 2.29.0 — 2026-12-27

**PureV84 LANDED: ONE DOMINANCE POINT PER FVT, NOT ONE PER MEMBER. Surface
`593528091bd4f1a9` -> `2aa6d6db0914f58b`; entrypoints UNCHANGED at 523, previews UNCHANGED
at 483.**

### Nothing you call has changed, and that is the whole report

**The entire diff against 2.28.0 is 300 `moduleHash` fields and the one `surfaceHash` derived
from them** — every one of them on `TS02-C3`, `TS02-C4` or an `AQP-INFO` preview, the three
things the round redeployed. Zero parameters, zero arities, zero types, zero prices, zero
preview pairings, zero sponsorship flags.

Corroborated from the other end rather than asserted: regenerating OuronetUI's execution specs
against this snapshot produced a **two-line diff**, both lines the surface hash, with 466 specs
and 57 skipped unchanged.

**So why release it at all.** Because the snapshot's claim is *"this is the callable surface of
the DEPLOYED contracts"*, and after a deploy that claim is false until it is re-cut. A consumer
that reads `surfaceHash` to know which chain state it was compiled against would be told the
wrong one, and `provenance.moduleHash` would name modules that are no longer at those hashes.
The package exists so a consumer never has to ask the chain; that only works if the artefact is
kept honest about the chain. A release that buys no behaviour is still the correct release when
the thing being distributed is a statement of fact.

### What the round changed on chain

The Dominance Point is a property of the whole farm or vault — `XI_DomScalar` derives one `g`
from the FVT total and writes **that same `g`** into every member's epoch row. But the figure it
was measured against was the user's worth in **one member**, applied once per member, so a
holder spread over N members received **N dominance points**.

It was invisible because a single-member FVT cannot distinguish the two readings — the
per-member figure *is* the FVT-wide figure. Every dominance FVT on chain and in every test had
exactly one member until `OuroLpFarm` gained its second triplet at lane epoch 18.

The fix is one argument: a new `RPS::URC_UserFvtDominanceFigure(user, pool, fvt)` sums the
per-member figures, and the collect and preview paths pass it instead. It is **not** on this
package's surface, because it is an internal reader rather than a Talos entrypoint — which is
precisely why 523 did not move.

### Modules whose hashes moved

`TS02-C3`, `TS02-C4` (the two Talos modules in the round) and the `AQP-INFO` previews they
front. `AcquisitionRewardPerShareV19 -> V20` carried eleven sovereign modules with it, but only
the Talos pair and AQP-INFO appear in this artefact — the rest are not client-facing and the
registry does not index them.

---

## 2.28.0 — 2026-12-26

**PureV81 LANDED AND IT CLOSED THE ELITE PARTITION. Surface `13a69c45a3cddecf` ->
`593528091bd4f1a9`; 488 -> 523 entrypoints, previews UNCHANGED at 483.**

### What the round did, in one sentence

An operation that moves Elite-Auryn can no longer leave an account's DEB tier and scores
behind, because the two functions that write a per-account balance now adjust a stored total
and recompute the tier themselves — so a movement that skipped the update would have to skip
the balance write, which means it is not a movement.

### Entrypoints ADDED (35) — thirty-four twins plus one repair door

All 35 are `TS02-C4.ELITE|*`, taking the family from 17 doors to **52**. Nothing was removed.

V80 partitioned the **true-fungible** surface only. V81 finished the job:

```
eleven DPOF doors   C_MintOrtoFungible  C_BurnOrtoFungible  C_TransferOrtoFungible
                    C_TransmitOrtoFungible  C_BulkTransferOrtoFungible
                    C_AddQuantityOrtoFungible  C_WipeCleanOrtoFungible
                    C_WipePureOrtoFungible  C_WipeSlimOrtoFungible
                    CC_WipeHeavyOrtoFungible  Cp_WipeSliceOrtoFungible
seventeen VST doors C_Vest  C_Unvest  C_VestedCoil  C_VestedCurl  C_Bless
                    C_Freeze  C_Merge  C_Reverse  C_Constrict  and the eight
                    C_Repurpose* doors
six ATS doors       C_Awake  C_Sleep  C_Slumber  C_Brumate  C_Hibernate  C_KickStart
one repair door     C_UpdateEliteAccountSquared
```

The ortofungible half mattered most: it had **no orchestrated twin at all**, and
`V|ELITEAURYN` exists on chain. The seventeen VST doors were worse than unguarded — they
wrote a **wrong** tier mid-sequence, `C_Unvest` overstating it, which is an account earning
above its entitlement.

### PREVIEWS DID NOT MOVE, AND THAT IS DELIBERATE — READ THIS BEFORE PRICING A TWIN

483 previews against 523 entrypoints. An `ELITE|` twin calls the **same unmodified core** its
generic calls and adds a resettle leg that collects **no IGNIS** — on the common path one
decimal comparison and no write. So its price is identical to the generic's **by
construction**, and 52 `INFO_` readers duplicating an existing number would be 52 more things
that can disagree with a figure incapable of differing.

**A consumer pricing an `ELITE|` twin MUST read the GENERIC twin's preview.** `.preview` is
`undefined` here and must be checked first. `ELITE|C_ResettleScores` is the one door with no
generic counterpart, because it *is* the resettle leg rather than a twin of anything.

### The partition count does not move either

`withPartition` stays at **32** while the total grows by 35. A twin is one transaction calling
an unmodified core; nothing is cut into slices. `concurrency.test.ts` asserts both numbers
separately for exactly this reason.

### Four defects this round fixed on a live chain

- `ELITE|C_Mint` / `C_Burn` reached **no tier update at all** — their resettle compared the
  stored row against itself and could never fire. That is the live 474k mint path.
- `C_Wipe` / `C_WipeSlim` ran the resettle **before** the tier rewrite — the same tautology
  from the other side.
- `C_UpdateEliteAccountSquared` **did not exist**, so the two-account *repair* door was itself
  a way to leave scores stale.
- Two of four counterpart lists omitted **BLESSING**, so blessing 100 of 1000 read as a total
  of 900 and the DEB fell with it — on a permissionless op, with nothing having left the
  account.

## 2.27.0 — 2026-12-24

**PureV80 LANDED AND IT DELETES A SUBSYSTEM. Surface `7ade8ad0ec6c868b` -> `13a69c45a3cddecf`;
478 -> 488 entrypoints, 490 -> 483 previews.**

### What the round did, in one sentence

A score can no longer go **stale**. The Elite-DEB tier and the aggregate promile are now
propagated EAGERLY by the transaction that moves them, and both multipliers apply only to
score entities the holder has **allocated** — so the detect-and-repair machinery that existed
to find drifted scores has nothing left to find.

The measurement that forced it: on `OuroLpFarm` an inject's freshness proof cost
**2,115,859 of 2,140,625 gas — 99% of the call — and returned ZERO.** Every door was behind
it, including the one whose job was to page the work. After V80 the same inject is **29,222
gas over 50 stakers**, O(1) in membership.

### Entrypoints REMOVED (10)

```
AQP-FVT|C_UnstaleMyScores      AQP-FVT|CCp_UnstaleAll       AQP-FVT|Cp_FvtFixSlice
AQP-FVT|CC_InjectFinalize      AQP-FVT|CCp_InjectFixChunk   AQP-FVT|C_InjectCurrent
AQP-FVT|C_LatchStreamEligible  MTX-AQP|2|CC_Inject          DPTF|C_ClearDispoForeign
AQP-FVT|CC_Inject  (RENAMED, not deleted -- see below)
```

`C_LatchStreamEligible` is worth its own line: streaming required a **one-way** latch over
every member, an irreversible trade an owner had to make. With staleness impossible the gate
protects nothing, so `C_InjectStream` now works on **every** aggregator and the trade ceases
to exist.

`DPTF|C_ClearDispoForeign` is unrelated to staleness and is an owner ruling: the chain allowed
one account to settle another's dispo provided both signed, but two signatures make a foreign
clear **consented, not necessary**. The core now enforces `executor == executee`.

### Entrypoints RENAMED — the prefix is the contract

`AQP-FVT|CC_Inject` -> **`AQP-FVT|C_Inject`**. A doubled prefix means a table scan is reachable
somewhere in the execution tree. The scan is gone, so the name had to stop claiming it.
`CC_RecomputeMemberCounts` -> `C_RecomputeMemberCounts` for the same reason. **A consumer
pinning the old string gets `Unknown entrypoint`, which is the intended failure.**

### Entrypoints ADDED (17) — `TS02-C4`, the Elite-Auryn orchestrator

Elite-Auryn movement changes an account's Elite tier, which multiplies every score it has
allocated. Stage 1 cannot call Stage 2, so the propagation cannot be a hook inside DPTF or
DALOS — Talos is the only legal place for it. `TS02-C4` holds the Elite twins of every op that
can move an Elite-Auryn total: `ELITE|C_Transfer`, `C_BulkTransfer`, `C_MultiTransfer`,
`C_MultiBulkTransfer`, `C_Mint`, `C_Burn`, `C_Wipe`, `C_WipeSlim`, `C_Transmute`,
`C_ClearDispo`, `C_UpdateEliteAccount`, the five ATS doors (`C_Coil`, `C_Curl`,
`C_ColdRecovery`, `C_HotRecovery`, `C_DirectRecovery`), and the bare `C_ResettleScores`.

**THE PARTITION IS THE THING A CONSUMER MUST GET RIGHT.** The generic op and its Elite twin
call the *same unmodified core function* and are separated by an id guard that is an exact
complement:

| | |
|---|---|
| `TS01-C1` / `TS01-C2` generic | refuses when **any** id is an Elite-Auryn variant |
| `TS02-C4` orchestrated | refuses when **no** id is |

So routing is not optional and not by taste. Three different rules apply: **single-id** ops
route on the id; **list** ops (`MultiTransfer`, `MultiBulkTransfer`, `BulkTransfer`) route on
**ANY** element; and the **five ATS ops route on the PAIR, not the token** — the caller names
an ats-pair and the reward-bearing token is a property of it, so a token-level check reads
`false` on every coil and routes wrong.

### Previews: 17 exemptions, and they are a DECISION rather than a debt

None of `TS02-C4`'s doors carries an `INFO_` reader, and none will. Each is the exact twin of
an op that is already previewed, the resettle leg collects **no IGNIS**, and on the common
path it does no work either — the stored Elite-DEB is read before the move and compared after,
so a movement that does not cross a tier writes nothing. Owner ruling 2026-12-24: *"The info
previews are the same for the elite-auryn functions, so they dont need to be built."*

**`.preview` is undefined on all 17 — check it, then read the generic twin's.**

### Partition routes: 34 -> 32, the first time this count has ever FALLEN

`Cp_FvtFixSlice` (a fed slice over the stale-user list) and `CC_Inject` (a cursor whose pager
walked the same set) are both gone. Their authored analyses moved to `partitionRetired` — the
reasoning about which parameter is the slice, and why a cursor is not cuttable, is still the
model for the next Hydra. `MTX-AQP|2|CC_Inject` was removed from `architecturalSuperseded`
**outright** rather than retired: that list exists only to suppress a derived route for a
defpact that EXISTS, so an entry for a deleted one suppresses nothing.

`CC_SweepRevokeAnchor` is now the **only** cursor route in the registry.

### Tooltip canon: `same` moved for the first time, and downward

453 of the 470 previewed entrypoints take a different parameter list from their own preview
(was 457 of 477). The matching count fell 20 -> 17 — the first movement across four releases —
and it fell by **deletion**, not because any pair began to agree: `DPTF|C_ClearDispoForeign`,
`CCp_InjectFixChunk` and `CCp_UnstaleAll` were all matching pairs and all three are gone.
Nothing crossed from `diff` to `same`, which is what would actually contradict the canon's
claim that the divergence is structural.

## 2.26.0 — 2026-12-05

**A REGRESSION FIX, and it was mine. `externalCaps` was silently lost for TWO of the four
launchpad purchases in 2.25.0. Surface `7d4a48716acffa92` -> `660967925f5cb41c`.**

### What broke, and what it would have cost

`SNAKES|C_Acquire` and `KPAY|C_BuyStoicPay` shipped in 2.25.0 with **no `externalCaps` block**.
A consumer reading that registry would not know to call the capability reader, would attach no
`coin.TRANSFER` legs, and the purchase would be **unfundable** -- the exact failure the
Integration chapter devotes a section to. `SPARK` and `CUSTODIANS` were unaffected, which is
what made it look like data rather than a bug.

### Root cause: a generator that read DOCUMENTATION

`_registry.py`'s `caps_reads()` decided whether a `[string]`-returning reader was a capability
formula by looking, within **700 characters**, for `coin.TRANSFER` or a match of
`/cap(abilit(y|ies))?/`. Both halves were unsound against DEPLOYED source:

- `coin.TRANSFER` occurs **zero** times in any live module -- the strings are composed, never
  written -- so that branch only ever matched a repo `@doc`.
- the regex's group is OPTIONAL, so it matched the bare substring `cap`. `DEMIPAD-SPARK` passed
  because its NEXT FUNCTION is named `CAP_Acquire`; `DEMIPAD-SNAKES` has `UEV_AcquisitionNonce`
  in between, pushing `CAP_Acquire` past 700.

So detection rested on a neighbouring function's name and on comment prose. PureV65 began
stripping every comment at deploy-emit, the prose went, and two of four fell off a cliff nobody
knew was there. The contracts did not change.

### The fix

The test is now STRUCTURAL: a capability formula is a `URC_`/`URCi_` returning `[string]` whose
own BALANCED BODY either names `coin.TRANSFER` or delegates by modref to a function of the SAME
NAME on another module -- the shape of all four citizen wrappers onto the sovereign launchpad's
formula. A byte window is replaced by the form's real extent, so a neighbour cannot vote.
Verified: all four restored, with `computedBy` identical to pre-V65.

**If you shipped 2.25.0, upgrade.** 2.24.0 and earlier are unaffected.

## 2.25.0 — 2026-12-05

**PureV65 SHIPPED. Surface `daca8ade60a389ea` -> `7d4a48716acffa92`. Every count UNCHANGED:
466 entrypoints, 478 previews, 2,376 ghost slots, 298 distinct names, 436 direct.**

### A provenance release, and that is the whole point

V65 added no entrypoint and changed no signature. It converted **534 cross-module dot calls to
dynamic module references** (`_dotpin.py` now reports zero and fails on any), deleted **47 dead
pass-through facades** from `05_FVT.pact`, bumped **19 interfaces**, and began stripping `@doc`
at deploy-emit time alongside `;;`. The surface hash still moves, because it is derived from the
MODULE HASHES, and all 67 shipped modules have new ones.

So a consumer on 2.24.0 is not wrong about any signature -- it is wrong about *which build* it
validated against, which is exactly what `surfaceHash` exists to say. `_uiregistry.py` walks the
chain of custody to the browser's own copy, because `_pkgsync.py` compares two artefacts that
can be perfectly consistent with each other at a stale surface.

### Why it matters that nothing else moved

A dot call and a modref are the same call at the same arity -- the difference is WHEN Pact
resolves it. A dot call resolves at the CALLER's deploy and copies the callee's dependency
closure, hash included, into the caller; `::` resolves at runtime. That is why 534 conversions
changed no signature, and also why the old spelling took mainnet down on 2026-12-05: PureV64
shipped `04_RPS.pact` alone and the seven modules that dot-called it kept executing pinned
copies, aborting with `hash not blessed` on staking and all thirteen evictor steps.

### Still exempt

`TS02-C3.AQP-FVT|C_IssueScoreFromLatchedTemplate` still has no `INFO_` reader -- unchanged from
2.24.0, still the only entry in `KNOWN_UNPREVIEWABLE`, still a Pact-side debt.

## 2.24.0 — 2026-12-05

**PureV63: register an LP to the farm, and the agency's admin name and slots. Surface
`82e32361b330202c` -> `daca8ade60a389ea`. 463 -> 466 entrypoints, 476 -> 478 previews.**

### The three new entrypoints

- `TS02-C3.AQP-FVT|C_IssueScoreFromLatchedTemplate` — issues a score directly from a farm
  template's latched exemplar, which is what "register an LP to the farm" needed. The boost
  shape is DERIVED LIVE off the already-existing `FVT|FarmTemplate.exemplar-id` rather than
  stored: an earlier cut added a `FVT|T|FarmTemplateBoost` table for it and the owner removed
  it -- *"we dont need a new table for this, we just need a function to read the latched score
  and its properties"*. One new field on the FVT properties, no new table.
- `TS02-C3.AQP-DSA|C_SetAgencyAdminName` — the agency cover name.
- `TS02-C3.AQP-DSA|C_SetAgencySlots` — the agency's capture-slot count.

### The two new previews, and the one that is missing

`AQP-INFO.INFO_AQP-DSA|SetAgencyAdminName` and `INFO_AQP-DSA|SetAgencySlots` ship with their
entrypoints. `INFO_AQP-FVT|IssueScoreFromLatchedTemplate` DOES NOT EXIST YET and is carried in
`PREVIEW_EXEMPT` as an acknowledged debt, so consumers pricing that op have no preview to read
and must not assume one. It is named here rather than left to be discovered from a 404, because
a missing preview is indistinguishable from a wrong one at the call site.

### Not in this release

The PureV65 round -- zero comments and zero dot calls, 19 interface bumps -- changes NO client
entrypoint. It rewrites call syntax and module-internal readers, so the registry surface is
untouched by it and this version remains correct across that deploy. The surface hash will move
again only when `_registrylive.py --record` re-probes the chain afterwards.

## 2.23.0 — 2026-12-04

**PureV62: the windowed eviction reader, and the OURO emission unstuck. Surface
`1d729b01b31ee769` -> `8358bc2ddc390f38`. 465 entrypoints and 478 previews — BOTH UNCHANGED.**

### Why the counts did not move

V62 adds three READERS (`UC_EvictSlots`, `URHC_EvictCandidateCount`, `URHC_EvictPage`) and no
Talos client entrypoint, so the registry's surface hash changes while its shape does not. That
is the normal case for a read-side round and is worth stating, because a reviewer who only
checks the totals would conclude nothing shipped.

`AcquisitionRewardEvictionV3 -> V4`.

### The emission half

`DSP::UDC_EmissionLegs` built its five inject targets by calling `U|DALOS::UDC_Makeid` on the
vault NAMES — an id GENERATOR used as a RESOLVER. makeid returns
`<name>-<12 chars of the CURRENT block's prev-hash>`, so the legs pointed at vaults that do not
exist and every fire of `AA_OuroMinterStageTwoFullFlow` died on `"Reward link row must exist"`.
No OURO had ever been distributed. The five ids are now one `DH|FVT-*` constant block, which
also replaced the duplicate `IGNIS-DIST|*` and `VESTA-MINT|*` copies of the same strings.

## 2.22.0 — 2026-12-04

**PureV60: delegated agencies gain an administrative overlay. Surface `82e32361b330202c` ->
`1d729b01b31ee769`. 463 -> 465 entrypoints, 476 -> 478 previews, 465 paired.**

### What is new

Two entrypoints and the two previews that price them, both writing the same new
`DSA|T|AgencyAdmin` row and differing only in **who may call them**:

| entrypoint | caller | writes |
|---|---|---|
| `TS02-C3.AQP-DSA\|C_SetAgencyAdminName` | the **VAULT OWNER** | `admin-name` — the vault's display override for an agency |
| `TS02-C3.AQP-DSA\|C_SetAgencySlots` | the **AGENCY OPERATOR** | `slot-limit`, `topup-pct` — the admission cap |

They share ONE price (`GAS|SET-AGENCY-ADMIN`, deter `set-agency-admin`): the same `write` of five
small fields. Two deter keys would be two prices to keep in step for one operation.

`AQP-DSA` moved `DsaV8 -> DsaV9`, `TS02-C3` moved `TalosStageTwo_ClientThreeV16 -> V17`, and
`AQP-BOOT` moved `AcquisitionPoolBootV3 -> V4` (its Step 14 dropped from eight parameters to five
and now composes `CC_IssueAgency` instead of hand-rolling an agency).

### The divergence count moved the way it always does

`443 -> 445` previews taking a different parameter list from their entrypoint; **`same` stayed at
20 for the third round running.** Both new pairs diverge, which is Rule 2's whole point — the
arguments belong to the execution, the cost belongs to the preview. The README and
`TOOLTIP-CANON.md` figures are regenerated rather than re-asserted; the suite fails on drift.

### Consumers

OuronetUI pins this package by VERSION, not by path, so the two new entrypoints are invisible to
it until this is published and the dep raised. `check-chain-symbols.py` validates UI call sites
against the CHAIN, which now carries both — so the UI can wire them as soon as the dep moves.

## 2.21.0 — 2026-12-03

**PureV57: the `AddRewardLink` cost preview catches up with the entrypoint it prices. Surface
`f87e2e2cf0cace09` -> `82e32361b330202c`. 463 entrypoints (unchanged), 476 previews (unchanged),
463 paired (unchanged).**

### The preview that could not price the thing the round existed to add

2.20.0's own entry recorded that `TS02-C3.AQP-FVT|C_AddRewardLink` changed shape with V52 —
`reward-dptf-id` became `reward-dptf-id**s**` and a required `dominance-split` was added. What
it did not record, because nothing had found it yet, is that **the `INFO_` reader that prices
that entrypoint did not change with it**:

| key | was | now |
|---|---|---|
| `AQP-INFO.INFO_AQP-FVT\|AddRewardLink` | `patron, fvt-id, reward-dptf-id, segmentation, multiplet-family-id` | `patron, fvt-id, reward-dptf-id**s**, segmentation, multiplet-family-id, **dominance-split**` |

So from V52 until now **a DOMINANCE-SPLIT LANE COULD NOT BE PRICED AT ALL** — the preview had no
`dominance-split` to pass and no way to carry three tokens — and the single-token lane it *could*
describe, it described through a parameter name the entrypoint had not had for five rounds.

### Why five rounds went over the top of it

Nothing in the Pact tree compares an `INFO_` reader to the `C_` it prices, and the preview is
called by clients over the API rather than from inside the tree, so no Pact caller could
disagree with it either. The tree compiled, the repo's gate passed, and V52 through V56 all
deployed.

It surfaced **here**, in a consumer: OuronetUI's `preview-resolves.test.ts` asks whether every
execution spec can price itself and got `Preview AQP-INFO.INFO_AQP-FVT|AddRewardLink is missing:
reward-dptf-id` — a parameter the execution no longer has for the preview to be mapped onto.
That is the pairing in this package earning its keep: the drift was invisible on the producing
side and loud on the consuming one.

### Not breaking for this package's API, breaking for one preview call

No exported signature changes and no entrypoint moves. A consumer that builds
`AQP-INFO.INFO_AQP-FVT|AddRewardLink` must now supply `reward-dptf-ids` as a **list** and a
`dominance-split` **bool**, matching the execution key it mirrors — which is the shape such a
consumer was already passing to the execution.

**No price moves.** The cost is flat on chain (`UC_IgnisPrice "add-reward-link"`) and never read
the token or scaled with how many there were.

Generated with `_registry.py --probe`, which reads the **chain**: 463 paired, 463 with ghost
values, 0 repo-only, **0 deployed/repo divergences**. 628 tests pass.

## 2.20.0 — 2026-12-02

**PureV52 / V53 / V54: the dominance split, the Vesta forge doors, and the three DSA previews
that were missing. Surface `4ca864cf01aa7805` -> `f87e2e2cf0cace09`. 463 entrypoints (unchanged),
473 -> 476 previews, 460 -> 463 paired.**

### One entrypoint changed shape, and it is BREAKING for callers of that key

| key | was | now |
|---|---|---|
| `TS02-C3.AQP-FVT\|C_AddRewardLink` | `patron, executor, fvt-id, reward-dptf-id, segmentation, multiplet-family-id` | `patron, executor, fvt-id, reward-dptf-id**s**, segmentation, multiplet-family-id, **dominance-split**` |

Two changes in one signature, and the first is the dangerous one. `reward-dptf-id` became
`reward-dptf-id**s**` and its type went `string` -> `[string]`: a lane may now arm several reward
tokens at once. A caller passing the old scalar under the old name supplies an argument the
registry no longer has, and `buildCall` refuses it — which is the correct failure, loudly, rather
than a string silently landing where a list belongs.

`dominance-split` is new and required. It is the flag that makes a lane pay Raw below the
staker's Dominance Point and Condensed above it instead of one token throughout.

**Why this is a MINOR and not a MAJOR.** This package ships DATA plus `buildCall`, which
validates by name at runtime; it does not generate per-entrypoint TypeScript signatures, so no
consumer's build breaks on this. The per-round minor is the convention every release since 2.11.0
has followed. The breakage is real but it is a runtime refusal at one key, and `buildCall`'s error
names the parameter — contrast `@ouronet/ouronet-core` 5.0.0, which WAS a major because six
typed builders gained a required argument.

### The unpreviewable list is EMPTY for the first time since 2.14.0

`INFO_AQP-DSA|IssueAgency`, `|ReopenAgency` and `|CloseAgency` are on chain, so the three
PureV38 entrypoints that shipped ahead of their readers finally pair. Previews 473 -> 476 and
those three are the entire difference; no entrypoint was added.

**It emptied once before and the prediction was wrong, which is why this was checked rather than
assumed.** 2.16.0's comment said the Unity wrap pair would leave the list when V32 shipped their
readers. V32 shipped them and the pair still did not pair — the `LQD` -> `LIQUID` category rename
needed a `PREVIEW_ALIAS` entry in `_registry.py` and theirs was never written. For a whole round
the test reported the pair correctly and for the wrong reason, because it watches the SYMPTOM (an
entrypoint with no preview) and cannot tell "the chain has no reader" from "the generator cannot
see the reader the chain has". This time all 463 entrypoints were confirmed to resolve a preview
from the regenerated snapshot before the exemption was deleted.

`KNOWN_UNPREVIEWABLE` is now `[]` rather than a relaxed "some may lack one". An empty exact list
is the strongest form of the assertion, and the next entrypoint to arrive ahead of its reader has
to announce itself.

### Seven previews moved interface version, with identical shapes

`AcquisitionSchemasV9` -> `V10` on the `VCT|Vacate*` object types carried by the six
`INFO_AQP-POOL|Batch*` readers and `|FullVacate`. The parameter NAMES and the object FIELDS are
unchanged, so nothing a JavaScript caller passes is affected; it is the interface cascade the
deploy performed, recorded because a type string that changes without a shape change is exactly
the kind of diff a reader should be able to dismiss quickly rather than investigate.

### Figures corrected, and one that was NOT a figure

README: previews 473 -> 476, surface hash, and the ghost-slot totals 2,360 -> 2,361 slots across
293 -> 294 distinct names. TOOLTIP-CANON: 440 of 460 -> **443 of 463** diverging previews, `same`
still 20 — the three new pairs diverge like almost every other one, which is the canon's point.

**The README's "440 `patron` slots" is a DIFFERENT 440 and was nearly corrupted by this release.**
It counts entrypoints taking a `patron`, not diverging previews, and the two were equal by
coincidence. A find-and-replace of 440 -> 443 would have written a false number into the sentence
that justifies the ghost layer. Measured instead: it is **456**, and it had been stale for several
rounds on its own account. Both numbers are now right and they are no longer the same number, so
the coincidence cannot recur.

## 2.19.0 — 2026-11-26

**PureV45: the pending queue gets its two exits. Surface `7076b863137453cc` ->
`4ca864cf01aa7805`. 461 -> 463 entrypoints, 471 -> 473 previews, 458 -> 460 paired.**

| key | params | preview |
|---|---|---|
| `TS02-C3.AQP-FVT\|C_RejectScoreEntity` | `patron, executor, fvt-id, score-entity-id` | `INFO_AQP-FVT\|RejectScoreEntity` |
| `TS02-C3.AQP-FVT\|C_WithdrawScoreEntity` | `patron, executor, fvt-id, score-entity-id` | `INFO_AQP-FVT\|WithdrawScoreEntity` |

Identical parameter lists, and they are NOT interchangeable — see below.

### What V44 shipped, and what it forgot

2.18.0 brought the farm-template surface: a pool operator REGISTERS a score with somebody
else's farm, and the farm owner ADMITS it. What it did not bring was any other way out.
`XE_DropPending` had exactly one caller — inside admit — so a registration the owner did not
want sat in `FVT|T|PendingMember` forever, and the registrant could not take it back either.
Worse, they could not re-apply: `URC_FvtPendingExists` stays true and the register capability
refuses a duplicate, so a mistaken application locked that score out of that farm permanently.

### The two exits are gated on DIFFERENT accounts, so do not offer one for the other

- **`C_RejectScoreEntity`** — only the FVT owner. A stranger who could reject would be able to
  clear every competing application to a farm they do not own.
- **`C_WithdrawScoreEntity`** — only the **stored registrant**, and that is not the same as the
  score's current owner. A score can change hands between registering and withdrawing; the row
  records who OFFERED it. Keying on present ownership would let a new owner cancel an offer
  they never made, and would strand the row exactly when withdrawing matters most. **The farm
  owner cannot withdraw** — they have reject, and their signature must not impersonate one.

Neither re-runs the admission gates. Admit does, because it WRITES a member; these only clear a
row that grants nothing. Re-running them would be worse than useless: a registration that has
since stopped qualifying is the one an owner most wants cleared, and gating on it would strand
the row forever.

### A rejection is not a ban

The row is dropped and the registrant may apply again. There is no deny-list, deliberately — one
would need an unbounded table nobody can clear. What stops a resubmission loop is that each
attempt costs the REGISTRANT the IGNIS.

### The bug that made both exits traps until it was fixed

`WI_PendingMember` used `insert`. Pact cannot delete a row, so the clear BLANKS to a sentinel and
the key survives — meaning a score that had been rejected or withdrawn could **never be
re-registered**, dying on *"Value already found while in Insert mode"*. Both exits would have
been one-way doors of a different kind.

It was unreachable in V44 and so invisible: the only drop was inside admit, and an admitted score
can never be re-registered. The insert bug and the missing exit were one omission wearing two
faces. Fixed to `write`; found by the first assertion that ever rejected a registration and then
re-registered it.

## 2.18.0 — 2026-11-25

**PureV44 is on chain: farm templates and foreign-score admission. FIVE new entrypoints, five
new previews. Surface `51894e87795643f4` -> `7076b863137453cc`. 456 -> 461 entrypoints,
466 -> 471 previews, 453 -> 458 paired.**

> **2.17.0 was cut and never published.** It carried PureV43's five arity changes and was
> superseded hours later by this round. Its entry is kept below because that surface transition
> really happened on chain — a consumer upgrading from 2.16.0 gets both and should read both.
> **The arity changes in 2.17.0 are the breaking part of this upgrade, not the entrypoints here.**

### A farm can now be LATCHED to a score shape, and strangers can apply to join

A class-0 **farm** admits other people's LP scores, so a stranger's score *definition* is
adversarial input. Latching fixes the farm to the shape of its one enabled member; from then on
it admits — and re-enables — only scores of that shape.

| key | params | preview |
|---|---|---|
| `TS02-C3.AQP-FVT\|CC_LatchFarmTemplate` | `patron, executor, fvt-id` | `INFO_AQP-FVT\|LatchFarmTemplate` |
| `TS02-C3.AQP-FVT\|C_ClearFarmTemplate` | `patron, executor, fvt-id` | `INFO_AQP-FVT\|ClearFarmTemplate` |
| `TS02-C3.AQP-FVT\|C_RegisterScoreEntity` | `patron, executor, fvt-id, score-entity-type, score-entity-id` | `INFO_AQP-FVT\|RegisterScoreEntity` |
| `TS02-C3.AQP-FVT\|C_AdmitScoreEntity` | `patron, executor, fvt-id, score-entity-id` | `INFO_AQP-FVT\|AdmitScoreEntity` |
| `TS02-C3.AQP-FVT\|CC_RecomputeMemberCounts` | `patron, fvt-id` | `INFO_AQP-FVT\|RecomputeMemberCounts` |

**`CC_LatchFarmTemplate` takes no score id.** It latches to the farm's one enabled member and
derives the exemplar itself. There is nothing to pick, and a picker would imply a choice that
does not exist.

**`CC_RecomputeMemberCounts` takes no `executor`** — it is permissionless, and that is load
bearing rather than lax. The counters gate admission and **fail closed**, so a farm whose
counters drifted would otherwise be stuck until one specific account acted. It DERIVES both
numbers from the membership, so the worst a stranger achieves by calling it is correctness.

### Four states, and a client must be able to say which

Read `RPS.URC_FvtMemberCountsCoherent`, `RPS.URC_FvtIzLatched` and
`RPS.URC_FvtEnabledMemberCount`:

| state | condition | what it means |
|---|---|---|
| `needs-backfill` | not coherent | counters disagree with `member-link-count`. Offer Recompute. **Not an error.** |
| `open` | coherent, unlatched, 0 enabled | the next score admitted becomes the exemplar |
| `must-latch` | coherent, unlatched, >=1 enabled | **latch before a second score can be admitted** |
| `latched` | latched | template in force; Clear only while 0 are enabled |

### Do not re-implement the admission rule

The contract's gate is literally

```
(= (RPS.URC_FarmTemplateFields fvt-id)
   (RPS.URC_ScoreEntityTemplateFields score-entity-type score-entity-id))
```

Both readers are public. **Diff those two objects** to tell a user which field disagrees.
Deriving the comparison yourself from the template's individual fields is how a mirror drifts,
and this system has three prior incidents on exactly that shape.

### `fvt-class` alone does NOT tell you farm vs vault vs treasury

Worth stating here because a consumer will get it wrong. `AQP-DSA` enforces
*"DSA vault must be a class-0 FVT"*, so **every delegation vault reads as class 0** no matter
what it stakes. The disambiguation the contract itself uses is the second field:

```
class 0 AND dsa-family-id == "|"   ->  a plain FARM        (the template gate applies)
class 0 AND dsa-family-id != "|"   ->  a DELEGATION vault  (the template gate is skipped)
class 1 / class 2                  ->  vault / treasury
```

`RPS.UR_FVT|DsaFamilyId` is the reader. Labelling on class alone files every delegation vault
under "farm".

## 2.17.0 — 2026-11-25

**PureV43. Five parameter lists GREW, and no entrypoint was added or removed. Surface
`6700798391b730bf` -> `51894e87795643f4`. 456 entrypoints, 466 previews, both unchanged.**

A release with no new names is the one most likely to be skipped, so read the list. Every change
here is an **arity change on an existing key** — the failure mode this package was written for,
because Pact partially applies a short call and yields a closure rather than refusing it. A
consumer on 2.16.0 that hand-writes any of these five calls gets *"Evaluation did not reduce to
a value"*, not an error naming the missing argument.

### Per-nonce amounts: semi-fungible stakes and collateral

Four of the five add an `amounts` list beside an existing `nonces` list. A semi-fungible nonce
holds a BALANCE, so a nonce id alone never said how much of it was being staked — the old shape
could only mean "all of it".

| key | added | position |
|---|---|---|
| `TS02-C3.AQP-POOL\|CC_StakeSemiFungibleCollectable` | `nonce-amounts:[integer]` | last (7th) |
| `TS02-C3.AQP-DSA\|CC_IssueAgency` | `stake-amounts:[integer]` | last (7th) |
| `TS02-C3.AQP-DSA\|CC_OpenAgency` | `stake-amounts:[integer]` | last (9th) |
| `TS02-C3.AQP-DSA\|CC_ReopenAgency` | `stake-amounts:[integer]` | last (8th) |

The two lists are **positionally paired** — `stake-amounts[i]` is the amount taken from
`stake-nonces[i]` — so they must be the same length and the same order. For a non-fungible
collateral nonce pass `1`.

### `C_DefineDelegationVault` takes the multiplet family

`TS02-C3.AQP-DSA|C_DefineDelegationVault` gains `multiplet-family-id:string` (last, 6th). A
delegation vault's three score rungs are minted from a multiplet family, and the vault could not
previously say which one.

### Seven previews now name `AcquisitionSchemasV7`

`INFO_AQP-POOL|FullVacate` and the six `BatchVacate*` / `BatchDrain*` readers declare their lane
and leg object types one interface version later -- `AcquisitionSchemasV6.VCT|Vacate*` ->
`...V7...`. The FIELDS are unchanged, so an object a consumer already builds still satisfies it;
what changed is the type name the deployed `INFO_` declares. It matters only if you were matching
on the declared type string.

### Nothing to do if you use `buildCall`

`buildCall` takes arguments **by name** and renders them in the contract's declared order, so a
missing one is a named error at call time rather than a closure on chain. The upgrade is: install,
then supply the new argument where the compiler or the thrown error tells you to.

## 2.16.0 — 2026-11-24

**PureV38: self-service delegation agencies. Three new entrypoints, and the two UNITY wraps
finally pair. Surface `d428e5828e282bdc` -> `6700798391b730bf`. 453 -> 456 entrypoints,
464 -> 466 previews, 451 -> 453 paired.**

New entrypoints — an operator can now open an agency BY THEMSELVES:

- `TS02-C3.AQP-DSA|CC_IssueAgency` — the whole open, in ONE transaction: the operator's own
  acquisition pool, three score rungs from the vault's model, their employment, the admission
  and the collateral stake. `(patron, executor, fvt-id, agency-name, fee-per-mille, stake-nonces)`
- `TS02-C3.AQP-DSA|C_CloseAgency` — wind one down; the only thing that releases the operator's
  collateral floor. `(patron, executor, fvt-id, score-entity-id)`
- `TS02-C3.AQP-DSA|CC_ReopenAgency` — bring it back, REUSING the same pool and triplet so that
  nothing is minted. `(patron, executor, fvt-id, score-entity-id, fee-per-mille, display-name,
  stake-nonces)`

Why this needed a chain round rather than a client change: `CC_OpenAgency` is step 4 of four, and
steps 1 and 3 (`AQP-POOL|C_Issue`, `C_AddScore`) gate on CAP_AqpAssetOwner / CAP_PoolOwner, which
resolve FROM THE ASSET. An operator is by definition someone who does not own it, so two of the
four steps could only ever be run by the vault owner. PureV38 lets the operator pay with a
permanent LOCK instead of with ownership.

### THE IDS ARE DERIVED ON CHAIN, AND A CONSUMER MUST NOT TRY

`CC_IssueAgency` takes a NAME and derives the pool id and the three rung ids from it with
`UDC_Makeid`, which returns `<name>-<12 chars of prev-block-hash>`. An id computed by a client
and sent in the next block DOES NOT MATCH the one the chain mints — so do not pre-compute them
to show a user, and do not carry them between transactions. That is why this is one entrypoint
and not a four-step wizard.

### THE TWO UNITY WRAPS NOW PAIR — and read this if you worked around it

2.15.0 said of `LQD|C_WrapUnity` / `LQD|C_UnwrapUnity`: *"When it lands, this package publishes
again with both previews and the entrypoints pair like the rest."* V32 landed their `INFO_`
readers and they still did not pair, for a reason that had nothing to do with the chain: the
`LQD` -> `LIQUID` category rename needs a `PREVIEW_ALIAS` entry, the four Stoa wraps beside them
have one, and these two never got theirs.

```ts
registry.entrypoints["TS01-C2.LQD|C_WrapUnity"].preview
// 2.15.0: null
// 2.16.0: "INFO-ONE.INFO_LIQUID|WrapUnity"
```

A consumer that special-cased the pair can drop the special case. One that SKIPPED them — which
is what OuronetUI did when generating execution specs — now generates them like any other
entrypoint, so both wraps gain a cost preview in the app.

The failure is worth naming because it is the one an exemption table is most prone to: the waiver
and the real gap covered for each other. The exemption said *"remove once V32 is SENT"*, so the
pair was reported as unpreviewable FOR A STATED REASON and nobody re-checked after the round
meant to end it; the staleness check could not fire either, because it asks whether an exempted
entrypoint now pairs and these genuinely still did not.

### THREE ENTRYPOINTS CARRY NO COST PREVIEW

`CC_IssueAgency`, `C_CloseAgency` and `CC_ReopenAgency` have `preview: null`. They are BILLED
normally — every fused leg collects IGNIS exactly as it did before they were fused — so the
absence is of a PREVIEW, not of a price. What a consumer cannot do is show a figure before the
user signs, and it must handle that rather than render a confident zero:

```ts
const ep = registry.entrypoints["TS02-C3.AQP-DSA|CC_IssueAgency"];
ep.preview            // null — there is no INFO_ reader to call yet
```

It is a gap, not a decision. `CC_IssueAgency` fuses FIVE already-priced legs
(`C_IssueScoreFromModel`, `C_AddScore` x3, `CC_OpenAgency` — step 1, the pool, is an `XE_` and
collects no IGNIS, because the operator pays for the pool with the lock rather than with gas), so
the figure is a SUM of five existing cumulators rather than new pricing. There is no
cumulator-folding helper on the INFO path today, so `URCi_IssueAgency` has to be written in
AQP-DSA — an interface bump and its cascade, i.e. its own round.

## 2.15.0 — 2026-11-22

**PureV31: UNITY reaches chain. Six new entrypoints, four new previews, surface
`8f5097205d5383d8`. 447 -> 453 entrypoints, 460 -> 464 previews.**

New entrypoints:

- `TS01-C2.LQD|C_WrapUnity` — wrap native Unity into its Ouronet DPTF
- `TS01-C2.LQD|C_UnwrapUnity` — redeem the wrapper for native Unity
- `TS01-C2.VST|C_Bless`
- `TS01-C2.VST|C_CreateBlessedLink`
- `TS01-C2.VST|C_RepurposeBlessed`
- `TS02-C3.AQP-SCR|C_SetSingleShareWeight`

New previews: `INFO-ONE.INFO_VST|Bless`, `INFO_VST|CreateBlessedLink`,
`INFO_VST|RepurposedBlessed`, `AQP-INFO.INFO_AQP-SCR|SetSingleShareWeight`.

### READ THIS IF YOU CONSUME THE WRAP PAIR

**`LQD|C_WrapUnity` and `LQD|C_UnwrapUnity` have NO cost preview.** They are the first
entrypoints this registry has ever carried with none, and a consumer must handle that rather
than assume every entrypoint pairs:

```ts
const ep = registry.entrypoints["TS01-C2.LQD|C_WrapUnity"];
ep.preview            // null — there is no INFO_ reader to call
```

The other four members of the same family (`WrapStoa`, `UnwrapStoa`, `WrapUrStoa`,
`UnwrapUrStoa`) all pair normally, so a consumer that infers "wrap ops have previews" from the
Stoa pair will read `undefined` and render a confident zero. OuronetUI SKIPS both when
generating execution specs for exactly this reason — they are callable, they simply cannot be
quoted before signing.

**It is a gap, not a decision.** An `INFO_` reader for a wrap is `OI|UDC_DynamicIgnisCost` over
`LIQUID::URCi_<op>`, and `URCi_WrapUnity` / `URCi_UnwrapUnity` do not exist on chain yet. Adding
them is `StoaLiquidStakingV4 -> V5` plus its seven consumers plus an INFO-ONE redeploy, so it is
scheduled for the V32 round. When it lands, this package publishes again with both previews and
the entrypoints pair like the rest.

### Why the surface moved at all

V31 put the `UNITY` module on ALL TEN StoaChain chains — native Unity is a coin, so balances,
escrow and the volumetric fee exist everywhere, while its Vesta Vault is chain-0 only. The
entrypoints above are the Ouronet-side surface of that: the DPTF wrapper and its peg.

## 2.14.0 — 2026-11-08

**PureV25: two entrypoints RENAMED. Surface `de3900b125e998b8` -> `03e3c45547972cf9`.
447 entrypoints and 460 previews, unchanged in count -- `TS02-C1.DPSF|C_IssueShares` and
`C_RetireShares` are now `DPSF|CC_IssueShares` and `DPSF|CC_RetireShares`.**

**THIS IS THE RENAME CLASS THIS PACKAGE EXISTS FOR.** A missing module member is a RESOLUTION
error: `try` cannot catch it and a consumer renders it as a default, so a client still calling
`DPSF|C_IssueShares` does not report a broken call -- it reports nothing, which reads as "this
company has no shares to issue". Raising the pin is not optional tidying; it is the difference
between a loud failure and a silent one.

**WHY THEY WERE RENAMED, which a consumer should know because it changes what the call costs.**
Both doors now run `AQP-POOL::UEV_AQP|NoLiveStakeOfAsset`, which SCANS the DPSF tracker by asset
to refuse a share-count change while any pool still holds a live stake of the collection. A scan
in the execution tree is what the doubled `CC_` prefix means in this codebase, so the rename is
the warning label rather than a cosmetic choice. Expect the call to cost more than its price
sheet component suggests on a chain with many pools; the preview still quotes it.

**WHAT THE GATE PREVENTS, measured.** A score's base is an accumulated signed delta, while the
equity stake leg weighs a position at the LIVE share value and records nothing at stake time. So
a stake that added W(m) is reversed by an unstake computing W(m'). On the DHCompany fixture:
stake 5 tier-6 packages at m=1 (base 10,000), issue 1,000,000 shares, unstake in full -- the base
landed on **-10,000**, and the score's global total with it.

**THE CONSEQUENCE FOR A CLIENT IS A WORKFLOW, NOT A FIELD.** Changing a company's share count now
REQUIRES that nothing of that collection is staked anywhere. The refusal names the blocking
pools, so a UI can route the user: vacate or unstake those pools, then issue, then re-stake. An
"Issue Shares" button that does not surface that ordering will produce a refusal the user cannot
act on.

`DPSF|C_PauseCompany`, `C_SetCompanyBranding`, `C_UpgradeCompanyBranding` and
`C_RotateCompanyCreator` are untouched. No parameter list changed anywhere in this release.

## 2.13.0 — 2026-11-07

**PureV23 + V24: the Equity company surface, COMPLETE. 441 -> 447 entrypoints and
453 -> 460 previews, surface `01e174e0c7a403e7` -> `de3900b125e998b8`. Six entrypoints
added, none removed, none reshaped -- and every one of the 447 carries a price.**

**IT TOOK TWO ROUNDS, AND IT SHOULD HAVE TAKEN ONE.** PureV23 shipped the six entrypoints with no
`INFO_` cost readers, which this package's own `every entrypoint has one` test caught while this
release was being cut -- after the deploy rather than before. An entrypoint with no preview is an
operation a wallet cannot quote: the user is asked to sign something whose price cannot be shown.
PureV24 added the seven readers (the six below plus a shared `INFO_EQUITY|ShareMove`) and the
release waited for it rather than shipping a surface that advertised six unpriceable operations.

An `E|` collection is a tokenised company, and until this round its founder could not run it.
The collection is issued with `owner-account` = the DPDC smart account -- deliberately, because
that is what keeps its eight nonces sealed -- but DPDC management and the AQP pool governor both
DERIVE from the owner, so they named a contract. Measured before the fix: 27 DPDC operations and
12 AQP operations were reachable only by the project signature, and the pool could not even be
made functional, because `C_AddScore` is owner-gated and `C_EnablePoolStake` requires a score.

**The six new entrypoints are the company's own controls**, each gated on the CREATOR and each
acting as `<dpdc>` underneath:

| entrypoint | what it is |
|---|---|
| `TS02-C1.DPSF\|C_IssueShares` | create N million shares |
| `TS02-C1.DPSF\|C_RetireShares` | retire N million -- a permissioned burn |
| `TS02-C1.DPSF\|C_PauseCompany` | halt trading in the company's shares |
| `TS02-C1.DPSF\|C_SetCompanyBranding` | the company's public identity |
| `TS02-C1.DPSF\|C_UpgradeCompanyBranding` | extend the branding subscription |
| `TS02-C1.DPSF\|C_RotateCompanyCreator` | hand the company over |

**TWO OF THEM NEED MORE THAN A FORM.** `C_IssueShares` / `C_RetireShares` take `millions`, not a
share count, and that is load-bearing rather than a convenience: `URC_SharesPerMillion` divides
the share count by 1,000,000 with INTEGER division, so a supply that is not a whole number of
millions truncates and every tier value collapses with it. A client offering a free-text share
amount would be offering a way to break the collection.

Retirement additionally requires the caller to HOLD its holder-side leg -- not the whole amount.
Shares behind outstanding packages are escrowed in `<dpdc>`, so a retirement burns pro-rata from
both pools: per million, K from the escrow and (1,000,000 - K) from the retirer, where K is the
packaged percentage. A UI that checks the full amount against the user's balance will refuse
operations the chain would accept.

**`C_RotateCompanyCreator` NEEDS TWO SIGNATURES IN ONE TRANSACTION** -- the outgoing creator to
authorise and the incoming one to accept, because `creator-account` is not consent-checked at
issuance and an unchecked rotation would let anyone saddle any account with a company. No wallet
here can collect two signatures yet. The entrypoint is in the surface because it exists on chain;
it is not yet callable from a client.

**Deployed and confirmed.** The governor change is visible on mainnet now: pool
`DHCompany-mRAo7_KLqsJI` (asset `E|DH-SUVEHxb9UQ6_`) resolves to its creator rather than to the
DPDC smart account, which is the account string this package's consumers must sign as.

## 2.12.2 — 2026-11-06

**Snapshot refreshed against PureV21, and the generator stopped churning: surface
`f82f7b8e692c96ef` -> `01e174e0c7a403e7`.**

441 entrypoints and 453 previews, both unchanged. Two things moved, and only one of them is
about the chain.

**PureV21 redeployed ONE module.** `DALOS::UR_AccountCreationStoa` bound a whole-row read to
`object{DALOS|GasManagementSchema}`, and the row it reads was written at genesis — before the
field `account-creation-stoa` existed. Pact fails that BINDING before the body runs, so the
`contains` guard added in October was never reached and the reader had been dead on mainnet
since. One annotation removed. Verified live after the deploy: the reader answers `false` and
`IGNIS::DALOS|URCi_DeployStandardAccount` answers `0`, where both were type-check failures.

**The other change is this package's own artefact churning, and it is worth naming because it
nearly produced a meaningless publish.** The Pact repo's `_registry.py` appended
`ownership.requires` in the order its auth-surface scan yielded rows, and that order is not
stable across runs. A regeneration moved **110 of those lists with ZERO content difference** —
every one a pure reordering — which changed `surfaceHash` and therefore this file, and
`executionSpecs.generated.ts` in every consumer.

The order cannot be load-bearing: it already varied run to run, so anything depending on it was
already broken. It is now sorted on canonical JSON text, verified by regenerating twice from the
chain and diffing byte for byte. `unmapped`, one line below it in the generator, had been
`sorted()` since it was written — same artefact, same requirement, that list was simply missed.

**So: 0 deployed/repo divergences, and no entrypoint changed shape.** The figure that answers
"did the callable surface change" is that one, not the hash.

## 2.12.1 — 2026-11-04

**Snapshot refreshed against the post-V20 chain: surface `85ca12a96dfebd48` -> `f82f7b8e692c96ef`.**

441 entrypoints and 453 previews, both unchanged — the surface did not move, the MODULE HASHES
did. Round PureV20 redeployed twenty modules for `StoicSyntax-Prefixes.md` §7.22 (no full Ouronet
account in a client-facing string) and §7.23 (a core `C_` does not compose the result string;
Talos does), bumping `CodexV3`→`V4`, `PythiaV6`→`V7` and
`AcquisitionFarmsVaultsTreasuriesV5`→`V6`.

**No entrypoint changed shape, and that is the point of the refactor.** §7.23 moved the result
sentence out of ten CORE `C_` functions and into their Talos wrappers; the wrappers' own
signatures — which is all this registry indexes — are byte-identical. What moved is
`provenance.moduleHash` on every entrypoint of a redeployed module, which is exactly what a
consumer uses to tell a stale snapshot from a current one.


**`formatDecimal`'s type signature is now `string | number`, not `unknown` — made explicit
rather than inferred from runtime checks a caller had no way to see.**

No behavioural change for a value that was already a valid input: a decimal `string` still
renders verbatim (only a missing decimal point is added — Pact's lexer requires one, and
trailing zeros are deliberately NOT trimmed, so a chain-sourced figure like
`"16.800576521961000000000000"` still travels as the exact digits the chain sent); a `number`
still goes through `toFixed(12)` with trailing-zero trimming, unchanged. The one call site
inside this package that previously handed `formatDecimal` an `unknown` (`formatForType`'s
`"decimal"` case) now casts explicitly — the cast is safe because `formatDecimal`'s own
runtime check, not the TS type, is what actually refuses a bad value.

**Why a patch and not a no-op:** this closes the far side of the Sublimate-overspend defect.
The near side was `OuronetUI`'s `RegistryOpCFMModal.tsx`, which converted a MAX-filled,
full-precision on-chain balance string into a JS `number` before ever reaching this package —
at which point no formatter here could recover the lost digits. `formatDecimal`'s string
branch already took the lossless path (since 2.11.0); this release makes that contract
explicit at the type level and adds a regression test (`build.test.ts`) pinning
`formatDecimal("9.849999999999977033567654")` byte-for-byte, so a future caller cannot
reintroduce the `Number`/`toFixed` round trip without a test failing here too.

## 2.12.0 — 2026-10-31

**The V18 surface, regenerated from the chain — and the first release in which 2.11.0's
figures were wrong.**

`surfaceHash` **`2e2bfa3eb1273dc7` → `93ee42f6a409655d`**, 442 → **441** entrypoints,
447 → **453** previews. Confirmed against mainnet the same hour: 12 module hashes, 12
current, 0 drifted.

### 2.11.0 was never published, and that is why this is 2.12.0

Its notes state *"the generated registry is untouched; `surfaceHash` unchanged"* — a true
sentence when written and a false one as soon as the artefact was regenerated. Rather than
amend a released claim, it is superseded: npm goes 2.10.0 → 2.12.0 and 2.11.0's
`pactDecimal` / `pactInteger` work ships inside this release. Nothing is lost; a version
number is cheaper than a changelog that lies about its own contents.

### What moved on chain

| | |
|---|---|
| **+3** | `AQP-EVCT|CC_FullEvictRewards`, `CC_EvictSingleReward`, `CCp_EvictMultiRewards` — reward eviction, V17 |
| **−4** | `AQP-POOL|CCp_BatchDrain{TrueFungible,OrtoFungible,Collectable}` and `C_FinalizeVacate` — V18 moved them to the ADMIN band |
| **~1** | `INFO_AQP-FVT|Collect` gained `collector`, so Master Collect's preview is six arguments, not five |

The drain trio did not disappear; it became `AQP-POOL|AAp_BatchDrain*`. This registry
indexes the CLIENT bands only — measured on this build: 411 `C_`, 39 `CC_`, 11 `CCp_`,
4 `Cp_`, and not one `A`. **An admin entrypoint leaving this surface is not a regression,
and a consumer that still calls the old name gets `no such member` from the chain.**
Ownership did not weaken either: the admin wrappers keep `CAP_VctVacatePoolOwner`, which
requires the transaction SENDER to own the pool, under `P|ADMINISTRATIVE-SUMMONER`.

### `CCp_EvictMultiRewards` ships a partition block, and it declares NO group boundary

Its sibling `CCp_BatchVacate*` has one on `beneficiary-ids`, so the absence here is the
interesting half:

```ts
planCall("TS02-C3.AQP-EVCT|CCp_EvictMultiRewards").groupBy   // null
planCall("TS02-C3.AQP-POOL|CCp_BatchVacateTrueFungible").groupBy  // "beneficiary-ids"
```

A vacate settles per beneficiary on the **resulting** `UR_AQP|UserUnn`, so cutting one
beneficiary's legs across two transactions settles early. An eviction touches no scores,
freezes nothing, and runs each leg through the same `XI_CollectDrip` / `XI_CollectPay`
phases a self-collect runs against that one lane — so one beneficiary's legs may land in
different transactions. `axis` is `beneficiaries`, in lockstep with `score-entity-types`,
`score-entity-ids` and `reward-dptf-ids`.

**It is safe to cut anywhere and unsafe to cut stale.** The claimable refusal is a fold over
the WHOLE slice against `RPS.URC_LiveClaimable`, so one leg collected between the read and
the send aborts the entire slice — deliberately, per the module: *"a stale slice refuses
rather than skips"*. Smaller slices lose less to that race; a caller who cannot tolerate it
should drive `CC_EvictSingleReward` one leg at a time, where a bounce costs one transaction.

### A preflight table was found pointing at nothing

`CCp_EvictMultiRewards` was shipping `preflightUnresolved`, which the generator's own gate
refuses — correctly: a parallel recipe whose slices a caller cannot build is an entrypoint
nobody can act on. It now names `AQP-EVCT.URHC_BuildEvictPlans` and
`URHC_BuildEvictSlicePlan`.

Fixing it surfaced three ORPHANS beside it: `LEG_PREFLIGHT` rows still keyed on
`AQP-POOL|CCp_BatchDrain*`. **The probe's `preflight: clean` line could not see them** — it
verifies that every reader a row CITES exists in deployed code, and those readers
(`AQP-VCT.URH_Vacate*PoolLegs`) all still exist. Checking the value and never the key is how
an orphan survives a green run. `_registry.py --check` now reports a row whose key no
entrypoint carries, and it was negative-tested rather than assumed.

The authored partition blocks for those three moved to a `partitionRetired` section —
their reading of the exec is still true of the admin wrappers and took real work, but a
block under `partition` is PERMISSION TO CUT A CALL bound to a name, and the next function
to take that name would inherit it.

### Figures re-read, not carried forward

`README.md` and `TOOLTIP-CANON.md` both quoted the old build; every number in them is
asserted against the bundled snapshot, so all nine stale ones failed the suite rather than
misleading a reader — which is the mechanism working. `direct` 410 → 411,
`indirect-parallel` 14 → 12, ghost slots 2,269 → 2,263 across 287 distinct names, and
previews-that-diverge-from-their-entrypoint 426 → 425 of 441.

### Known: the account ghost is the SMART variant

All 49 account-shaped entries in the ghost dictionary carry one value, and its glyph body is
byte-identical to `GOV|DHV1|SC_NAME` with the first character swapped — the contract defines
the pair as `(defun GOV|DHV2|SC_NAME () (+ "Σ" (drop 1 (GOV|DHV1|SC_NAME))))`. `Ѻ.` is
STANDARD and `Σ.` is SMART, enforced by `DALOS|C>DEPLOY-STANDARD-OURONET-ACCOUNT`. So the
ghost shipped here is a smart account where a standard one is wanted, and OuronetUI corrects
the variant locally against its own constants rather than wait on a republish. Unchanged in
this release because the correction belongs in the Pact repo's
`OURONET-REGISTRY.ghosts.json` and would move `surfaceHash` again.

## 2.11.0 — 2026-10-29

**A decimal field inside an object can now be rendered: `pactDecimal` / `pactInteger`.**

`surfaceHash` unchanged (`2e2bfa3eb1273dc7`), 442 entrypoints, 447 previews. The
generated registry is untouched; this is `formatObject` again, and it is the half of
2.10.0's problem that `read-msg` cannot reach.

### What 2.10.0 left open

That release resolved the object-with-a-decimal argument by putting the object in the
transaction's `data` and rendering `(read-msg 'name)` — correct, and better than
correcting a round trip, for a chain-constructed value an EXECUTION hands straight
back.

**A cost preview has no `data`.** It is issued as a bare code string against `/local`,
so there is nowhere for the object to travel. `INFO_AQP-POOL|FullVacate` is the case
that forced this:

```pact
(defschema VCT|VacateTfLeg
    owner-id:string
    beneficiary-id:string
    balance:decimal
)
```

Measured on a two-leg lane:

```
(ouronet-ns.AQP-INFO.INFO_AQP-POOL|FullVacate "A" "P"
  [{ "asset-id": "OURO", "legs": [{ … "balance": 100 } { … "balance": 2.5 }] }] …)
```

The second is right and the first is refused by Pact's decimal lexer — **and the
difference is the DATA, not the code path.** A pool whose balances happen to be
fractional previews fine; one holding a round 100 does not. Intermittent by data is
the worst available failure, and it is exactly the kind a casual test passes: the
first draft of OuronetUI's own test used `2.5` and `1.0`, and `1.0` is `1` in
JavaScript, so it asserted nothing.

Seven vacate/drain entrypoints and four wipe entrypoints are affected. OuronetUI
currently ships the whole-pool vacate button **with no cost preview at all** rather
than one that usually fails — see its 2.83.0 notes.

### The type travels with the value

```ts
import { pactDecimal } from "@ouronet/talos-registry";

buildPreviewCall("TS02-C3.AQP-POOL|CC_FullVacate", {
  patron, "pool-id": poolId,
  "tf-lanes": [{ "asset-id": assetId, legs: legs.map(l => ({
    "owner-id": l.ownerId, "beneficiary-id": l.beneficiary,
    balance: pactDecimal(l.balanceRaw),          // "16.800576521961000000000000"
  })) }],
  "of-lanes": [], "coll-lanes": [], "coll-son": false,
});
```

`pactDecimal` accepts a number or a **string**, and the string is the lossless form:
Pact decimals carry up to 24 places while a JS `number` holds about 15 significant
digits, so a value read from the chain and handed back should travel as the digits the
chain sent.

`pactInteger` is its sibling and matters less often — a whole JS number already renders
as an integer — but it turns the MIRROR defect into an error. Untagged, a fractional
value in an integer field renders as `2.5` and is refused by the chain after signing;
tagged, it is refused here, with the value named.

### Why an opt-in and not a table in this package

The field types ARE derivable — from the Pact sources' `defschema` forms, which is how
the Pact repo's `_ghostshape.py` now checks the ghost layer. But this package bundles a
snapshot of the **deployed** surface and its whole discipline is that deployed code
wins. A repo-sourced schema table inside it would be a second authority:
authoritative-looking, and unverified against the chain.

So 2.10.0's closing sentence still stands — *"inventing them here would be guessing
about a contract"* — and the type is declared at the call site by the code that knows
which schema it is building for. Same reasoning as `read-msg`'s: the caller chooses,
because only the caller knows.

### Additive

An untagged value renders exactly as before, and the first test in the new file
CHARACTERISES that rather than asserting it away — a whole number still becomes an
integer. `C_UpdateSpecialFeeTargets`, the one live object-passing consumer
(`{target:string, value:integer}`, no decimal), needs no edit.

### Tests

`tests/object-field-types.test.ts`, 12 cases: the defect characterised in both its
whole and fractional forms, `pactDecimal` on numbers, fractions, an exact 24-place
chain string and an integral string, nesting inside a list of objects, a refusal for a
non-numeric value, `pactInteger`'s mirror refusal, and the full `INFO_AQP-POOL|
FullVacate` call rendered both ways. 606 tests green across the package.

Three mutants. Ignoring the tag kills 9 cases; tagging `pactDecimal` as `integer`
kills 6. The third — moving the tag check down to sit immediately above the object
branch — **survived, and survives correctly**: a `PactTyped` cannot collide with the
string, boolean, number or array branches, so its position among those is immaterial.
What IS load-bearing is that it precede the OBJECT branch, or it would render as a
nested literal `{ "__pactType": "decimal", … }`, which parses and means something
else. The comment on `formatLoose` says that rather than claiming the first position
matters, because a surviving mutant is a claim about the mutant and that claim has to
be checked too.

## 2.10.0 — 2026-10-28

**An object argument may be passed as `(read-msg 'name)`.**

`surfaceHash` unchanged (`2e2bfa3eb1273dc7`), 442 entrypoints, 447 previews. The
generated registry is untouched; this is `formatObject`, and it could not render one
of the argument types the registry already declares.

### What could not be expressed

`SwapInterface`'s two WITH-slippage variants take
`slippage-bounds: object{SwapperUsageV4.Slippage}`:

```pact
(defschema Slippage
    expected-output-amount:decimal
    output-precision:integer
    slippage-percent:decimal
)
```

Two decimals and an integer. Object FIELDS are rendered by `formatLoose`, whose own
doc comment says *"best-effort for values inside an untyped object, where no declared
type is available"* — and it cannot know those types, because the registry carries a
PARAMETER's type but not the named schema's FIELD types. Measured, all three ways of
passing it were wrong:

| passed | rendered | verdict |
|---|---|---|
| `{"expected-output-amount": 5, …}` | `{ "expected-output-amount": 5, … }` | integer literal where `decimal` is declared |
| `{"expected-output-amount": 5.0, …}` | `{ "expected-output-amount": 5, … }` | JavaScript has no `5.0`; the zero is gone before the formatter sees it |
| `{"expected-output-amount": {decimal: "5.0"}, …}` | `{ "expected-output-amount": { "decimal": "5.0" }, … }` | that is the capability-argument encoding, not Pact object syntax |

### And the deeper reason is PROVENANCE, not formatting

A `Slippage` is **constructed by the chain** (`SWPU.UDC_SpawnSlippageBounds`), read
into the client, and handed straight back. Re-serialising a chain-produced value
through a JS literal formatter is a round trip through a lossy encoding for no
benefit; putting it in the transaction's `data` returns the chain its own JSON. That
is why the deployed templates render `(read-msg 'slippage-bounds)`.

### Additive, so nothing existing changes

A **string** (or `{ readMsg: "name" }`) means *"this argument lives in the
transaction data under that name"*. An **object** still renders inline, exactly as
before.

That matters because there IS one live consumer: `C_UpdateSpecialFeeTargets` passes
`[object{SwapperV5.FeeSplit}]`, whose schema is `{target:string, value:integer}` —
no decimal, so inline rendering is correct for it and it needs no edit. Measured
across all four of OuronetUI's spec files, it is the **only** object argument any
Ouronet client passes.

The caller chooses, because only the caller knows whether its value came from the
chain. The alternative — refusing every object with a decimal field — needs schema
field types this registry does not carry, and inventing them here would be guessing
about a contract.

This mirrors the existing guard convention exactly: a `guard` takes the NAME of a
data key and renders `(read-keyset "<name>")`, with `{ readKeyset }` as the explicit
form. `{ readMsg }` is its object-typed sibling.

### Tests

`tests/msg-ref.test.ts`. Three mutants — strings no longer becoming `read-msg`, the
symbol form becoming a quoted string, and every object becoming a `read-msg` and so
breaking the one existing consumer — all die. Two of them initially "survived"
because the mutation script had a quoting error and never applied; a surviving mutant
is a claim about the mutant, and that claim has to be checked too.

## 2.9.0 — 2026-10-28

**`STOA_SIGNATURES` carries the contract's whole `C_` surface: 9 entries -> 18.**

`surfaceHash` unchanged (`2e2bfa3eb1273dc7`), 442 entrypoints, 447 previews. The
generated registry is untouched; this is the HAND-WRITTEN native table, and it was
short.

### What it held, and why nine was the wrong nine

The nine entries were the ones a consumer had asked for. That is not a surface, and
the difference was live in three places at once:

- **`coin.C_CreateAccount` and `coin.C_UR|CreateAccount` were absent** — the first
  leg of every "create the destination, then act" composite in OuronetUI. A consumer
  needing one had no choice but a hand-written Pact string, which is the thing this
  package exists to end.
- **`coin.C_UR|TransferAnew` / `C_UR|TransmitAnew` were absent** — what the UrStoa
  transfer needs. And `PAPYRUS_ENGINE_SPEC.md` §2.5.4 cited `coin.C_UR|TransferAnew`
  **from this table** as evidence the surface was already covered. The entry it
  actually matched was `C_TransferAnew`, the non-UR one. **A near-name is how a gap
  reads as a presence.**
- **Nothing could report the shortfall**, because nothing compares this table to the
  contract — the Pact sources are in another repository. They still are. So every
  entry now carries its source LINE, which is the audit trail: re-derive with
  `grep -n "(defun C_" coin-live.pact`, which is how the list was built.

### Added

`C_CreateAccount` · `C_RotateAccount` · `C_TransferAcross` · `C_UR|CreateAccount` ·
`C_UR|RotateAccount` · `C_UR|TransferAnew` · `C_UR|TransmitAnew` · `C_URV|Inject` ·
`C_URV|CoinbaseInject`

### Asserted

Completeness against the contract cannot be checked from here, so what is checked is
what can be: all 18 build from ghost values through `buildNativeCall`, none renders a
namespace, each of the 9 guard parameters renders as `(read-keyset "...")` and never
as a literal, and **no family is half-present** — every create, rotate, transfer and
`Anew` has its `UR` twin. A missing twin is the shape the gap took last time.

The count assertion failed on its author first: the table was written with a hand
count of 17 against a real 18. 585 -> 589 tests.

## 2.8.0 — 2026-10-28

**`buildNativeCall` — the registry can now describe a call it does not contain.**

`surfaceHash` unchanged (`2e2bfa3eb1273dc7`), 442 entrypoints, 447 previews. Nothing
was regenerated: this release is three functions over data that has been published
here, typed, since the tooltip canon landed.

### The gap

`buildCall` names `ouronet-ns.<key>` and reads the generated registry, so it can only
describe Ouronet's surface. Three operations in OuronetUI are not on it at all —
UrStoa stake, unstake and collect execute `coin.C_URV|Stake` / `|Unstake` /
`|Collect`, **StoaChain's own root-namespace contract**, with no `ouronet-ns`
entrypoint anywhere. They were the last carriers of that app's modal migration whose
blocker was not a feature of the form but the plain fact that *nothing could describe
the call*, so each one kept a hand-written Pact template in `@ouronet/ouronet-core`.

The gap was also MIS-SIZED, as "a generator plus a table", after a search of a
different artefact — the consumer's own `pactSignatures.generated.ts`, which is
generated from the Ouronet sources and so is correctly Ouronet-only.
`STOA_SIGNATURES` and `KADENA_SIGNATURES` have been right here the whole time, with
names AND types, and `formatForType` already renders every type they use, guards
included.

### What landed

- **`buildNativeCall(key, args)`** — by name, rendered in the contract's declared
  order, **no namespace prefixed** (the native contract is root; `ouronet-ns.coin.…`
  would name a module that does not exist and fail as a resolution error on chain).
  Emits byte-for-byte what the hand-written templates emit, which is asserted against
  them.
- **`nativeSignature(key)`** — the declared parameters, or `undefined`. Resolves
  through `chainOf`, which REFUSES a key declared for both chains rather than picking:
  both chains call their contract `coin`, and building against the wrong one is the
  kind of wrong that looks right.
- **`composeCalls(calls)`** — a transaction body is a sequence of forms, so a
  composite is a join. Written down because each consumer re-derived it and one has to
  be read twice to see whether the create comes before the collect.
- **`buildCall` now names the mistake.** A native key used to reach `getEntrypoint`
  and be reported as *"the name is stale or the module is not deployed"*, sending the
  reader to look for a deploy that was never going to exist. It now says the key is a
  chain-native call and points at `buildNativeCall`, keeping the `Unknown entrypoint`
  prefix so a caller matching on it still matches.

### A surviving mutant wrote one of the tests

Replacing `params.map` with `Object.keys(args).map` — rendering in whatever order the
caller typed — **passed every assertion in the new file**, because each supplied its
arguments in declared order. Transposition is precisely the defect this package exists
to prevent (`C_ChangeOwnership` moved its pool id to last while keeping its arity), and
it was undetectable until one object was written out of order on purpose. 584 tests.

## 2.7.0 — 2026-10-27

**`partition.groupBy` — a cut POSITION can be unsound even when the split is.
And the six AQP drain/vacate slices are classified, by reading the exec.**

`surfaceHash` `ab8e2031f3fc0be5` -> `2e2bfa3eb1273dc7`. 442 entrypoints and 447
previews unchanged. **36 routes: 26 `list`, 8 `architectural`, 2 `cursor`.**

### Resolved — the six AQP batch drain/vacate slices

Held back in 2.5.0 pending an owner ruling. No ruling was needed; the exec
answers it, and **the two families are not the same case.**

**DRAIN x3 — safe to cut anywhere.** Their `INFO_` text misleads: it says settle
fires *"only for beneficiaries fully drained THIS ROUND"*, which reads as a
per-call condition. The implementation is

```pact
(if (= (ref-AQP::UR_AQP|UserUnn pool-id beneficiary-id) 0) ...settle... (UC_EmptyOc))
```

— a test on the **resulting state** after this call's legs decrement `unn`, not
on whether this call carried all of them. A beneficiary with 10 legs cut 5/5
goes 10->5 (no settle) then 5->0 (settle): **exactly once, order-independent**,
whichever batch lands last. So cutting mid-beneficiary is fine.

**VACATE x3 — cuttable only on a beneficiary boundary.**
`XI_1|Vacate*UnwindFromLegs` calls the per-beneficiary unwind once per unique
beneficiary **in that slice, ungated**, fed
`UC_VacateSumAmountForBeneficiaryFromLegs` — that slice's partial sum. Two of
the unwind's six legs are genuinely delta-based
(`XE_*BeneficiaryRollup ... amount false`, `XE_Apply*StakeDelta ... amount false`)
so partial sums add up. The other four are the settle triple — and **the drain
path gates that same triple behind `UserUnn == 0` precisely so it fires once.**
Vacate does not. That asymmetry is the evidence: the vacate design assumes a
beneficiary never spans two slices.

### Added — `groupBy`

A parameter whose value must not be split across batches; every element sharing
it stays in one transaction. It constrains **where** a cut may fall, not whether
one may happen — a distinction neither `axis` nor `lockstep` could express, and
without it `axis: owner-ids` would happily cut between two legs of the same
beneficiary, which is the one position the vacate is unsound.

`splitCallByCapacity` honours it in both dimensions. **Contiguity is not
assumed** — the same value may appear at non-adjacent indices and a preflight is
under no obligation to sort — so groups are collected by value and emitted as
index *sets*, which is why each call is built from an explicit index list rather
than a range. Order within a group is preserved and groups are emitted in order
of first appearance.

Checked to be the axis itself or one of its lockstep companions: a key not
positional against the axis cannot define a boundary in it. Three new generator
rules, each negative-tested.

### Removed — a branch that could not change a result

A special case emitted an over-capacity group alone. Mutation testing showed
deleting it changed no outcome: the ordinary rule already produces exactly that,
because a group heavier than `capacity` overflows whatever is accumulating,
flushes it, then overflows again and is emitted on its own. A branch that cannot
change a result is not a guard — it is something a later reader has to verify
and will believe instead.

### Verified

Seven mutations of the group packer all fail the suite, including two that only
started failing after the tests were corrected: **every earlier group test used
the FLAT vacate variant**, so the nested path's boundary check was never
exercised; and **every overflow fixture coincided with an oversized group**,
handled by a different branch, so the ordinary flush never ran. Three 2-leg
groups against a capacity of 3 was the case that needed writing.

## 2.6.0 — 2026-10-27

**`partition.kind` — a split is LIST-based, CURSOR-based or ARCHITECTURAL, and
the three are not interchangeable.**

`surfaceHash` `65c983178cb70985` → `ab8e2031f3fc0be5`. 442 entrypoints and 447
previews unchanged. **30 entries now carry a route: 20 `list`, 8
`architectural`, 2 `cursor`.**

### Added — the kind discriminator

2.5.0 described one kind of split: cut a list argument. That is incomplete, and
the gap is structural rather than cosmetic.

| kind | the list is | piece count | expressed as |
|---|---|---|---|
| `list` | an **argument** | **measured**, unbounded | N independent transactions |
| `cursor` | in chain **state** | unbounded, not knowable | a pager advancing stored progress, **strictly sequential** |
| `architectural` | *there is no list* | **fixed**, intrinsic | a defpact's ordered phases |

**WHY A DEFPACT CANNOT CARRY A LIST SPLIT** (owner ruling 2026-10-27, and the
distinction this taxonomy was missing): *"defpacts is not ideal for list based
split because the list can be longer than the number of steps defined in the
defpacts."* A defpact's step count is **fixed by its definition**; a list has no
fixed length. So a defpact expresses a decomposition whose piece-count is
**intrinsic** to the operation — ordered phases, each depending on what the last
left behind, which is what continuation state is for — and it cannot express one
whose piece-count comes from measuring a list. A 2-step twin caps the work at
two steps forever.

### Added — 8 architectural routes, DERIVED not authored

Every defpact already names its single-transaction twin in `preferInstead`.
Inverting that pointer **is** the architectural route, so the eight are
generated rather than hand-written and cannot drift from the eight pairs the
existing check already validates in the other direction.

They are **triggered by measurement only**: the single transaction is the route
whenever it fits, which is why these carried `supported: false`. At a 2,000,000
gas limit the SWP family measures 415,419 — 21% of budget — so the route never
fires. It would fire at the old 150,000. Owner, confirming the rule is uniform
rather than special-cased: *"if the block limit would have been 150k limit this
would be the case of the swp defpacts."*

That also retires `supported: false` as a hand-kept verdict. The twin is not
*unsupported*; it is **the architectural route, gated on gas** — a fact about
the operation rather than a policy that goes stale when the block limit moves.
Which it already did once.

### Added — 2 cursor routes, and the two defpacts they supersede

`AQP-FVT|CC_Inject` and `CC_SweepRevokeAnchor` take **no list parameter** —
`(patron, executor, fvt-id, reward-dptf-id, amount)` and
`(patron, executor, anchor-id)`. Their work is list-*shaped*, but the set lives
in chain state (`URH_FvtStalePresentUsers`, `UR_FVT|SweepProgress`). So a client
has nothing to cut, and `kind: list` would invite it to slice an argument that
does not exist.

Their scalable route is the matching pager — `CCp_InjectFixChunk`,
`CCp_SweepRecomputeChunk` — whose own note already reads *"repeat until the
report says done"*: **unbounded** calls, strictly sequential because two race
the cursor.

**So `MTX-AQP|2|CC_Inject` and `MTX-AQP|2|CC_SweepRevokeAnchor` are recorded as
`architecturalSuperseded`, not offered as routes.** They are `steps: 2` against
an unbounded workload — list-shaped work solved with a fixed-step tool. Owner,
on why they exist: *"i dont even know why we made them in the first place."*
They are the first attempt, kept deployed because a deployed module cannot be
removed.

**Measured, and this is the live case:** an inject on a 5-score pool cost
~257,000 gas and scales with the score and present-user sets. It is the first
route in this registry expected to be needed in practice rather than in
principle.

### Verified

10 new generator rules, each negative-tested by breaking the data: a bogus kind;
a cursor `via` that is not a pager, is not an entrypoint, or is a **defpact**; a
cursor whose `progress` disagrees with the pager's own preflight; a cursor
carrying a list axis; an architectural `via` that is not a defpact or does not
point back; a step count disagreeing with the twin's; a superseded orphan; and a
superseded entry that is not a defpact.

The tenth is the one negative testing earned: **the two mechanisms must be
jointly exhaustive.** Every defpact naming a twin is either derived into an
architectural route or explicitly superseded. Dropping a supersession entry was
initially *invisible* — the twin already carried an authored `cursor` block, the
derivation skips authored keys, and nothing objected. The behaviour stayed right
by accident while the record of **why** evaporated, which is the state that
rots: remove the cursor block next and the derivation silently makes an
unbounded workload architectural again.

`splitPlan` now reports `kind`, `via`, `progress` and `steps`; `splittable` means
**list-splittable only**. `splitCall` and `splitCallByCapacity` refuse the other
two kinds with the action each one needs — telling someone to "record a partition
block" for a cursor route sends them to author metadata for an argument that
does not exist. 563 tests; 6 mutations of the kind dispatch verified to fail.

## 2.5.0 — 2026-10-27

**`execution.partition` — whether an operation may be split across transactions,
and along which parameter. Absence means do not split.**

`surfaceHash` `473598a1536ce019` → `65c983178cb70985`. **442 entrypoints and 447
previews, both unchanged** — no call gained, lost or altered a parameter. The
hash moved because twenty entries gained a new `execution.partition` block.

**2.4.1 WAS NEVER PUBLISHED.** It is committed, and npm went `2.4.0` → `2.5.0`.
Its content is included here: the 103 preview module hashes from the `AQP-INFO`
redeploy and the 89 ownership-clause reorderings, all with identical required
account sets. Folding rather than publishing twice, since nothing consumed 2.4.1.

### Added — `execution.partition`, and `splitPlan` / `splitCall`

A client splitting a large call needs two different facts, and only one of them
is in the registry:

| question | answered by |
|---|---|
| does this call NEED splitting? | **simulation** — gas is state-dependent, per selection, per block |
| may this call BE split at all? | **this field** — a property of the operation, fixed by its contract |

Neither can answer the other. A simulation cannot tell you that halving a
liquidity deposit prices it differently; this field cannot tell you that today's
420 nonces bust the budget.

**ABSENCE MEANS DO NOT SPLIT.** 16 of 442 entries carry a block; the other 426
are UNCLASSIFIED, and `splitCall` throws on them rather than defaulting to
allow. That default is the entire safety property — a wrong permission silently
converts an ATOMIC operation into a partially-applied one, and nothing
downstream can detect it. 105 entrypoints take a list parameter, so list-ness is
not the question; a reading of the operation is.

**TWO SHAPES, not one boolean.** `partition` means cutting the axis yields
pieces whose combined effect equals the single call — one round, submit
together. `reduction` means each piece yields a NEW intermediate that must be
fed back in: merging 860 nonces 123 at a time leaves 7, which are merged again.
Parallel WITHIN a round, strictly sequential BETWEEN rounds, and the next
round's arguments **do not exist** until the current one lands, because
`VST.XIv_MergeNonces` mints at `(+ 1 nonces-used)`.

One boolean would collapse those, and this project has already paid for that
exact conflation: the `p` recipe suffix was overloaded to mean
"multi-transaction" rather than "parallel", and a strictly sequential cursor
pager ended up wearing a prefix promising parallel safety
(`StoicSyntax-Prefixes.md`, CORRECTION 2026-09-14).

**`lockstep` is orthogonal to both** — the parameters POSITIONAL against the
axis, cut with it. This is the quiet failure: two arrays that line up by LENGTH
and are misaligned move the wrong amount to the wrong place, and the contract
cannot object. `splitCall` derives companion slices from the axis boundaries
once, so they cannot drift by even one element, and **refuses a length mismatch
rather than padding or truncating** — the tempting repair is precisely what
produces a misaligned pair.

`splitCall` exists because the alternative is what the consuming app actually
did: four components each hand-rolling the same cut with parameter names written
as string literals, and a fifth call site (collectable unstake) with no cut at
all because nobody noticed it was missing.

### Added — a SECOND splittable level, `inner`

Cutting the outer axis of a multi-bulk transfer yields fewer TOKENS per
transaction and does nothing about one token carrying 1,000 recipients. Owner,
2026-10-27: *"if i add a manifest for 100 tokens, each with 1000+ recipients,
the UI should be able to create as many individual txes as needed."* That is
100,000 legs, and one dimension cannot express it — splitting the token axis
alone gives 100 single-token calls of 1,000 legs each, every one still far too
large.

So `partition.inner` names the outer companions whose PER-ELEMENT arrays are cut
as well, and **the unit became the LEAF leg**: a 2-token call whose tokens hold
900 and 100 recipients is a 1,000-leg transaction, not a 2-leg one. Sizing by
outer length is precisely the mistake that makes "split it in two" produce one
transaction that still does not fit.

`splitCallByCapacity(key, values, capacity)` is the function a manifest needs.
It packs whole outer elements while the running leaf total fits, and emits an
oversized element ALONE with its inner arrays cut into `ceil(legs / capacity)`
pieces. Order is preserved throughout, so concatenating every emitted call
reproduces the input exactly — chosen over an optimal bin-pack deliberately:
being able to read the plan back against what the user submitted is worth more
than the occasional saved transaction. `capacity` comes from MEASUREMENT and
never from the registry.

The invariant that makes a hand-written nested declaration checkable: every
`inner` name must be a NESTED list (`[[...]]`) **and** must already be the outer
axis or one of its outer companions. An inner axis pointing at a list that is
not indexed by the outer one cuts along the **wrong dimension**, and every
resulting transaction would be internally consistent and wrong. Eight new check
rules, each negative-tested.

Six entries gained a second level: `DPTF|C_MultiBulkTransfer` (recipients within
a token), and `DPOF`/`DPSF`/`DPNF`/`DPDC` `C_BulkTransfer` plus
`DPDC|C_MultiTransfer` (nonces within a recipient or a token).

### Added — four Hydra fed slices that had no axis

`CCp_BackfillScoreSlice`, `Cp_DrainScoreSlice`, `CCp_FvtFixSlice`,
`CCp_StakeSpecialCustodial`. All four are `indirect-parallel`, so the registry
already said their slices are order-independent — but **not which parameter is
the slice**, which a consumer needs before it may cut one. The consuming app was
already cutting `CCp_FvtFixSlice`'s `users` from a hardcoded parameter name.

Each is justified from the contract's own `INFO_` text rather than inspection:
*"PRICED PER HOLDER, matching the execution path exactly"*, *"the sequential
fixer it parallelises"*, *"IDENTICAL IGNIS TO AN ORDINARY ORTO STAKE … the SAME
phase chain"*.

### Held — six AQP batch drain/vacate slices, deliberately unclassified

`CCp_BatchDrain{TrueFungible,OrtoFungible,Collectable}` and
`CCp_BatchVacate{TrueFungible,OrtoFungible,Collectables}` look like clean
per-leg fan-outs and are not obviously so. `BatchDrain`'s own `INFO_` reads
*"settle-on-last-drain only for beneficiaries fully drained THIS ROUND (live
UserUnn)"* — a **cross-leg condition**, so splitting one beneficiary's legs
across two transactions changes when, or whether, the settle fires. The vacate
trio carries a *"per-beneficiary score unwind"* with the same open question.

It probably converges, since `UserUnn` reaches zero only after the last leg
whichever order they land in. "Probably converges" is not the standard for a
permission that silently turns an atomic operation into a partially-applied one,
and these are the ops that move staked assets out of a pool. Unclassified costs
a client nothing today: the slice still comes from the `URH_` preflight that
already bounds it.

### Unchanged by design

`Cp_WipeSlice` (×3) gets no block — its slicer is ON CHAIN
(`URHC_BuildWipeSlicePlan`, named in `fedParams.slicedBy`), so a client asks for
slices rather than inventing them. The three cursor pagers
(`CCp_SweepRecomputeChunk`, `CCp_InjectFixChunk`, `CCp_UnstaleAll`) get none
either: they take a chunk SIZE, not a list, and firing two concurrently races
the stored cursor — a partition block there would be a licence to do the one
thing they forbid.

### Classified — 20 entrypoints

**Partition (12):** `DPTF|C_BulkTransfer`, `C_MultiTransfer`,
`C_MultiBulkTransfer`; `DPOF`/`DPSF`/`DPNF`/`DPDC` `C_BulkTransfer`;
`DPDC|C_MultiTransfer`; and the four AQP collectable stake/unstake calls.

**Reduction (4):** `VST|C_Merge`, `C_Slumber`, `C_RepurposeMerge`,
`C_RepurposeSlumber` — all four route through `XIv_MergeNonces`, which wipes the
inputs and mints ONE nonce carrying the amount-weighted mean unlock time.

Rounds are **exact, not approximate**: the weight is
`Σ(balance × stu) / Σbalance`, a true weighted mean, and round 1 mints an
ABSOLUTE release date, so wall-clock passing between rounds does not shift it.
The only drift is `floor()` to whole seconds, once per round, under a second
each.

**`C_MultiBulkTransfer` has TWO valid axes** and only the outer is declared.
Splitting by `id-lst` cuts whole tokens out, keeping each token's recipient set
intact. Splitting one token's `executee-array` across transactions is also
sound, and is deliberately NOT declared, because which a client should prefer is
a product decision — and an undeclared axis is safer than a guessed one.

**Deliberately unclassified: the SWP liquidity and pool-issue ops.** Their legs
are priced against pool state an earlier batch has already moved, and the 40%
deviation ceiling is evaluated per call, so a split is a *different* operation
rather than a finer-grained one. They have 3-step defpact twins for exactly
this, reachable through `preferInstead`. A test asserts they stay unclassified.

### Verified

The claim is hand-authored, in `OURONET-REGISTRY.authored.json`, alongside ghost
values and for the same reason: a contract states that a parameter is a list,
never that cutting it is equivalent. The SEMANTIC half is a human reading and is
attributed as one, in `reason`.

The SHAPE half is mechanical and is checked. `_registry.py --check` is fatal in
the gate and rejects: an axis that is not a parameter, an axis or companion that
is not list-typed, a companion repeating the axis, a bogus shape, a reduction
with no `rounds`, a partition WITH `rounds`, a missing `reason`, an authored
block that failed to merge — and **ORPHANS**, an entry naming an entrypoint that
no longer exists. That last rule is borrowed rather than invented:
`_patronslots.py` carried five entries that had outlived their sites, and
because a vanished site is simply skipped by a scan, they were never consulted
again while the tool reported success. All eleven rules were negative-tested by
breaking the data and watching the check fail.

18 new tests; all seven mutations of the splitter were verified to fail it,
including the two that matter most — unclassified defaulting to splittable, and
a length mismatch being truncated instead of refused.

## 2.4.1 — 2026-10-27

**The V15/V16 surface: no API change, and two kinds of stale metadata that no
guard in either repo could see.**

Regenerated from the chain after V15 (multiplet collect optimisation) and V16
(`FVT|C>UNSTALED` events) deployed. **442 entrypoints and 447 previews, both
unchanged** — neither round added or removed a client-facing call. `surfaceHash`
`56f3f7f008117146` → `473598a1536ce019`.

### Changed — 103 preview module hashes

`AQP-INFO` was redeployed, so every preview that lives in it carries a new
`moduleHash`. Nothing about what they compute moved; the hash is how a client
knows the module it is pricing against is the one it was told about.

### Changed — 89 entrypoint ownership orderings

Across all seven Talos modules (TS01-C1 22, TS02-C1 21, TS02-C2 21, TS02-C3 20,
TS01-C3 3, TS01-C2 1, TS01-C4 1), the `ownership.requires` list is reordered to
put `patron` first, following the patron/executor/executee position canon.

**The required account SET is identical in all 89 — verified, not assumed.**
Comparing the published 2.4.0 tarball against this snapshot: 89 differ, 89 have
the same set of accounts, 0 have a different one. So no client has to collect a
signature it was not already collecting, which is what makes this a PATCH rather
than a breaking change. The per-requirement field churn (`via`, `subject`,
`reader`, `meaning`) is the consequence of comparing position by position after a
reorder, not independent drift.

### Why this sat unpublished

Both guards on the registry artefact compare it to a **copy of itself**:
`sync-registry.mjs --check` diffs the package snapshot against
`Deploy/OURONET-REGISTRY.json`, and `_pkgsync.py` does the same from the other
side. The artefact had been regenerated, the package snapshot synced from it, and
both then reported "in sync" — truthfully, and about the wrong question.
`_registrylive.py` asks the chain but covers the twelve module **hashes**, all of
which were genuinely current. **Nothing in either repo compares the snapshot to
what is on npm**, so a published package can be arbitrarily stale while every
check passes.

What settled it was `npm pack @ouronet/talos-registry@2.4.0` and a semantic diff
against the working copy. Until a guard does that automatically, treat
"in sync" as "the two local copies agree".

## 2.4.0 — 2026-10-25

**The Ouronet V14 surface: two one-way latches, and a preview that should have shipped with V13.**

Regenerated from the chain (`_registry.py --probe`) after V14 deployed.
**439 → 442 entrypoints, 444 → 447 previews.** `surfaceHash`
`77a4205182ce2954` → `56f3f7f008117146`.

### Added entrypoints

- `TS02-C3.AQP-FVT|CC_LatchStreamEligible` — the FVT-level stream-eligibility
  latch. Heavy: it scans every enabled member and refuses while any one of them
  is not drift-locked. One-way.
- `TS02-C3.AQP-SCR|C_LockScoreDrift` — the score-level drift latch, settable
  only while `deb-boost` is false **and** `boost-class-link` is BAR. One-way.
- `TS02-C3.AQP-FVT|C_SetMinInjectAmount` — **not new on chain.** It shipped in
  V13 with no `INFO_` reader, so the registry carried it as an entrypoint a
  client could not price, and `generate-execution-specs.py` skipped it with "no
  INFO preview". V14's `INFO_AQP-FVT|SetMinInjectAmount` closes that, and it
  enters this snapshot previewable for the first time.

### Added previews

- `AQP-INFO.INFO_AQP-SCR|LockScoreDrift`
- `AQP-INFO.INFO_AQP-FVT|LatchStreamEligible`
- `AQP-INFO.INFO_AQP-FVT|SetMinInjectAmount`

Each was measured against what the chain actually charged, not merely asserted:
predicted 9.54 / 14.84 / 32.33 against real 9.5400 / 14.8400 / 32.3300.

### Why the latches exist

`CC_InjectStream` could open a stream over a **stale** membership. The drip
divides by the stored `total-deb-score` mirror and pays each member against
their stored deb for the stream's whole duration — with no fix loop and no
freshness enforce — so a mis-split persisted for the life of the stream and was
never corrected retroactively. Rather than add a scan at drip time (gas on a
path that deliberately has none), the invariant moved to two one-way latches
proven once at latch time and kept true at every later admission.

**Consumers gain three callable entrypoints and three previews.** Nothing was
removed; no existing signature changed.

## 2.3.1-0 — 2026-10-14

**No functional change. This release exists to activate OIDC trusted publishing.**

2.3.0 was published from CI on a bootstrap token, not through the trusted
publisher, because the workflow filename in the OIDC claim did not match the one
the connection was created with (`publish.yaml` against `publish.yml`). npm
refuses a mismatch with "OIDC token exchange error - package not found", which
names neither the file nor the mismatch, and the connection stayed "Pending
validation" because no publish had ever arrived through it.

With the names agreed, the exchange endpoint returns `201 Created` and a live
token for this repository's workflow. Validating that requires a publish through
the publisher, and a published version cannot be republished -- hence a
prerelease rather than a second attempt at 2.3.0.

**Tagged `next`, deliberately, so `latest` stays 2.3.0.** npm applies `latest` to
whatever it publishes unless told otherwise, prerelease or not; consumers
resolving `@ouronet/talos-registry` are unaffected by this version and should not
install it.

## 2.3.0 — 2026-10-14

**The reassign-beneficiary surface moved, and this package had not caught up.** Re-synced
against mainnet (surface `6759484a5916ba4c` → `77a4205182ce2954`, 438 → 439 entrypoints,
443 → 444 previews):

- `AQP-POOL|CCp_ReassignOrtoStakeBeneficiary` and `AQP-POOL|CCp_ReassignCollectableStakeBeneficiary`
  (the Hydra multi-tx recipe shape) are GONE, replaced one-for-one by plain, single-transaction
  `AQP-POOL|CC_ReassignOrtoStakeBeneficiary` / `AQP-POOL|CC_ReassignCollectableStakeBeneficiary` —
  the recipe shape was never warranted for these; see the sovereign repo's own patron-slots /
  executor-canon notes for why.
- NEW: `AQP-POOL|CC_ReassignTrueFungibleStakeBeneficiary`, the true-fungible counterpart that
  did not exist before, plus its preview `AQP-INFO.INFO_AQP-POOL|ReassignTrueFungibleStakeBeneficiary`.

**Why a minor bump, not a patch.** Two public entrypoint names disappeared (renamed, not merely
added-alongside), which is consumer-breaking for anyone who had built against the `CCp_` names.
No published version of this package ever carried them as deployed-and-callable in production
use beyond the sovereign repo's own direct chain calls, so the practical blast radius is believed
to be zero — recorded as a minor rather than a patch anyway, because "believed to be zero" is not
the same claim as "is zero".

**The surface hash moved twice before this shipped, and only the last one is in the data.** An
intermediate build carried `03e494c800f38a5e`; it was never published. A module hash is part of
every entry's provenance, so ANY redeploy of a module moves the surface hash even when no name,
parameter or type changes — and between that build and this one, the sovereign `PureV11` round
redeployed `TS02-C3` (plus `AQP-INFO` and `AQP-BOOT`, its two dot-pinned callers) to remove 14
redundant `@event` annotations from Talos capabilities that merely forward to an already-evented
core capability. **No entrypoint, parameter list or type in this package changed as a result** —
only the hashes under `provenance`. Confirmed live the same day: `_registrylive.py` records
`verifiedAt 2026-10-14`, surface `77a4205182ce2954`.

**Published only after** OuronetUI's full True-Fungible/LP unstake flow — including Change
Beneficiary against these three calls — was wired and verified end to end against a local link of
this exact package.

## 2.2.1 — 2026-10-12

**15 entrypoints deployed on-chain were never synced into the published package.** Re-running
`REPL/tools/_registry.py --probe` against mainnet picked up everything landed since the last sync
that this package never carried: `AQP-FVT|CC_ClearPoolSweep`, `AQP-FVT|CCp_FvtFixSlice`,
`AQP-POOL|CC_FinalizeScoreRevoke`, `AQP-POOL|CC_UpdateScoreMultipliers`, the four
`AQP-POOL|CC_Vacate*` ops (TrueFungible/OrtoFungible/SemiFungible/NonFungible),
`AQP-POOL|CCp_BackfillScoreSlice`, `AQP-POOL|CCp_ReassignCollectableStakeBeneficiary`,
`AQP-POOL|CCp_ReassignOrtoStakeBeneficiary`, `AQP-POOL|CCp_ReleaseSpecialCustodial`,
`AQP-POOL|CCp_StakeSpecialCustodial`, `AQP-POOL|C_BeginScoreRevoke`,
`AQP-POOL|Cp_DrainScoreSlice`. 423 → 438 entrypoints, 428 → 443 previews, surface
`8107265a0be6edc3` → `6759484a5916ba4c`.

**Why it mattered.** Consumers (OuronetUI's reassign-beneficiary and unstake flows among them)
had nothing to build a call or preview against for any of these — not a missing feature, a
missing sync. No contract changed as part of this release; every added entry is `"source":
"deployed"` against an already-live module hash.

## 1.1.0 — 2026-09-26

**Ghost values: 40 account-shaped parameters stopped rendering as `"example"`.**

Surface `67c0979111eb156b` → `7e59e59d4c5b7257`. No contract changed — the module hashes are
identical, verified by `_registrylive.py` (12 modules, 0 drifted). What moved is the ghost
dictionary, and the surface hash moves with it because the snapshot is the whole artefact.

**Why it mattered.** A consumer previewing `ATS|C_Coil` got
`No value found in table … for key: example` — true, and useless. The ghost dictionary keyed
account values on `patron` / `executor` / `executee` / `account` / `buyer` / `receiver`, and the
contracts' own vocabulary is much wider: `coiler`, `curler`, `brumator`, `constricter`, `culler`,
`fueler`, `kickstarter`, `awaker`, `hibernator`, `wrapper`, `unwrapper`, `vester`, `redeemer`,
`transmuter`, `donor`, `owner-konto`, `redemption-payer` … Every one fell through to the generic
string ghost.

**Not guessed.** The names were matched against `_executorplan.ACCT` — the curated account-vs-
entity vocabulary the patron/executor canon sweep already maintains in the Pact repo, for exactly
this distinction. Reusing it means there is one list, not two that drift.

**227 slots are still generic, and deliberately so.** They are entity ids — `fvt-id`, `pool-id`,
`score-id`, `collectable-id` — where a plausible-looking fake would produce a confident number for
an entity nobody owns. An obviously-fake `"example"` is the better failure.

### `params` on every spec

Consumers merging real values into a preview need the **preview's** parameter names, and
**410 of 423 previews take a different parameter list from their entrypoint** —
`INFO_DPTF|Transfer` is `(patron id sender receiver transfer-amount)` against `C_Transfer`'s
`(patron executor executee id transfer-amount method)`. Merging on the execution signature would
put an account in an `id` slot on 97% of calls, silently, with a cost beside it.

# @ouronet/talos-registry

## 1.0.0

First release. 423 entrypoints, 428 previews, surface `67c0979111eb156b`, generated against
mainnet by `REPL/tools/_registry.py --probe`.

* `buildCall` / `buildPreviewCall` / `buildGhostCall` — arguments by NAME, rendered in the
  contract's declared order and checked against the deployed signature.
* `planCall` / `explainCall` — preflight reads, capability reader, signers, transaction count
  and the warnings that live in different keys of the record.
* `capabilityRecipe` / `parseCapabilities` — the four launchpad buys.
* `formatForType` — Pact literal rules: decimals never bare, lists space-separated, glyph
  strings verbatim, guards as `(read-keyset "name")`.
* Full types for the record.

450 tests, including one per entrypoint asserting its ghost builds.
