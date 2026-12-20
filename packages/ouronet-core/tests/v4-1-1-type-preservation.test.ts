/**
 * REQ-29: ouronet-core public type shape preservation.
 * Locks critical type exports against accidental shape changes.
 * If the type structure changes, these tests fail at typecheck time.
 */
import { describe, it, expectTypeOf } from "vitest";
import { KadenaShapeError } from "@ouronet/ouronet-core/interactions/errors";
import { CodexUnknownFieldError, UnknownSeedTypeError } from "@ouronet/ouronet-core/codex";
import type { SeedType } from "@ouronet/ouronet-core/codex";

describe("REQ-29: ouronet-core public type-shape preservation", () => {
  it("KadenaShapeError extends Error class", () => {
    expectTypeOf<KadenaShapeError>().toMatchTypeOf<Error>();
  });

  it("CodexUnknownFieldError extends Error class", () => {
    expectTypeOf<CodexUnknownFieldError>().toMatchTypeOf<Error>();
  });

  it("UnknownSeedTypeError extends Error class", () => {
    expectTypeOf<UnknownSeedTypeError>().toMatchTypeOf<Error>();
  });

  /*
   * WIDENED AT 5.5.0, AND THE GUARD IS WHAT FOUND IT.
   *
   * This union is re-exported straight from `@stoachain/stoa-core/wallet`, so it moves when the
   * peer moves. 5.5.0 bumps that peer `4.4.0` -> `4.6.0`, which steps OVER 4.5.0 -- the release
   * that added `"stoic"` for the DALOS-bitstring derivation path. Nothing in this package
   * changed; its PUBLIC TYPE did, because the type is not this package's to own.
   *
   * That is the whole value of a type-preservation lock on a re-export: a peer bump is the one
   * way a package's public surface can change with no diff in its own source, and it is
   * therefore the one change a reviewer cannot see. Reported at typecheck, 2026-12-20.
   */
  it("SeedType (re-exported from stoa-core/wallet) is `koala | chainweaver | eckowallet | stoic`", () => {
    expectTypeOf<SeedType>().toEqualTypeOf<"koala" | "chainweaver" | "eckowallet" | "stoic">();
  });
});
