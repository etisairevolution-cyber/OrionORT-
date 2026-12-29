import { describe, expect, it } from "vitest";

import {
  evaluateModelCompatibility,
  FREE_SPACE_MARGIN_BYTES,
  HARD_LIMIT_BYTES,
  HEAT_WARNING_BYTES,
} from "../lib/device-tips";

const GB = 1024 * 1024 * 1024;

describe("device tips compatibility", () => {
  it("says yes for a small model with plenty of space and RAM", () => {
    const verdict = evaluateModelCompatibility(1 * GB, {
      freeBytes: 32 * GB,
      totalRamBytes: 12 * GB,
    });
    expect(verdict.level).toBe("ok");
    expect(verdict.heatWarning).toBe(false);
  });

  it("says no when free space is insufficient", () => {
    const verdict = evaluateModelCompatibility(6 * GB, {
      freeBytes: 6 * GB,
      totalRamBytes: 16 * GB,
    });
    expect(verdict.level).toBe("no");
    expect(verdict.reasonKeys).toContain("tips.reasonNoSpace");
    expect(FREE_SPACE_MARGIN_BYTES).toBeGreaterThan(0);
  });

  it("warns about heat for very large models even with space", () => {
    const verdict = evaluateModelCompatibility(HEAT_WARNING_BYTES + GB, {
      freeBytes: 64 * GB,
      totalRamBytes: 24 * GB,
    });
    expect(verdict.level).toBe("tight");
    expect(verdict.heatWarning).toBe(true);
    expect(verdict.reasonKeys).toContain("tips.reasonHeat");
  });

  it("rejects models beyond the hard phone limit", () => {
    const verdict = evaluateModelCompatibility(HARD_LIMIT_BYTES + GB, {
      freeBytes: 128 * GB,
      totalRamBytes: 32 * GB,
    });
    expect(verdict.level).toBe("no");
  });

  it("says no when the model exceeds the usable RAM share", () => {
    const verdict = evaluateModelCompatibility(5 * GB, {
      freeBytes: 64 * GB,
      totalRamBytes: 6 * GB,
    });
    expect(verdict.level).toBe("no");
    expect(verdict.reasonKeys).toContain("tips.reasonNoRam");
  });

  it("handles unknown size safely", () => {
    const verdict = evaluateModelCompatibility(0, { freeBytes: null, totalRamBytes: 0 });
    expect(verdict.level).toBe("no");
    expect(verdict.reasonKeys).toContain("tips.reasonUnknownSize");
  });
});
