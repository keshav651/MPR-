import type { Prisma, ReportStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateMpr, extractClosingAsOpeningBalances } from "./calculator";
import {
  createEmptyOpeningBalances,
  getFinancialYear,
  getPreviousReportingPeriod,
  getSubsequentPeriodsInSameFY,
  isFinancialYearStart,
} from "./constants";
import { validateMprBusinessRules } from "./schemas";
import type {
  MprCalculatedData,
  MprInputData,
  MprOpeningBalances,
  MprValidationResult,
  ValidationIssue,
} from "./types";

export interface ReportRecordDTO {
  id: string;
  month: number;
  year: number;
  financialYear: string;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
  inputData: MprInputData;
  openingBalances: MprOpeningBalances;
  calculatedData: MprCalculatedData;
  warnings: ValidationIssue[];
  hasPreviousMonthReport: boolean;
}

export function extractInputFromReportData(data: {
  financialData: Prisma.JsonValue;
  physicalData: Prisma.JsonValue;
  trainingData: Prisma.JsonValue;
  budgetData: Prisma.JsonValue;
  staffData: Prisma.JsonValue;
  machineData: Prisma.JsonValue;
  textSections: Prisma.JsonValue;
  nsqfData: Prisma.JsonValue;
  placementData: Prisma.JsonValue;
}): MprInputData {
  return {
    financial: data.financialData as unknown as MprInputData["financial"],
    physical: data.physicalData as unknown as MprInputData["physical"],
    training: data.trainingData as unknown as MprInputData["training"],
    budget: data.budgetData as unknown as MprInputData["budget"],
    staff: data.staffData as unknown as MprInputData["staff"],
    machine: data.machineData as unknown as MprInputData["machine"],
    textSections: data.textSections as unknown as MprInputData["textSections"],
    nsqf: data.nsqfData as unknown as MprInputData["nsqf"],
    placement: data.placementData as unknown as MprInputData["placement"],
  };
}

/**
 * Resolves the opening balances for a given (month, year) within the same Financial Year.
 * - April always starts at zero (financial year reset).
 * - Other months automatically pull the previous month's closing cumulative figures if present.
 */
export async function resolveOpeningBalancesForPeriod(
  month: number,
  year: number,
  tx: Prisma.TransactionClient = prisma
): Promise<{
  openingBalances: MprOpeningBalances;
  hasPreviousMonthReport: boolean;
  previousPeriod: { month: number; year: number } | null;
}> {
  if (isFinancialYearStart(month)) {
    return {
      openingBalances: createEmptyOpeningBalances(),
      hasPreviousMonthReport: true,
      previousPeriod: null,
    };
  }

  const prevPeriod = getPreviousReportingPeriod(month, year);
  if (!prevPeriod) {
    return {
      openingBalances: createEmptyOpeningBalances(),
      hasPreviousMonthReport: true,
      previousPeriod: null,
    };
  }

  const prevReport = await tx.report.findUnique({
    where: {
      month_year: {
        month: prevPeriod.month,
        year: prevPeriod.year,
      },
    },
    include: { data: true },
  });

  if (prevReport?.data) {
    const prevCalc = prevReport.data.calculatedData as unknown as MprCalculatedData;
    return {
      openingBalances: extractClosingAsOpeningBalances(prevCalc),
      hasPreviousMonthReport: true,
      previousPeriod: { month: prevPeriod.month, year: prevPeriod.year },
    };
  }

  return {
    openingBalances: createEmptyOpeningBalances(),
    hasPreviousMonthReport: false,
    previousPeriod: { month: prevPeriod.month, year: prevPeriod.year },
  };
}

export async function getReportById(id: string): Promise<ReportRecordDTO | null> {
  const report = await prisma.report.findUnique({
    where: { id },
    include: { data: true },
  });

  if (!report || !report.data) {
    return null;
  }

  const prevInfo = await resolveOpeningBalancesForPeriod(report.month, report.year);
  const inputData = extractInputFromReportData(report.data);
  const openingBalances = prevInfo.hasPreviousMonthReport
    ? prevInfo.openingBalances
    : (report.data.openingBalances as unknown as MprOpeningBalances);

  // Recompute via centralized engine so displayed figures always reflect latest formulas
  const calculatedData = calculateMpr(inputData, openingBalances);
  const validation = validateMprBusinessRules(inputData, calculatedData, {
    month: report.month,
    hasPreviousMonthReport: prevInfo.hasPreviousMonthReport,
    isFirstReportInFy: isFinancialYearStart(report.month),
    strictCompletion: false,
  });

  return {
    id: report.id,
    month: report.month,
    year: report.year,
    financialYear: report.financialYear,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
    inputData,
    openingBalances,
    calculatedData,
    warnings: validation.warnings,
    hasPreviousMonthReport: prevInfo.hasPreviousMonthReport,
  };
}

export interface SaveReportResult {
  report: ReportRecordDTO;
  validation: MprValidationResult;
  recalculatedSubsequent: Array<{ id: string; month: number; year: number }>;
}

