import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { calculateMpr } from "@/lib/mpr/calculator";
import { createEmptyMprInput, createEmptyOpeningBalances } from "@/lib/mpr/constants";
import { generateMprExcelBuffer } from "@/lib/mpr/excel-export";

describe("Excel Export (Template Preservation)", () => {
  it("preserves original layout, merges, populates calculated values, and strips scratch columns", async () => {
    const opening = createEmptyOpeningBalances();
    opening.financial.cash.training = 60.64;
    opening.financial.cash.otherJobWork = 7.23;
    opening.financial.cash.misc = 3.53;
    opening.financial.cash.expenditure = 154.7;

    const input = createEmptyMprInput();
    input.financial.cash.training = { target: 300, duringMonth: 6.9 };
    input.financial.cash.productionTarget = 50;
    input.financial.cash.otherJobWork = { target: 0, duringMonth: 0.89 };
    input.financial.cash.misc = { target: 0, duringMonth: 0.2 };
    input.financial.cash.expenditure = { target: 350, duringMonth: 26.09 };

    input.financial.accrual.training = { target: 300, duringMonth: 29.7 };
    input.financial.accrual.productionTarget = 50;
    input.financial.accrual.otherJobWork = { target: 0, duringMonth: 1.8 };
    input.financial.accrual.testing = { target: 0, duringMonth: 1.0 };
    input.financial.accrual.expenditure = { target: 350, duringMonth: 26.09 };

    input.physical.jobWorkMsmeNos = { target: 0, duringMonth: 12 };
    input.physical.jobWorkMsmeValue = 1.8;
    input.physical.totalTargetNos = 200;

    input.training.shortTermCourses = { target: 0, duringMonth: 18 };
    input.training.shortTermTrainees = { target: 0, duringMonth: 460 };
    input.training.othersCoursesDuringMonth = 14;
    input.training.othersTrainees = { target: 0, duringMonth: 700 };
    input.training.socialCategory = { gen: 892, sc: 100, st: 84, obc: 84, min: 0 };
    input.training.gender = { men: 1081, women: 79, transgender: 0 };
    input.training.education.hsc10th = 700;
    input.training.education.intermediate12th = 460;
    input.training.age = { age15to20: 0, age21to25: 760, age26to30: 400, age31to40: 0, above40: 0 };

    input.budget.carryForward = { amount: 25, utilizationDuringMonth: 5 };
    input.budget.giaReleased = { amount: 50, utilizationDuringMonth: 10 };

    input.staff.sanctioned = { groupA: 19, groupB: 35, groupC: 6, groupD: 0 };
    input.staff.inPosition = { groupA: 3, groupB: 2, groupC: 0, groupD: 0 };

    input.textSections.visits = "Visited GPPL Sitarganj";
    input.nsqf = { nsqfDuringMonth: 30, nsqfExemptedDuringMonth: 0, nonNsqfDuringMonth: 1130 };
    input.placement.certified = { nsqf: 30, nsqfExempted: 0, nonNsqf: 1130 };

    const calculated = calculateMpr(input, opening);
    const buffer = await generateMprExcelBuffer({
      month: 12,
      year: 2026,
      input,
      calculated,
    });

    const outWb = new ExcelJS.Workbook();
    await outWb.xlsx.load(buffer as unknown as ArrayBuffer);
    const ws = outWb.worksheets[0];

    expect(ws.name).toBe("MPR Template");
    expect(ws.getCell("A1").value).toBe("MSME-TC, Sitarganj");
    expect(ws.getCell("A2").value).toBe("Monthly Progress Report of December 2026");

    // Merged cells preserved
    expect(ws.getCell("A1").isMerged).toBe(true);
    expect(ws.getCell("C101").isMerged).toBe(true);

    // Cash total & corrected Excess Income (-18.10, NOT template's buggy -18.18)
    const f12 = ws.getCell("F12").value as { formula: string; result: number };
    expect(f12.result).toBe(7.99);
    const f23 = ws.getCell("F23").value as { formula: string; result: number };
    expect(f23.result).toBe(-18.1);

    // Accrual total includes Testing (29.7 + 1.8 + 1.0 = 32.5)
    const f20 = ws.getCell("F20").value as { formula: string; result: number };
    expect(f20.result).toBe(32.5);

    // Budget totals filled
    const h96 = ws.getCell("H96").value as { formula: string; result: number };
    expect(h96.result).toBe(60);

    // Scratch columns J..U cleared
    for (let r = 1; r <= 123; r++) {
      for (let c = 10; c <= 21; c++) {
        expect(ws.getRow(r).getCell(c).value).toBeNull();
      }
    }
  });
});
