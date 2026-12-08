import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFinancialYear, isFinancialYearStart } from "@/lib/mpr/constants";
import { resolveOpeningBalancesForPeriod } from "@/lib/mpr/report-service";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const month = Number(searchParams.get("month"));
  const year = Number(searchParams.get("year"));

  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000) {
    return NextResponse.json({ error: "Invalid month or year" }, { status: 400 });
  }

  const existing = await prisma.report.findUnique({
    where: { month_year: { month, year } },
    select: { id: true, status: true },
  });

  const resolved = await resolveOpeningBalancesForPeriod(month, year);

  return NextResponse.json({
    month,
    year,
    financialYear: getFinancialYear(month, year),
    isFinancialYearStart: isFinancialYearStart(month),
    existingReportId: existing?.id ?? null,
    existingReportStatus: existing?.status ?? null,
    hasPreviousMonthReport: resolved.hasPreviousMonthReport,
    previousPeriod: resolved.previousPeriod,
    openingBalances: resolved.openingBalances,
  });
}