export async function saveReportTransaction(params: {
  reportId?: string;
  month: number;
  year: number;
  status: ReportStatus;
  inputData: MprInputData;
  manualOpeningBalances?: MprOpeningBalances;
}): Promise<SaveReportResult> {
  const { reportId, month, year, status, inputData, manualOpeningBalances } = params;
  const financialYear = getFinancialYear(month, year);

  return prisma.$transaction(async (tx) => {
    // Check duplicate period if creating a new report
    const existingForPeriod = await tx.report.findUnique({
      where: { month_year: { month, year } },
      include: { data: true },
    });

    if (!reportId && existingForPeriod) {
      throw new Error(
        `DUPLICATE_PERIOD:A report for ${month}/${year} already exists.`
      );
    }

    if (reportId && existingForPeriod && existingForPeriod.id !== reportId) {
      throw new Error(
        `DUPLICATE_PERIOD:Another report already exists for ${month}/${year}.`
      );
    }

    if (reportId) {
      const current = await tx.report.findUnique({ where: { id: reportId } });
      if (!current) {
        throw new Error("NOT_FOUND:Report not found.");
      }
      if (current.status === "COMPLETED" && status === "COMPLETED") {
        // Require explicit reopen before editing a completed report
        throw new Error(
          "LOCKED_COMPLETED:Completed reports must be reopened before editing."
        );
      }
    }

    // Resolve opening balances:
    // - April always resets to zero.
    // - If previous month in FY exists, ALWAYS use previous month closing values.
    // - If previous month in FY does not exist, use user-provided opening balances (or zero).
    const resolvedPrev = await resolveOpeningBalancesForPeriod(month, year, tx);
    const effectiveOpeningBalances: MprOpeningBalances = isFinancialYearStart(month)
      ? createEmptyOpeningBalances()
      : resolvedPrev.hasPreviousMonthReport
        ? resolvedPrev.openingBalances
        : (manualOpeningBalances ?? createEmptyOpeningBalances());

    const calculatedData = calculateMpr(inputData, effectiveOpeningBalances);
    const validation = validateMprBusinessRules(inputData, calculatedData, {
      month,
      hasPreviousMonthReport: resolvedPrev.hasPreviousMonthReport,
      isFirstReportInFy: isFinancialYearStart(month),
      strictCompletion: status === "COMPLETED",
    });

    if (status === "COMPLETED" && !validation.isValid) {
      throw new Error(
        `VALIDATION_FAILED:${validation.errors.map((e) => e.message).join(" | ")}`
      );
    }

    const reportPayload = {
      openingBalances: effectiveOpeningBalances as unknown as Prisma.InputJsonValue,
      financialData: inputData.financial as unknown as Prisma.InputJsonValue,
      physicalData: inputData.physical as unknown as Prisma.InputJsonValue,
      trainingData: inputData.training as unknown as Prisma.InputJsonValue,
      budgetData: inputData.budget as unknown as Prisma.InputJsonValue,
      staffData: inputData.staff as unknown as Prisma.InputJsonValue,
      machineData: inputData.machine as unknown as Prisma.InputJsonValue,
      textSections: inputData.textSections as unknown as Prisma.InputJsonValue,
      nsqfData: inputData.nsqf as unknown as Prisma.InputJsonValue,
      placementData: inputData.placement as unknown as Prisma.InputJsonValue,
      calculatedData: calculatedData as unknown as Prisma.InputJsonValue,
      warnings: validation.warnings as unknown as Prisma.InputJsonValue,
    };

    const saved = reportId
      ? await tx.report.update({
          where: { id: reportId },
          data: {
            month,
            year,
            financialYear,
            status,
            data: {
              upsert: {
                create: reportPayload,
                update: reportPayload,
              },
            },
          },
          include: { data: true },
        })
      : await tx.report.create({
          data: {
            month,
            year,
            financialYear,
            status,
            data: {
              create: reportPayload,
            },
          },
          include: { data: true },
        });

    // Cascade recalculate subsequent reports in the SAME financial year
    // so editing an earlier month never silently leaves downstream cumulatives stale.
    const recalculatedSubsequent: Array<{ id: string; month: number; year: number }> = [];
    const subsequentPeriods = getSubsequentPeriodsInSameFY(month, year);
    let rollingClosing = extractClosingAsOpeningBalances(calculatedData);

    for (const period of subsequentPeriods) {
      const nextReport = await tx.report.findUnique({
        where: { month_year: { month: period.month, year: period.year } },
        include: { data: true },
      });

      if (!nextReport || !nextReport.data) {
        // Stop contiguous cascade if there is a gap month
        break;
      }

      const nextInput = extractInputFromReportData(nextReport.data);
      const nextCalc = calculateMpr(nextInput, rollingClosing);
      const nextValidation = validateMprBusinessRules(nextInput, nextCalc, {
        month: nextReport.month,
        hasPreviousMonthReport: true,
        isFirstReportInFy: false,
        strictCompletion: false,
      });

      await tx.reportData.update({
        where: { reportId: nextReport.id },
        data: {
          openingBalances: rollingClosing as unknown as Prisma.InputJsonValue,
          calculatedData: nextCalc as unknown as Prisma.InputJsonValue,
          warnings: nextValidation.warnings as unknown as Prisma.InputJsonValue,
        },
      });

      recalculatedSubsequent.push({
        id: nextReport.id,
        month: nextReport.month,
        year: nextReport.year,
      });

      rollingClosing = extractClosingAsOpeningBalances(nextCalc);
    }

    return {
      report: {
        id: saved.id,
        month: saved.month,
        year: saved.year,
        financialYear: saved.financialYear,
        status: saved.status,
        createdAt: saved.createdAt.toISOString(),
        updatedAt: saved.updatedAt.toISOString(),
        inputData,
        openingBalances: effectiveOpeningBalances,
        calculatedData,
        warnings: validation.warnings,
        hasPreviousMonthReport: resolvedPrev.hasPreviousMonthReport,
      },
      validation,
      recalculatedSubsequent,
    };
  });
}
