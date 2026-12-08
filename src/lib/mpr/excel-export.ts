import path from "path";
import ExcelJS from "exceljs";
import { getMonthName, PLACEMENT_CATEGORIES } from "./constants";
import type { MprCalculatedData, MprInputData } from "./types";

function setFormula(
  ws: ExcelJS.Worksheet,
  address: string,
  formula: string,
  result: number,
  numFmt?: string
) {
  const cell = ws.getCell(address);
  cell.value = { formula, result };
  if (numFmt) {
    cell.numFmt = numFmt;
  }
}

function setNumber(
  ws: ExcelJS.Worksheet,
  address: string,
  value: number | null,
  numFmt?: string
) {
  const cell = ws.getCell(address);
  cell.value = value;
  if (numFmt) {
    cell.numFmt = numFmt;
  }
}

function setPercentCell(
  ws: ExcelJS.Worksheet,
  address: string,
  cumCell: string,
  targetCell: string,
  percentValue: number | null,
  targetValue: number
) {
  const cell = ws.getCell(address);
  cell.numFmt = "0.00%";
  if (targetValue > 0 && percentValue !== null) {
    // Excel % format multiplies stored decimal by 100
    cell.value = {
      formula: `IF(${targetCell}>0,${cumCell}/${targetCell},"")`,
      result: Number((percentValue / 100).toFixed(4)),
    };
  } else {
    cell.value = null;
  }
}

function estimateRowHeight(text: string, minHeight: number): number {
  if (!text) return minHeight;
  const lines = text.split(/\r?\n/);
  let totalWrappedLines = 0;
  for (const line of lines) {
    totalWrappedLines += Math.max(1, Math.ceil(line.length / 95));
  }
  return Math.max(minHeight, totalWrappedLines * 15 + 10);
}

