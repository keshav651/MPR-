import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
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

  if (existing.status === "DRAFT") {
    return NextResponse.json({ status: "DRAFT", message: "Report is already in draft status." });
  }

  const updated = await prisma.report.update({
    where: { id },
    data: { status: "DRAFT" },
  });

  return NextResponse.json({
    id: updated.id,
    status: updated.status,
    message: "Report reopened for editing.",
  });
}
