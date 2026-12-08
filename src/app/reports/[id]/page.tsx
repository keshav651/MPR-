import { notFound, redirect } from "next/navigation";
import { MprForm } from "@/components/MprForm";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/auth";
import { getReportById } from "@/lib/mpr/report-service";

export const dynamic = "force-dynamic";

export default async function EditReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  const report = await getReportById(id);
  if (!report) {
    notFound();
  }

  return (
    <PortalShell username={session.username}>
      <MprForm
        mode="edit"
        reportId={report.id}
        initialMonth={report.month}
        initialYear={report.year}
        initialStatus={report.status}
        initialInput={report.inputData}
        initialOpening={report.openingBalances}
        initialHasPreviousMonthReport={report.hasPreviousMonthReport}
      />
    </PortalShell>
  );
}
