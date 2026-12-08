import { describe, expect, it } from "vitest";
import {
  calculateMpr,
  extractClosingAsOpeningBalances,
} from "@/lib/mpr/calculator";
import {
  createEmptyMprInput,
  createEmptyOpeningBalances,
  getFinancialYear,
  getPreviousReportingPeriod,
  getSubsequentPeriodsInSameFY,
} from "@/lib/mpr/constants";
import { validateMprBusinessRules } from "@/lib/mpr/schemas";

describe("Financial Year and Period Helpers", () => {
  it("computes Indian Financial Year (April to March)", () => {
    expect(getFinancialYear(4, 2026)).toBe("2026-27");
    expect(getFinancialYear(11, 2026)).toBe("2026-27");
    expect(getFinancialYear(3, 2027)).toBe("2026-27");
    expect(getFinancialYear(4, 2027)).toBe("2027-28");
  });

  it("resets previous period to null in April so previous FY never carries over", () => {
    expect(getPreviousReportingPeriod(4, 2026)).toBeNull();
    expect(getPreviousReportingPeriod(5, 2026)).toEqual({
      month: 4,
      year: 2026,
      financialYear: "2026-27",
    });
    expect(getPreviousReportingPeriod(1, 2027)).toEqual({
      month: 12,
      year: 2026,
      financialYear: "2026-27",
    });
  });

  it("lists subsequent periods only within the same FY up to March", () => {
    expect(getSubsequentPeriodsInSameFY(12, 2026)).toEqual([
      { month: 1, year: 2027 },
      { month: 2, year: 2027 },
      { month: 3, year: 2027 },
    ]);
    expect(getSubsequentPeriodsInSameFY(3, 2027)).toEqual([]);
  });
});

