/**
 * THE COST OF A STALE COUNT MUST LAND ON THE PACKAGE THAT CAUSED IT.
 *
 * ──────────────────────────────────────────────────────────────────────────────────────────
 * `@ouronet/papyrus`'s `tests/concurrency.test.ts` hardcodes the number of entrypoints in THIS
 * package's registry, and reads it through a workspace symlink. So the instant this registry is
 * regenerated, that literal is stale — and because the monorepo runs every workspace's tests
 * before publishing ANY of them, the failure surfaces in whichever sibling happens to release
 * next, with its own suite entirely green.
 *
 * That has now happened THREE times: talos-registry 2.18.0, 2.19.0, and 2.26.0. The third
 * killed `@ouronet/ouronet-core@5.5.0`'s publish — 968 specs green, typecheck clean, build
 * clean, dead on a number in a different package about a file in this one.
 *
 * papyrus's own comment already said the fix: *"IF YOU ARE BUMPING talos-registry: update this
 * line IN THE SAME COMMIT."* It has been ignored every time, which is the evidence that a rule
 * living in a comment is not a rule. So it is asserted here, where the change is made.
 *
 * WHY THE ASSERTION LIVES HERE AND NOT THERE. papyrus already checks the number; a second copy
 * of that check would add nothing. What was missing is an assertion on the CAUSING side, so the
 * regeneration commit is what goes red. This file is deliberately about papyrus's source text
 * rather than its behaviour — it is the literal that rots, and the literal is what it reads.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import registry from "../src/data/registry.json" with { type: "json" };

const PAPYRUS_TEST = resolve(__dirname, "../../papyrus/tests/concurrency.test.ts");

describe("papyrus's hardcoded registry counts track this package", () => {
  it("is reachable — a moved file must fail loudly, not silently stop checking", () => {
    // A guard that quietly becomes a no-op is worse than no guard: it reports green for a
    // property it is no longer able to observe. If papyrus restructures, this must say so.
    expect(existsSync(PAPYRUS_TEST),
      `expected papyrus's concurrency test at ${PAPYRUS_TEST}; if it moved, repoint this guard`)
      .toBe(true);
  });

  it("agrees with papyrus on the total entrypoint count", () => {
    const src = readFileSync(PAPYRUS_TEST, "utf8");
    const m = src.match(/expect\(Object\.keys\(ENTRYPOINTS\)\.length\)\.toBe\((\d+)\)/);
    expect(m, "papyrus's entrypoint-count assertion is no longer in the shape this reads")
      .toBeTruthy();
    const expected = Number(m![1]);
    const actual = Object.keys((registry as any).entrypoints).length;
    expect(actual,
      `this registry now has ${actual} entrypoints but papyrus still asserts ${expected}.`
      + " Update packages/papyrus/tests/concurrency.test.ts IN THIS COMMIT — otherwise the next"
      + " package to publish dies on it with its own suite green.")
      .toBe(expected);
  });

  it("agrees with papyrus on the PARTITIONED count, which is the interesting half", () => {
    // papyrus's own note: a moving total is routine, a moving partition count means a new
    // entrypoint is partitioned and its concurrency mapping needs a real decision.
    const src = readFileSync(PAPYRUS_TEST, "utf8");
    const m = src.match(/expect\(withPartition\.length\)\.toBe\((\d+)\)/);
    expect(m, "papyrus's partition-count assertion is no longer in the shape this reads")
      .toBeTruthy();
    const expected = Number(m![1]);
    const eps = (registry as any).entrypoints as Record<string, any>;
    const actual = Object.keys(eps).filter(k => eps[k]?.execution?.partition).length;
    expect(actual,
      `${actual} entrypoints are partitioned but papyrus asserts ${expected}. This is NOT a`
      + " number to bump: a newly partitioned entrypoint needs an entry in papyrus's"
      + " concurrency mapping, or it falls through to the default and an unrecognised shape"
      + " becomes indistinguishable from a real cursor.")
      .toBe(expected);
  });
});