export async function generateMprExcelBuffer(params: {
  month: number;
  year: number;
  input: MprInputData;
  calculated: MprCalculatedData;
  templatePath?: string;
}): Promise<Buffer> {
  const { month, year, input, calculated } = params;
  const resolvedTemplate =
    params.templatePath ?? path.join(process.cwd(), "templates", "mpr-template.xlsx");

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(resolvedTemplate);

  const ws = wb.worksheets[0];
  if (!ws) {
    throw new Error("Template worksheet not found in mpr-template.xlsx");
  }

  // 1. Header & Spelling / Section Label Cleanups (preserving layout & merges)
  ws.getCell("A2").value = `Monthly Progress Report of ${getMonthName(month)} ${year}`;
  ws.getCell("A3").value = "Financial Cash basis / Accrual basis";
  ws.getCell("A5").value = "A";
  // Remove duplicated 'C' at A94 (Section C is Training at A45; Budget has no separate section letter)
  ws.getCell("A94").value = null;

  // Fix spelling mistakes in labels while keeping exact column/merge positions
  ws.getCell("F72").value = "ITI Pursuing";
  ws.getCell("G72").value = "Diploma & Pursuing";
  ws.getCell("H72").value = "Graduate (Non-Tech) & Pursuing";
  ws.getCell("I72").value = "Graduate (Tech) & Pursuing";
  ws.getCell("F74").value = "ITI Pursuing";
  ws.getCell("G74").value = "Diploma & Pursuing";
  ws.getCell("H74").value = "Graduate (Non-Tech) & Pursuing";
  ws.getCell("I74").value = "Graduate (Tech) & Pursuing";
  ws.getCell("C77").value = "Post Graduate (Non-Tech) & Pursuing";
  ws.getCell("D77").value = "Post Graduate (Tech) & Pursuing";
  ws.getCell("C79").value = "Post Graduate (Non-Tech) & Pursuing";
  ws.getCell("D79").value = "Post Graduate (Tech) & Pursuing";
  ws.getCell("B104").value = "Significant achievements, if any, including new initiatives taken";

  // 2. Section A: Financial Progress (Cash rows 5-12, Accrual rows 13-20)
  const writeFinancialBlock = (
    baseRow: number,
    data: MprCalculatedData["financial"]["cash"]
  ) => {
    const rTrain = baseRow;
    const rProd = baseRow + 1;
    const rTool = baseRow + 2;
    const rJob = baseRow + 3;
    const rCons = baseRow + 4;
    const rMisc = baseRow + 5;
    const rTest = baseRow + 6;
    const rTotal = baseRow + 7;

    const writeLeaf = (row: number, item: MprCalculatedData["financial"]["cash"]["training"]) => {
      setNumber(ws, `E${row}`, item.target > 0 ? item.target : null, "0.00");
      setNumber(ws, `F${row}`, item.duringMonth, "0.00");
      setNumber(ws, `G${row}`, item.cumulative, "0.00");
      setPercentCell(ws, `H${row}`, `G${row}`, `E${row}`, item.percentTarget, item.target);
    };

    writeLeaf(rTrain, data.training);
    writeLeaf(rTool, data.tooling);
    writeLeaf(rJob, data.otherJobWork);
    writeLeaf(rCons, data.consultancy);
    writeLeaf(rMisc, data.misc);
    writeLeaf(rTest, data.testing);

    // Production parent aggregates Tooling + Other Job Work without double-counting
    setNumber(
      ws,
      `E${rProd}`,
      data.production.target > 0 ? data.production.target : null,
      "0.00"
    );
    setFormula(
      ws,
      `F${rProd}`,
      `F${rTool}+F${rJob}`,
      data.production.duringMonth,
      "0.00"
    );
    setFormula(
      ws,
      `G${rProd}`,
      `G${rTool}+G${rJob}`,
      data.production.cumulative,
      "0.00"
    );
    setPercentCell(
      ws,
      `H${rProd}`,
      `G${rProd}`,
      `E${rProd}`,
      data.production.percentTarget,
      data.production.target
    );

    // Total Income sums Training + Production + Consultancy + Misc + Testing
    setFormula(
      ws,
      `E${rTotal}`,
      `SUM(E${rTrain},E${rProd},E${rCons},E${rMisc},E${rTest})`,
      data.totalIncome.target,
      "0.00"
    );
    setFormula(
      ws,
      `F${rTotal}`,
      `SUM(F${rTrain},F${rProd},F${rCons},F${rMisc},F${rTest})`,
      data.totalIncome.duringMonth,
      "0.00"
    );
    setFormula(
      ws,
      `G${rTotal}`,
      `SUM(G${rTrain},G${rProd},G${rCons},G${rMisc},G${rTest})`,
      data.totalIncome.cumulative,
      "0.00"
    );
    setPercentCell(
      ws,
      `H${rTotal}`,
      `G${rTotal}`,
      `E${rTotal}`,
      data.totalIncome.percentTarget,
      data.totalIncome.target
    );
  };

  writeFinancialBlock(5, calculated.financial.cash);
  writeFinancialBlock(13, calculated.financial.accrual);

  // Revenue Expenditure (Rows 21-22)
  setNumber(
    ws,
    "E21",
    calculated.financial.cash.expenditure.target > 0
      ? calculated.financial.cash.expenditure.target
      : null,
    "0.00"
  );
  setNumber(ws, "F21", calculated.financial.cash.expenditure.duringMonth, "0.00");
  setNumber(ws, "G21", calculated.financial.cash.expenditure.cumulative, "0.00");
  setPercentCell(
    ws,
    "H21",
    "G21",
    "E21",
    calculated.financial.cash.expenditure.percentTarget,
    calculated.financial.cash.expenditure.target
  );

  setNumber(
    ws,
    "E22",
    calculated.financial.accrual.expenditure.target > 0
      ? calculated.financial.accrual.expenditure.target
      : null,
    "0.00"
  );
  setNumber(ws, "F22", calculated.financial.accrual.expenditure.duringMonth, "0.00");
  setNumber(ws, "G22", calculated.financial.accrual.expenditure.cumulative, "0.00");
  setPercentCell(
    ws,
    "H22",
    "G22",
    "E22",
    calculated.financial.accrual.expenditure.percentTarget,
    calculated.financial.accrual.expenditure.target
  );

  // Excess of income over expenditure (Rows 23-24)
  setFormula(ws, "F23", "F12-F21", calculated.financial.cash.excessIncome.duringMonth, "0.00");
  setFormula(ws, "G23", "G12-G21", calculated.financial.cash.excessIncome.cumulative, "0.00");
  setFormula(ws, "F24", "F20-F22", calculated.financial.accrual.excessIncome.duringMonth, "0.00");
  setFormula(ws, "G24", "G20-G22", calculated.financial.accrual.excessIncome.cumulative, "0.00");

  // %age recovery (Rows 25-26)
  setFormula(
    ws,
    "F25",
    "IF(F21>0,(F12/F21)*100,0)",
    calculated.financial.cash.percentRecovery.duringMonth ?? 0,
    "0.00"
  );
  setFormula(
    ws,
    "G25",
    "IF(G21>0,(G12/G21)*100,0)",
    calculated.financial.cash.percentRecovery.cumulative ?? 0,
    "0.00"
  );
  setFormula(
    ws,
    "F26",
    "IF(F22>0,(F20/F22)*100,0)",
    calculated.financial.accrual.percentRecovery.duringMonth ?? 0,
    "0.00"
  );
  setFormula(
    ws,
    "G26",
    "IF(G22>0,(G20/G22)*100,0)",
    calculated.financial.accrual.percentRecovery.cumulative ?? 0,
    "0.00"
  );

  // 3. Section B: Physical Progress (Rows 30-44)
  const writePhysicalNosRow = (
    row: number,
    item: MprCalculatedData["physical"]["toolingMsmeNos"]
  ) => {
    setNumber(ws, `E${row}`, item.target > 0 ? item.target : null, "0");
    setNumber(ws, `F${row}`, item.duringMonth, "0");
    setNumber(ws, `G${row}`, item.cumulative, "0");
    setPercentCell(ws, `H${row}`, `G${row}`, `E${row}`, item.percentTarget, item.target);
  };

  const writePhysicalValRow = (
    row: number,
    item: MprCalculatedData["physical"]["toolingMsmeValue"]
  ) => {
    setNumber(ws, `F${row}`, item.duringMonth, "0.00");
    setNumber(ws, `G${row}`, item.cumulative, "0.00");
  };

  writePhysicalNosRow(30, calculated.physical.toolingMsmeNos);
  writePhysicalValRow(31, calculated.physical.toolingMsmeValue);
  writePhysicalNosRow(32, calculated.physical.toolingOthersNos);
  writePhysicalValRow(33, calculated.physical.toolingOthersValue);
  writePhysicalNosRow(35, calculated.physical.jobWorkMsmeNos);
  writePhysicalValRow(36, calculated.physical.jobWorkMsmeValue);
  writePhysicalNosRow(37, calculated.physical.jobWorkOthersNos);
  writePhysicalValRow(38, calculated.physical.jobWorkOthersValue);
  writePhysicalNosRow(40, calculated.physical.consultancyMsmeNos);
  writePhysicalNosRow(41, calculated.physical.consultancyOthersNos);
  writePhysicalNosRow(42, calculated.physical.anyOthersNos);

  setNumber(
    ws,
    "E43",
    calculated.physical.totalNos.target > 0 ? calculated.physical.totalNos.target : null,
    "0"
  );
  setFormula(
    ws,
    "F43",
    "SUM(F30,F32,F35,F37,F40,F41,F42)",
    calculated.physical.totalNos.duringMonth,
    "0"
  );
  setFormula(
    ws,
    "G43",
    "SUM(G30,G32,G35,G37,G40,G41,G42)",
    calculated.physical.totalNos.cumulative,
    "0"
  );
  setPercentCell(
    ws,
    "H43",
    "G43",
    "E43",
    calculated.physical.totalNos.percentTarget,
    calculated.physical.totalNos.target
  );

  setFormula(ws, "F44", "SUM(F31,F33,F36,F38)", calculated.physical.totalValue.duringMonth, "0.00");
  setFormula(ws, "G44", "SUM(G31,G33,G36,G38)", calculated.physical.totalValue.cumulative, "0.00");

  // 4. Section C: Training Activities (Rows 49-90)
  for (let i = 0; i < 3; i++) {
    const r = 49 + i;
    const course = calculated.training.longTermCourses[i];
    ws.getCell(`B${r}`).value = course.slNo;
    ws.getCell(`C${r}`).value = course.programName || null;
    setNumber(ws, `D${r}`, course.target > 0 ? course.target : null, "0");
    setNumber(ws, `E${r}`, course.duringMonth, "0");
    setNumber(ws, `F${r}`, course.cumulative, "0");
    setPercentCell(ws, `H${r}`, `F${r}`, `D${r}`, course.percentTarget, course.target);
  }

  setFormula(ws, "D52", "SUM(D49:D51)", calculated.training.longTermTotal.target, "0");
  setFormula(ws, "E52", "SUM(E49:E51)", calculated.training.longTermTotal.duringMonth, "0");
  setFormula(ws, "F52", "SUM(F49:F51)", calculated.training.longTermTotal.cumulative, "0");
  setPercentCell(
    ws,
    "H52",
    "F52",
    "D52",
    calculated.training.longTermTotal.percentTarget,
    calculated.training.longTermTotal.target
  );

  const writeTrainingLine = (
    row: number,
    item: MprCalculatedData["training"]["shortTermCourses"]
  ) => {
    setNumber(ws, `D${row}`, item.target > 0 ? item.target : null, "0");
    setNumber(ws, `E${row}`, item.duringMonth, "0");
    setNumber(ws, `F${row}`, item.cumulative, "0");
    setPercentCell(ws, `H${row}`, `F${row}`, `D${row}`, item.percentTarget, item.target);
  };

  writeTrainingLine(54, calculated.training.shortTermCourses);
  writeTrainingLine(55, calculated.training.shortTermTrainees);
  writeTrainingLine(56, calculated.training.othersTrainees);

  setNumber(
    ws,
    "D57",
    calculated.training.totalCourses.target > 0 ? calculated.training.totalCourses.target : null,
    "0"
  );
  setNumber(ws, "E57", calculated.training.totalCourses.duringMonth, "0");
  setNumber(ws, "F57", calculated.training.totalCourses.cumulative, "0");
  setPercentCell(
    ws,
    "H57",
    "F57",
    "D57",
    calculated.training.totalCourses.percentTarget,
    calculated.training.totalCourses.target
  );

  setNumber(
    ws,
    "D58",
    calculated.training.totalTrainees.target > 0 ? calculated.training.totalTrainees.target : null,
    "0"
  );
  // Includes Long Term + Short Term + Others
  setFormula(ws, "E58", "E52+E55+E56", calculated.training.totalTrainees.duringMonth, "0");
  setFormula(ws, "F58", "F52+F55+F56", calculated.training.totalTrainees.cumulative, "0");
  setPercentCell(
    ws,
    "H58",
    "F58",
    "D58",
    calculated.training.totalTrainees.percentTarget,
    calculated.training.totalTrainees.target
  );

  writeTrainingLine(59, calculated.training.seminarsCount);
  writeTrainingLine(60, calculated.training.seminarsParticipants);

  // Bifurcation: Social Category (Rows 63 & 65)
  const writeSocialRow = (
    row: number,
    data: MprCalculatedData["training"]["socialCategory"]["duringMonth"]
  ) => {
    setNumber(ws, `C${row}`, data.gen, "0");
    setNumber(ws, `D${row}`, data.sc, "0");
    setNumber(ws, `E${row}`, data.st, "0");
    setNumber(ws, `F${row}`, data.obc, "0");
    setNumber(ws, `G${row}`, data.min, "0");
    setFormula(ws, `H${row}`, `SUM(C${row}:G${row})`, data.total, "0");
  };
  writeSocialRow(63, calculated.training.socialCategory.duringMonth);
  writeSocialRow(65, calculated.training.socialCategory.cumulative);

  // Bifurcation: Gender (Rows 68 & 70)
  const writeGenderRow = (
    row: number,
    data: MprCalculatedData["training"]["gender"]["duringMonth"]
  ) => {
    setNumber(ws, `E${row}`, data.men, "0");
    setNumber(ws, `F${row}`, data.women, "0");
    setNumber(ws, `G${row}`, data.transgender, "0");
    setFormula(ws, `H${row}`, `SUM(E${row}:G${row})`, data.total, "0");
  };
  writeGenderRow(68, calculated.training.gender.duringMonth);
  writeGenderRow(70, calculated.training.gender.cumulative);

  // Bifurcation: Education (Rows 73/78 & 75/80)
  const writeEduRows = (
    row1: number,
    row2: number,
    data: MprCalculatedData["training"]["education"]["duringMonth"]
  ) => {
    setNumber(ws, `C${row1}`, data.below10th, "0");
    setNumber(ws, `D${row1}`, data.hsc10th, "0");
    setNumber(ws, `E${row1}`, data.intermediate12th, "0");
    setNumber(ws, `F${row1}`, data.itiPursuing, "0");
    setNumber(ws, `G${row1}`, data.diplomaPursuing, "0");
    setNumber(ws, `H${row1}`, data.graduateNonTechPursuing, "0");
    setNumber(ws, `I${row1}`, data.graduateTechPursuing, "0");
    setNumber(ws, `C${row2}`, data.pgNonTechPursuing, "0");
    setNumber(ws, `D${row2}`, data.pgTechPursuing, "0");
    setNumber(ws, `E${row2}`, data.phdMphil, "0");
    setFormula(
      ws,
      `H${row2}`,
      `SUM(C${row1}:I${row1})+C${row2}+D${row2}+E${row2}`,
      data.total,
      "0"
    );
  };
  writeEduRows(73, 78, calculated.training.education.duringMonth);
  writeEduRows(75, 80, calculated.training.education.cumulative);

  // Bifurcation: Age (Rows 83 & 85)
  const writeAgeRow = (
    row: number,
    data: MprCalculatedData["training"]["age"]["duringMonth"]
  ) => {
    setNumber(ws, `D${row}`, data.age15to20, "0");
    setNumber(ws, `E${row}`, data.age21to25, "0");
    setNumber(ws, `F${row}`, data.age26to30, "0");
    setNumber(ws, `G${row}`, data.age31to40, "0");
    setNumber(ws, `H${row}`, data.above40, "0");
    setFormula(ws, `I${row}`, `SUM(D${row}:H${row})`, data.total, "0");
  };
  writeAgeRow(83, calculated.training.age.duringMonth);
  writeAgeRow(85, calculated.training.age.cumulative);

  // Bifurcation: PH (Rows 88 & 90)
  setNumber(ws, "H88", calculated.training.ph.duringMonth, "0");
  setNumber(ws, "H90", calculated.training.ph.cumulative, "0");

  // 5. Budget Details (Rows 94-96)
  setNumber(ws, "E94", calculated.budget.carryForward.amount, "0.00");
  setNumber(ws, "F94", calculated.budget.carryForward.utilizationDuringMonth, "0.00");
  setNumber(ws, "G94", calculated.budget.carryForward.utilizationCumulative, "0.00");
  setFormula(ws, "H94", "E94-G94", calculated.budget.carryForward.balance, "0.00");

  setNumber(ws, "E95", calculated.budget.giaReleased.amount, "0.00");
  setNumber(ws, "F95", calculated.budget.giaReleased.utilizationDuringMonth, "0.00");
  setNumber(ws, "G95", calculated.budget.giaReleased.utilizationCumulative, "0.00");
  setFormula(ws, "H95", "E95-G95", calculated.budget.giaReleased.balance, "0.00");

  setFormula(ws, "E96", "E94+E95", calculated.budget.total.amount, "0.00");
  setFormula(ws, "F96", "F94+F95", calculated.budget.total.utilizationDuringMonth, "0.00");
  setFormula(ws, "G96", "G94+G95", calculated.budget.total.utilizationCumulative, "0.00");
  setFormula(ws, "H96", "E96-G96", calculated.budget.total.balance, "0.00");

  // 6. Section D: Staff Strength (Rows 98-99)
  setNumber(ws, "E98", calculated.staff.sanctioned.groupA, "0");
  setNumber(ws, "F98", calculated.staff.sanctioned.groupB, "0");
  setNumber(ws, "G98", calculated.staff.sanctioned.groupC, "0");
  setNumber(ws, "H98", calculated.staff.sanctioned.groupD, "0");

  setNumber(ws, "E99", calculated.staff.inPosition.groupA, "0");
  setNumber(ws, "F99", calculated.staff.inPosition.groupB, "0");
  setNumber(ws, "G99", calculated.staff.inPosition.groupC, "0");
  setNumber(ws, "H99", calculated.staff.inPosition.groupD, "0");

  // 7. Section E: Machine Procured (Row 100)
  setNumber(ws, "E100", calculated.machine.duringMonth, "0");
  setNumber(ws, "G100", calculated.machine.cumulative, "0");
  ws.getCell("H100").value = null;

  // 8. Sections F-I: Text Sections (Rows 101-106)
  ws.getCell("C101").value = input.textSections.visits || "";
  ws.getCell("C104").value = input.textSections.achievements || "";
  ws.getCell("C105").value = input.textSections.shortfalls || "";
  ws.getCell("C106").value = input.textSections.promotionalActivities || "";

  ws.getRow(104).height = estimateRowHeight(input.textSections.achievements, 90);
  ws.getRow(105).height = estimateRowHeight(input.textSections.shortfalls, 48);
  ws.getRow(106).height = estimateRowHeight(input.textSections.promotionalActivities, 42);

  // 9. NSQF Section (Rows 109-112)
  setNumber(ws, "E109", calculated.nsqf.nsqf.duringMonth, "0");
  setNumber(ws, "G109", calculated.nsqf.nsqf.cumulative, "0");
  setNumber(ws, "E110", calculated.nsqf.nsqfExempted.duringMonth, "0");
  setNumber(ws, "G110", calculated.nsqf.nsqfExempted.cumulative, "0");
  setNumber(ws, "E111", calculated.nsqf.nonNsqf.duringMonth, "0");
  setNumber(ws, "G111", calculated.nsqf.nonNsqf.cumulative, "0");
  setFormula(ws, "E112", "SUM(E109:E111)", calculated.nsqf.total.duringMonth, "0");
  setFormula(ws, "G112", "SUM(G109:G111)", calculated.nsqf.total.cumulative, "0");

  // 10. Placement Section (Rows 116-123)
  PLACEMENT_CATEGORIES.forEach((cat, idx) => {
    const r = 116 + idx;
    const rowData = calculated.placement[cat.key];
    setNumber(ws, `C${r}`, rowData.nsqf.duringMonth, "0");
    setNumber(ws, `D${r}`, rowData.nsqf.cumulative, "0");
    setNumber(ws, `E${r}`, rowData.nsqfExempted.duringMonth, "0");
    setNumber(ws, `F${r}`, rowData.nsqfExempted.cumulative, "0");
    setNumber(ws, `G${r}`, rowData.nonNsqf.duringMonth, "0");
    setNumber(ws, `H${r}`, rowData.nonNsqf.cumulative, "0");
  });

  // 11. Remove temporary helper/scratch columns (Columns J through U)
  for (let r = 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    for (let c = 10; c <= Math.max(ws.columnCount, 22); c++) {
      row.getCell(c).value = null;
    }
  }

  const output = await wb.xlsx.writeBuffer();
  return Buffer.from(output);
}