describe("MPR Calculation Engine", () => {
  it("avoids floating point errors and Production double counting", () => {
    const input = createEmptyMprInput();
    input.financial.cash.training = { target: 300, duringMonth: 6.9 };
    input.financial.cash.productionTarget = 50;
    input.financial.cash.tooling = { target: 0, duringMonth: 0.1 };
    input.financial.cash.otherJobWork = { target: 0, duringMonth: 0.2 };
    input.financial.cash.misc = { target: 0, duringMonth: 0.2 };
    input.financial.cash.testing = { target: 0, duringMonth: 0.5 };
    input.financial.cash.expenditure = { target: 350, duringMonth: 26.09 };

    const calc = calculateMpr(input);

    // 0.1 + 0.2 must be exactly 0.3 (not 0.30000000000000004)
    expect(calc.financial.cash.production.duringMonth).toBe(0.3);
    // Total must NOT double count production + tooling + job work
    // 6.9 + 0.3 + 0.2 + 0.5 = 7.9
    expect(calc.financial.cash.totalIncome.duringMonth).toBe(7.9);
    expect(calc.financial.cash.totalIncome.target).toBe(350);
    // Excess = 7.9 - 26.09 = -18.19
    expect(calc.financial.cash.excessIncome.duringMonth).toBe(-18.19);
    // Recovery = (7.9 / 26.09) * 100 = 30.28%
    expect(calc.financial.cash.percentRecovery.duringMonth).toBe(30.28);
  });

  it("handles zero targets and zero expenditure safely without NaN/Infinity", () => {
    const input = createEmptyMprInput();
    const calc = calculateMpr(input);
    expect(calc.financial.cash.totalIncome.percentTarget).toBeNull();
    expect(calc.financial.cash.percentRecovery.duringMonth).toBeNull();
    expect(calc.physical.totalNos.percentTarget).toBeNull();
  });

  it("accumulates cumulative figures cleanly across months (Oct -> Nov -> Dec)", () => {
    const octInput = createEmptyMprInput();
    octInput.financial.cash.training = { target: 300, duringMonth: 100 };
    octInput.training.shortTermTrainees = { target: 500, duringMonth: 100 };
    octInput.training.socialCategory = { gen: 100, sc: 0, st: 0, obc: 0, min: 0 };
    octInput.nsqf.nsqfDuringMonth = 100;
    octInput.placement.certified.nsqf = 100;

    const octCalc = calculateMpr(octInput);
    expect(octCalc.financial.cash.training.cumulative).toBe(100);

    const novInput = createEmptyMprInput();
    novInput.financial.cash.training = { target: 300, duringMonth: 25 };
    novInput.training.shortTermTrainees = { target: 500, duringMonth: 25 };
    novInput.training.socialCategory = { gen: 25, sc: 0, st: 0, obc: 0, min: 0 };
    novInput.nsqf.nsqfDuringMonth = 25;
    novInput.placement.certified.nsqf = 25;

    const novCalc = calculateMpr(novInput, extractClosingAsOpeningBalances(octCalc));
    expect(novCalc.financial.cash.training.cumulative).toBe(125);
    expect(novCalc.training.totalTrainees.cumulative).toBe(125);
    expect(novCalc.training.socialCategory.cumulative.total).toBe(125);
    expect(novCalc.placement.certified.nsqf.cumulative).toBe(125);

    const decInput = createEmptyMprInput();
    decInput.financial.cash.training = { target: 300, duringMonth: 30 };
    const decCalc = calculateMpr(decInput, extractClosingAsOpeningBalances(novCalc));
    expect(decCalc.financial.cash.training.cumulative).toBe(155);
  });

  it("includes Long Term trainees in Total Trainees and sums all 10 Education fields", () => {
    const input = createEmptyMprInput();
    input.training.longTermCourses[0] = {
      slNo: 1,
      programName: "Diploma in Tool & Die",
      target: 30,
      duringMonth: 10,
    };
    input.training.shortTermTrainees = { target: 100, duringMonth: 20 };
    input.training.othersTrainees = { target: 100, duringMonth: 5 };
    input.training.education.pgNonTechPursuing = 3;
    input.training.education.pgTechPursuing = 2;
    input.training.education.phdMphil = 1;
    input.training.education.hsc10th = 29;

    const calc = calculateMpr(input);
    expect(calc.training.totalTrainees.duringMonth).toBe(35);
    expect(calc.training.education.duringMonth.total).toBe(35);
  });

  it("computes Budget utilization cumulative and balance accurately", () => {
    const opening = createEmptyOpeningBalances();
    opening.budget.carryForwardUtilization = 10.25;
    opening.budget.giaReleasedUtilization = 20.5;

    const input = createEmptyMprInput();
    input.budget.carryForward = { amount: 25, utilizationDuringMonth: 2.25 };
    input.budget.giaReleased = { amount: 50, utilizationDuringMonth: 4.5 };

    const calc = calculateMpr(input, opening);
    expect(calc.budget.carryForward.utilizationCumulative).toBe(12.5);
    expect(calc.budget.carryForward.balance).toBe(12.5);
    expect(calc.budget.giaReleased.utilizationCumulative).toBe(25);
    expect(calc.budget.giaReleased.balance).toBe(25);
    expect(calc.budget.total.amount).toBe(75);
    expect(calc.budget.total.utilizationCumulative).toBe(37.5);
    expect(calc.budget.total.balance).toBe(37.5);
  });

  it("flags bifurcation mismatches on strict completion validation", () => {
    const input = createEmptyMprInput();
    input.training.shortTermTrainees = { target: 50, duringMonth: 10 };
    input.training.socialCategory.gen = 8; // mismatch: 8 != 10

    const calc = calculateMpr(input);
    const result = validateMprBusinessRules(input, calc, {
      month: 5,
      hasPreviousMonthReport: true,
      isFirstReportInFy: false,
      strictCompletion: true,
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.some((e) => e.code.includes("RECONCILE_DURING_TRAINING.SOCIALCATEGORY"))).toBe(
      true
    );
  });
});
