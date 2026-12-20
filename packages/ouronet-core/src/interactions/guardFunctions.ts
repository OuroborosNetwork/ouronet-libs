import { calculateAutoGasLimit, stoaGasMeta } from "@stoachain/stoa-core/gas";
import { KADENA_CHAIN_ID, KADENA_NAMESPACE, STOA_AUTONOMIC_OURONETGASSTATION, getActiveNetworkId } from "../constants/index.js";
import { Pact } from "@stoachain/kadena-stoic-legacy/client";
import { getFailoverClient } from "@stoachain/stoa-core/network";
import { pactRead } from "@stoachain/stoa-core/reads";
import { universalSignTransaction, fromKeypair } from "@stoachain/stoa-core/signing";
import { createSimulationError, logDetailedError } from "@stoachain/stoa-core/errors";
import { safeCreationTime } from "@stoachain/stoa-core/pact";
import type { IKadenaKeypair } from "@stoachain/stoa-core/signing";
import { getLogger } from "@stoachain/stoa-core/observability";

export interface IDescribedKeyset {
  keys: string[];
  pred: string;
}

/**
 * Quote a string for safe interpolation into a Pact code string — same convention as
 * `interactions/smartSwapBundle.ts`'s own local `str` helper. Every keyset-ref/keyset-name value
 * in this file reaches a Pact code string via raw template-literal interpolation
 * (`` `(keyset-ref-guard "${name}")` ``); an unescaped `"` in that value terminates the string
 * literal early and splices whatever follows as LIVE Pact code into a real, signed transaction.
 * Confirmed reachable: `member.ref`/`keysetRef`/`keysetName` can all be chain-read values (an
 * account's own keyset-ref name, read back from its guard) rather than always freshly
 * hand-typed, so this is not merely a self-inflicted-typo risk. Escaping (not rejecting) matches
 * the pattern already established elsewhere in this package, so a keyset name containing an
 * unusual-but-legitimate character is not refused.
 */
