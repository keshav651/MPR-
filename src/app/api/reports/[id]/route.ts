import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reportSavePayloadSchema } from "@/lib/mpr/schemas";
import { getReportById, saveReportTransaction } from "@/lib/mpr/report-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const report = await getReportById(id);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }
  return NextResponse.json({ report });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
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
      reportId: id,
      month: parsed.data.month,
      year: parsed.data.year,
      status: parsed.data.status,
      inputData: parsed.data.inputData,
      manualOpeningBalances: parsed.data.openingBalances,
    });

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update report";
    if (msg.startsWith("NOT_FOUND:")) {
      return NextResponse.json({ error: msg.replace("NOT_FOUND:", "") }, { status: 404 });
    }
    if (msg.startsWith("DUPLICATE_PERIOD:")) {
      return NextResponse.json({ error: msg.replace("DUPLICATE_PERIOD:", "") }, { status: 409 });
    }
    if (msg.startsWith("LOCKED_COMPLETED:")) {
      return NextResponse.json({ error: msg.replace("LOCKED_COMPLETED:", "") }, { status: 403 });
    }
    if (msg.startsWith("VALIDATION_FAILED:")) {
      return NextResponse.json({ error: msg.replace("VALIDATION_FAILED:", "") }, { status: 422 });
    }
    console.error("Update report error:", err);
    return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.report.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }
  if (existing.status === "COMPLETED") {
    return NextResponse.json(
      { error: "Completed reports cannot be deleted directly. Reopen as draft first." },
      { status: 403 }
    );
  }

  await prisma.report.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
