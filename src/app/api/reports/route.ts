import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reportSavePayloadSchema } from "@/lib/mpr/schemas";
import { saveReportTransaction } from "@/lib/mpr/report-service";
import type { MprCalculatedData } from "@/lib/mpr/types";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const fy = searchParams.get("fy");
  const status = searchParams.get("status");

  const where: { financialYear?: string; status?: "DRAFT" | "COMPLETED" } = {};
  if (fy && fy !== "ALL") {
    where.financialYear = fy;
  }
  if (status === "DRAFT" || status === "COMPLETED") {
    where.status = status;
  }

  const reports = await prisma.report.findMany({
    where,
    include: {
      data: {
        select: {
          calculatedData: true,
          warnings: true,
        },
      },
    },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  const items = reports.map((r) => {
    const calc = r.data?.calculatedData as unknown as MprCalculatedData | undefined;
    return {
      id: r.id,
      month: r.month,
      year: r.year,
      financialYear: r.financialYear,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      summary: calc
        ? {
            cashIncomeCum: calc.financial.cash.totalIncome.cumulative,
            accrualIncomeCum: calc.financial.accrual.totalIncome.cumulative,
            totalTraineesCum: calc.training.totalTrainees.cumulative,
            physicalNosCum: calc.physical.totalNos.cumulative,
          }
        : null,
      warningCount: Array.isArray(r.data?.warnings) ? r.data.warnings.length : 0,
    };
  });

  return NextResponse.json({ reports: items });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = reportSavePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const result = await saveReportTransaction({
      month: parsed.data.month,
      year: parsed.data.year,
      status: parsed.data.status,
      inputData: parsed.data.inputData,
      manualOpeningBalances: parsed.data.openingBalances,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save report";
    if (msg.startsWith("DUPLICATE_PERIOD:")) {
      return NextResponse.json({ error: msg.replace("DUPLICATE_PERIOD:", "") }, { status: 409 });
    }
    if (msg.startsWith("VALIDATION_FAILED:")) {
      return NextResponse.json({ error: msg.replace("VALIDATION_FAILED:", "") }, { status: 422 });
    }
    console.error("Create report error:", err);
    return NextResponse.json({ error: "Failed to save report" }, { status: 500 });
  }
}
