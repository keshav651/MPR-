import { redirect } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import {
  ReportsListClient,
  type ReportSummaryItem,
} from "@/components/ReportsListClient";
import { getSession } from "@/lib/auth";
import type { MprCalculatedData } from "@/lib/mpr/types";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const sp = await searchParams;
  const rows = await prisma.report.findMany({
    orderBy: [{ year: "desc" }, { month: "desc" }],
    include: {
      data: {
        select: { calculatedData: true, warnings: true },
      },
    },
  });

  const initialReports: ReportSummaryItem[] = rows.map((r) => {
    const calc = r.data?.calculatedData as unknown as MprCalculatedData | undefined;
    return {
      id: r.id,
      month: r.month,
      year: r.year,
      financialYear: r.financialYear,
      status: r.status,
      updatedAt: r.updatedAt.toISOString(),
      cashIncomeCum: calc?.financial.cash.totalIncome.cumulative ?? null,
      accrualIncomeCum: calc?.financial.accrual.totalIncome.cumulative ?? null,
      totalTraineesCum: calc?.training.totalTrainees.cumulative ?? null,
      physicalNosCum: calc?.physical.totalNos.cumulative ?? null,
      warningCount: Array.isArray(r.data?.warnings) ? r.data.warnings.length : 0,
    };
  });

  return (
    <PortalShell username={session.username}>
      <ReportsListClient
        initialReports={initialReports}
        initialStatusFilter={
          sp.status === "DRAFT" || sp.status === "COMPLETED" ? sp.status : "ALL"
        }
      />
    </PortalShell>
  );
}