function pactStr(s: string): string {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/**
 * One member of a `"composite"` `rotateGuard` call — either a reference to an
 * already-defined named keyset, or an inline keyset defined fresh in the same
 * transaction. Each inline `"keyset"` member gets its own `addData` entry
 * (keyed `cks0`, `cks1`, … by position) since Pact env data is a flat object.
 */
export type RotateGuardCompositeMember =
  | { readonly kind: "keyset-ref"; readonly ref: string }
  | { readonly kind: "keyset"; readonly keys: string[]; readonly pred: string };

export interface RotateGuardParams {
  patronAddress: string;
  accountAddress: string;
  mode: "define" | "existing" | "composite";
  newKeys?: string[];
  newPred?: string;
  keysetRef?: string;
  /**
   * `mode: "composite"` only. The guards `U|G.UEV_GuardOfAny`/`UEV_GuardOfAll`
   * compose, in order. Must be non-empty — `U|G`'s own `UEV_GuardOfAny`/
   * `UEV_GuardOfAll` enforce `(< 0 (length guards))` on chain
   * ("Guard list cannot be empty"); this is refused client-side first so the
   * failure is immediate and never reaches a chain read.
   */
  compositeMembers?: RotateGuardCompositeMember[];
  /**
   * `mode: "composite"` only. `"any"` (the default) builds
   * `U|G.UEV_GuardOfAny` — any ONE member may act alone, which is what grants
   * custody. `"all"` builds `U|G.UEV_GuardOfAll` — every member must sign,
   * i.e. co-signers, never custody on its own.
   */
  compositeCombinator?: "any" | "all";
  safe: boolean;
  gasStationKey: IKadenaKeypair;
  patronGuardKeys: IKadenaKeypair[];
  accountGuardKeys: IKadenaKeypair[];
  newGuardKeys: IKadenaKeypair[];
}

/**
 * Query RotateGuard info object from the chain.
 * (ouronet-ns.INFO-ONE.INFO_DALOS|RotateGuard <patron> <account>)
 */
export async function getRotateGuardInfo(
  patron: string,
  account: string
): Promise<any | null> {
  try {
    const pactCode = `(${KADENA_NAMESPACE}.INFO-ZERO.DALOS-INFO|URC_RotateGuard ${pactStr(patron)} ${pactStr(account)})`;
    const response = await pactRead(pactCode, { tier: "T7" });

    if (response?.result?.status === "success") {
      return (response.result as any).data;
    }
    return null;
  } catch (error) {
    getLogger().error("Error getting RotateGuard info:", error);
    return null;
  }
}

/**
 * Describe a keyset on-chain.
 * (describe-keyset "keysetName")
 */
export async function describeKeyset(
  keysetName: string
): Promise<IDescribedKeyset> {
  const pactCode = `(describe-keyset ${pactStr(keysetName)})`;
  const response = await pactRead(pactCode, { tier: "T7" });

  if (response?.result?.status === "success") {
    const data = (response.result as any).data;
    return { keys: data.keys, pred: data.pred };
  }
  throw new Error(
    (response?.result as any)?.error?.message || "Failed to describe keyset"
  );
}

/**
 * Builds a `"composite"`-mode `rotateGuard` call's guard expression and the
 * `addData` entries its inline `"keyset"` members need. Refuses an empty
 * `compositeMembers` list immediately — mirrors `U|G.UEV_GuardOfAny`/
 * `UEV_GuardOfAll`'s own on-chain `(enforce (< 0 (length guards)) ...)`, but
 * client-side, so the failure never costs a chain read.
 */
function buildCompositeGuard(
  compositeMembers: RotateGuardCompositeMember[] | undefined,
  compositeCombinator: "any" | "all" | undefined
): { guardExpr: string; compositeData: Array<{ dataKey: string; dataValue: { keys: string[]; pred: string } }> } {
  if (!compositeMembers || compositeMembers.length === 0) {
    throw new Error(
      "rotateGuard: mode \"composite\" requires a non-empty compositeMembers list " +
        "(U|G.UEV_GuardOfAny/UEV_GuardOfAll refuse an empty guard list on chain; " +
        "refused here first so the failure is immediate)."
    );
  }

  const combinatorFn = compositeCombinator === "all" ? "UEV_GuardOfAll" : "UEV_GuardOfAny";
  const compositeData: Array<{ dataKey: string; dataValue: { keys: string[]; pred: string } }> = [];

  const memberExprs = compositeMembers.map((member, index) => {
    if (member.kind === "keyset-ref") {
      return `(keyset-ref-guard ${pactStr(member.ref)})`;
    }
    const dataKey = `cks${index}`;
    compositeData.push({ dataKey, dataValue: { keys: member.keys, pred: member.pred } });
    return `(read-keyset "${dataKey}")`;
  });

  return {
    guardExpr: `(${KADENA_NAMESPACE}.U|G.${combinatorFn} [${memberExprs.join(" ")}])`,
    compositeData,
  };
}

/**
 * Rotate Guard for an Ouronet account.
 * (ouronet-ns.TS01-C1.DALOS|C_RotateGuard patron account GUARD_EXPR SAFE)
 */
export async function rotateGuard(params: RotateGuardParams) {
  const {
    patronAddress,
    accountAddress,
    mode,
    newKeys,
    newPred,
    keysetRef,
    compositeMembers,
    compositeCombinator,
    safe,
    gasStationKey,
    patronGuardKeys,
    accountGuardKeys,
    newGuardKeys,
  } = params;

  let gasLimit = 2_000_000;

  // Computed eagerly (before any chain read) so an empty compositeMembers
  // list is refused immediately rather than after a wasted dirtyRead.
  let guardExpr: string;
  let compositeData: Array<{ dataKey: string; dataValue: { keys: string[]; pred: string } }> = [];
  if (mode === "define") {
    guardExpr = `(read-keyset "ks")`;
  } else if (mode === "existing") {
    guardExpr = `(keyset-ref-guard ${pactStr(keysetRef ?? "")})`;
  } else {
    const composite = buildCompositeGuard(compositeMembers, compositeCombinator);
    guardExpr = composite.guardExpr;
    compositeData = composite.compositeData;
  }

  // Collect all unique signers: gasStation + patronGuard + accountGuard + newGuard
  const allSigners: IKadenaKeypair[] = [gasStationKey];
  const addedPubs = new Set<string>([gasStationKey.publicKey]);
  for (const k of [...patronGuardKeys, ...accountGuardKeys, ...newGuardKeys]) {
    if (!addedPubs.has(k.publicKey)) {
      allSigners.push(k);
      addedPubs.add(k.publicKey);
    }
  }

  const buildTransaction = (gasLimitOverride?: number) => {
    let builder = Pact.builder.execution(
      `(${KADENA_NAMESPACE}.TS01-C1.DALOS|C_RotateGuard ${pactStr(patronAddress)} ${pactStr(accountAddress)} ${guardExpr} ${safe})`
    );

    // Add keyset data for "define" mode
    if (mode === "define" && newKeys && newPred) {
      builder = builder.addData("ks", {
        keys: newKeys,
        pred: newPred,
      });
    }

    // Add keyset data for each inline "keyset" composite member
    for (const { dataKey, dataValue } of compositeData) {
      builder = builder.addData(dataKey, dataValue);
    }

    builder = builder
      .setMeta({
        senderAccount: STOA_AUTONOMIC_OURONETGASSTATION,
        chainId: KADENA_CHAIN_ID,
        gasLimit: gasLimitOverride || gasLimit,
        // One clock read for both fields: `stoaGasMeta` (the canonical Yin
        // Engine in `@stoachain/stoa-core/gas`) prices the transaction against
        // the very `creationTime` it stamps, so a tick crossing between two
        // separate reads can never underprice it. `safeCreationTime()` keeps
        // this package's -30s skew (F-BUG-002) and the price follows it.
        // Pre-4.5.1 only `creationTime` was set and `gasPrice` fell back to
        // the client's `1.0e-8` default — the genesis floor — so every
        // rotation after the floor's first tick was rejected as underpriced.
        ...stoaGasMeta(safeCreationTime()),
      })
      .setNetworkId(getActiveNetworkId())
      // Gas Station key: GAS_PAYER capability
      .addSigner(gasStationKey.publicKey, (withCapability: any) => [
        withCapability(
          `${KADENA_NAMESPACE}.DALOS.GAS_PAYER`,
          "",
          { int: 0 },
          { decimal: "0.0" }
        ),
      ]);

    // All other keys: pure signers
    const addedSignerPubs = new Set<string>([gasStationKey.publicKey]);
    for (const k of [
      ...patronGuardKeys,
      ...accountGuardKeys,
      ...newGuardKeys,
    ]) {
      if (!addedSignerPubs.has(k.publicKey)) {
        builder = builder.addSigner(k.publicKey);
        addedSignerPubs.add(k.publicKey);
      }
    }

    return builder.createTransaction();
  };

  const { dirtyRead, submit } = getFailoverClient(KADENA_CHAIN_ID);

  let transaction = buildTransaction();
  const simulation = await dirtyRead(transaction);

  if (simulation.result.status === "failure") {
    const error = createSimulationError(
      "Rotate Guard",
      simulation.result,
      `Patron: ${patronAddress} | Account: ${accountAddress} | Mode: ${mode} | Safe: ${safe}`
    );
    logDetailedError(error);
    throw error;
  }

  const requiredGas = simulation.gas;
  if (requiredGas) {
    gasLimit = calculateAutoGasLimit(requiredGas);
    transaction = buildTransaction(gasLimit);
  }

  const signedTransaction: any = await universalSignTransaction(
    transaction,
    allSigners.map((s) => fromKeypair(s))
  );

  return await submit(signedTransaction);
}
