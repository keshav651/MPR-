import { notFound, redirect } from "next/navigation";
import { MprPreview } from "@/components/MprPreview";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/auth";
import { getReportById } from "@/lib/mpr/report-service";

export const dynamic = "force-dynamic";

export default async function ReportPreviewPage({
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
      <MprPreview report={report} />
    </PortalShell>
  );
}
