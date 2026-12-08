import { redirect } from "next/navigation";
import { MprForm } from "@/components/MprForm";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/auth";
import { resolveOpeningBalancesForPeriod } from "@/lib/mpr/report-service";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function NewReportPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  // Default to next chronological month after latest report, or current month
  const latest = await prisma.report.findFirst({
    orderBy: [{ year: "desc" }, { month: "desc" }],
    select: { month: true, year: true },
  });

  const now = new Date();
  let defaultMonth = now.getMonth() + 1;
  let defaultYear = now.getFullYear();

  if (latest) {
    defaultMonth = latest.month === 12 ? 1 : latest.month + 1;
    defaultYear = latest.month === 12 ? latest.year + 1 : latest.year;
  }

  const prevResolved = await resolveOpeningBalancesForPeriod(
    defaultMonth,
    defaultYear
  );

  return (
    <PortalShell username={session.username}>
      <MprForm
        mode="create"
        initialMonth={defaultMonth}
        initialYear={defaultYear}
        initialOpening={prevResolved.openingBalances}
        initialHasPreviousMonthReport={prevResolved.hasPreviousMonthReport}
      />
    </PortalShell>
  );
}
