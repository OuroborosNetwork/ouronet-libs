# HANDOFF — Observational Ouronet Accounts, as a first-class codex account kind

**For:** `packages/ouronet-codex`
**From:** OuronetUI, 2026-12-11. A working implementation exists app-side (37 assertions) and
will be rewired to the package once published.
**Owner ruling:** this belongs at the codex level, not in OuronetUI.

---

## 1. The ask

A **third kind** of Ouronet account: one added **by address**, with no seed and no private key.

- its own pool/collection, distinct from seed-derived accounts
- selectable from the master header selector **and** from the account list directly
- may be **standard or smart** — that is a chain fact, not a question to ask the user

## 2. Why it is needed

An Ouronet account is a name on chain. Whether you can **act** on it is a separate fact,
decided entirely by what the codex holds:

| what the codex holds | what the user can do |
|---|---|
| the account's **guard** key | control it — stake, make sets, forge, set nonces |
| the account's **payment** key | spend its Unity and STOA |
| neither | watch |

Today those three are collapsed at the moment of adding: an account can only be created **from
a seed**, so an account the user genuinely controls — with a key already in their codex —
cannot be put in front of them at all.

## 3. Why it belongs in the package, and not in a consumer app

**Backup and restore.** `hooks/index.d.ts:283` states that `watchList` does **not** round-trip
via the v1.2 codex backup codec. So storing observational accounts as watch-list entries — or
in a consumer app's own Redux — means they are **lost on restore**: the user re-adds every
observed account each time they recover a codex.

The codex owns the codec. An account kind it does not know about cannot survive a round trip.
That is the whole argument, and it is sufficient on its own.

`useWatchList` already models `type: "ouronet"` and is the obvious near-miss. It is the wrong
home for the same reason: it is a bookmark list, not an account store.

## 4. Keylessness is SAFE here, and the reason is structural

**An Ouronet account's own `secret` / `backup` are never used to sign a transaction.**

Signing keys come from the **Kadena** seeds and pure keypairs, matched by public key against
the account's **on-chain** `guard.keys` (`buildCodexPubSet` → `analyzeGuard`). The Ouronet
`publicKey` travels as metadata only.

So an account with `guard: null` is refused by the ordinary signing path with **no new flag**:
an empty signer list, and both the gas probe and Execute already refuse on that. There is no
second code path to keep in step and no "read-only mode" to enforce.

**Consequence, and it is the main use case:** an observational account whose **guard key the
user holds** is fully usable — it stakes, makes sets and forges exactly like their own. It
must **not** be blanket-disabled. Gate on *what the codex can sign for*, never on *where the
entry came from*. (We got this wrong on the first attempt app-side and caught it in review.)

## 5. Shape

- A distinct kind/flag on the account record, e.g. `isObservational: true`. **Optional and
  absent** (not `false`) on existing accounts, so nothing needs backfilling.
- `secret` / `backup` are non-optional in the entity type. Empty strings are the pragmatic
  value; three of their four readers already guard with `if (!secret)`.
- `guard`, `stoaChainLedger`, `isActive`, `isSmart` come **from the chain** on the normal
  account-selector sync (`URC_0027_AccountSelectorMapper`). Do not ask the user, and in
  particular **do not assert `isActive`** at creation — the chain is the authority.
- **Standard vs smart is not a question.** `isSmart` is read, not chosen.

## 6. FOUR HAZARDS WE HIT — please handle these at creation/upsert, not in consumers

Each is silent. These are the expensive part of this handoff.

### 6.1 The clobber
Account upsert dedups on `address` and **replaces**. Safe while every account came from a
seed, because re-adding carried the same key material. An observational entry carries none —
so observing an address the user **already owns** destroys the only copy of its key in the
codex. The symptom is an account that has quietly stopped being able to sign, with nothing
saying why and a reload not fixing it.

The guard must be **one-directional**:
- observational **must not** overwrite seed-derived
- seed-derived **must** be allowed to overwrite observational — that is the user importing the
  key for something they were watching, and refusing it would strand them

### 6.2 The anchor
Anything resolving "codex prime" by falling back to `accounts[0]` will pick an observational
account if it sorts first. In OuronetUI that also makes it the **default IGNIS patron**.
Exclude observational accounts from the **fallback**; honour an explicit prime flag if a user
deliberately set one. (The APOLLO observational accounts caused exactly this once already.)

### 6.3 The patron
An observational account passes the usual eligibility tests — it is genuinely not smart and
genuinely active, both read from chain — and if the user holds its guard key it passes the
guard check too. Then somebody else's account pays their fees.

**Being able to sign FOR an account is not permission to spend its money.** Exclude explicitly.

### 6.4 Ownership proofs
Any flow that decrypts `secret` to prove ownership must **refuse** an observational account
with a sentence, not throw. `decrypt("")` raises, and that surfaces to a user as a corrupt
codex or a wrong password — both alarming, neither true.

In a **batch** proof, **skip** rather than abort: one unprovable account must not lose the
proofs for every real account beside it.

## 7. What OuronetUI already has, and keeps

Built and tested app-side. These stay regardless, because they are this app's own resolvers:

```
useAccountControl(account)  -> { canControl, canSpend, gatesActions, limitation }
asset-card action gate       gated on CAN THE CODEX SIGN, not on provenance
prime-resolution exclusion
patron-selection exclusion   (both copies of the scan — the logic is duplicated upstream)
ownership-proof guards       (refuse / skip)
upsert clobber guard         (becomes redundant once the package owns creation)
```

On rewire we drop our local factory and read the package's kind instead. Everything above is
unaffected.

## 8. What we need from the published package

1. The account kind, persisted and **round-tripping through backup/restore**.
2. A way to add one by address, from the Ouronet accounts panel.
3. Its own pool in the selector, and selectable from the list.
4. The field exposed on the account entity so consumers can branch on it.
5. The four hazards in §6 handled at creation/upsert.

## 9. One thing to reconcile while you are in here

OuronetUI's `IOuroAccount` has **already drifted** from the package's: the package renamed
`kadenaLedger` → `stoaChainLedger` and the app kept the old name, so the two types describe
one runtime object under different keys (documented at `src/ouro.d.ts:111-122`). Adding a
field is a good moment to reconcile that — or at minimum, not to widen it.

---

Ping OuronetUI with the version when published and we will rewire `CodexDataBridge` and drop
the local factory.
