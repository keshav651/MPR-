import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
} from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/auth";
import {
  CENTRE_NAME,
  getFinancialYear,
  getMonthName,
} from "@/lib/mpr/constants";
import type { MprCalculatedData } from "@/lib/mpr/types";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentFy = getFinancialYear(currentMonth, currentYear);

  const [totalCount, draftCount, completedCount, latestDraft, recentReports] =
    await Promise.all([
      prisma.report.count(),
      prisma.report.count({ where: { status: "DRAFT" } }),
      prisma.report.count({ where: { status: "COMPLETED" } }),
      prisma.report.findFirst({
        where: { status: "DRAFT" },
        orderBy: [{ year: "desc" }, { month: "desc" }, { updatedAt: "desc" }],
      }),
      prisma.report.findMany({
        take: 8,
        orderBy: [{ year: "desc" }, { month: "desc" }],
        include: {
          data: {
            select: { calculatedData: true },
          },
        },
      }),
    ]);

  const latestExportable = recentReports[0] ?? null;

  return (
    <PortalShell username={session.username}>
      <div className="space-y-5">
        {/* Official Portal Banner */}
        <section className="bg-white rounded-md border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded bg-maroon-50 border border-maroon-200 px-2.5 py-0.5 text-xs font-semibold text-maroon-900 mb-1.5">
              Official MPR Portal &bull; FY {currentFy}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {CENTRE_NAME}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Current Reporting Period:{" "}
              <strong className="text-slate-900">
                {getMonthName(currentMonth)} {currentYear}
              </strong>{" "}
              &bull; Financial Year:{" "}
              <strong className="text-slate-900">{currentFy}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/reports/new"
              className="inline-flex items-center gap-1.5 rounded bg-maroon-800 hover:bg-maroon-900 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm"
            >
              <FilePlus2 className="h-4 w-4" />
              Create New MPR
            </Link>

            {latestDraft ? (
              <Link
                href={`/reports/${latestDraft.id}`}
                className="inline-flex items-center gap-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm"
              >
                <Edit3 className="h-4 w-4" />
                Continue Draft ({getMonthName(latestDraft.month).slice(0, 3)}{" "}
                {latestDraft.year})
              </Link>
            ) : (
              <Link
                href="/reports?status=DRAFT"
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold"
              >
                <Edit3 className="h-4 w-4" />
                Continue Draft
              </Link>
            )}

            <Link
              href="/reports"
              className="inline-flex items-center gap-1.5 rounded border border-maroon-800 bg-white hover:bg-maroon-50 text-maroon-900 px-3.5 py-2 text-xs sm:text-sm font-semibold"
            >
              <FolderOpen className="h-4 w-4" />
              View Reports
            </Link>

            {latestExportable && (
              <a
                href={`/api/reports/${latestExportable.id}/export`}
                className="inline-flex items-center gap-1.5 rounded border border-emerald-700 bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm"
              >
                <Download className="h-4 w-4" />
                Download Excel
              </a>
            )}
          </div>
        </section>

        {/* Compact KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white rounded-md border border-slate-200 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Reporting Month</div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-1">
              {getMonthName(currentMonth)} {currentYear}
            </div>
          </div>

          <div className="bg-white rounded-md border border-slate-200 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Financial Year</div>
            <div className="text-base sm:text-lg font-bold text-maroon-900 mt-1">
              {currentFy}
            </div>
          </div>

          <div className="bg-white rounded-md border border-slate-200 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Total Reports</div>
            <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
              {totalCount}
            </div>
          </div>

          <div className="bg-white rounded-md border border-amber-200 p-3.5 shadow-sm">
            <div className="text-xs font-medium text-amber-700">Draft Reports</div>
            <div className="text-xl font-bold text-amber-800 mt-1 tabular-nums">
              {draftCount}
            </div>
          </div>

          <div className="bg-white rounded-md border border-emerald-200 p-3.5 shadow-sm col-span-2 sm:col-span-1">
            <div className="text-xs font-medium text-emerald-700">
              Completed Reports
            </div>
            <div className="text-xl font-bold text-emerald-800 mt-1 tabular-nums">
              {completedCount}
            </div>
          </div>
        </section>

        {/* Recent Reports Table */}
        <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-maroon-800" />
              <h2 className="text-sm font-bold text-slate-900">Recent Monthly Reports</h2>
            </div>
            <Link
              href="/reports"
              className="text-xs font-semibold text-maroon-800 hover:underline"
            >
              View all reports &rarr;
            </Link>
          </div>

          {recentReports.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No monthly reports found yet. Click{" "}
              <Link href="/reports/new" className="text-maroon-800 font-semibold underline">
                Create New MPR
              </Link>{" "}
              to get started.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="mpr-table">
                <thead>
                  <tr>
                    <th className="text-left">Period</th>
                    <th>Financial Year</th>
                    <th>Status</th>
                    <th className="text-right">Cash Income (Cum.)</th>
                    <th className="text-right">Accrual Income (Cum.)</th>
                    <th className="text-right">Trainees (Cum.)</th>
                    <th>Last Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentReports.map((r) => {
                    const calc = r.data?.calculatedData as unknown as
                      | MprCalculatedData
                      | undefined;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="font-semibold text-slate-900">
                          {getMonthName(r.month)} {r.year}
                        </td>
                        <td className="text-center">{r.financialYear}</td>
                        <td className="text-center">
                          {r.status === "COMPLETED" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-xs font-semibold">
                              <CheckCircle2 className="h-3 w-3" />
                              Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-semibold">
                              <Edit3 className="h-3 w-3" />
                              Draft
                            </span>
                          )}
                        </td>
                        <td className="text-right tabular-nums">
                          {calc ? `₹${calc.financial.cash.totalIncome.cumulative.toFixed(2)} L` : "-"}
                        </td>
                        <td className="text-right tabular-nums">
                          {calc
                            ? `₹${calc.financial.accrual.totalIncome.cumulative.toFixed(2)} L`
                            : "-"}
                        </td>
                        <td className="text-right tabular-nums">
                          {calc ? calc.training.totalTrainees.cumulative : "-"}
                        </td>
                        <td className="text-center text-xs text-slate-500">
                          {new Date(r.updatedAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td>
                          <div className="flex items-center justify-center gap-1.5">
                            <Link
                              href={`/reports/${r.id}`}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                            >
                              <Edit3 className="h-3 w-3" />
                              {r.status === "DRAFT" ? "Edit" : "Open"}
                            </Link>
                            <Link
                              href={`/reports/${r.id}/preview`}
                              className="inline-flex items-center gap-1 rounded border border-maroon-200 bg-maroon-50 hover:bg-maroon-100 px-2 py-1 text-xs font-medium text-maroon-900"
                            >
                              <Eye className="h-3 w-3" />
                              Preview
                            </Link>
                            <a
                              href={`/api/reports/${r.id}/export`}
                              className="inline-flex items-center gap-1 rounded bg-emerald-700 hover:bg-emerald-800 px-2 py-1 text-xs font-medium text-white"
                            >
                              <Download className="h-3 w-3" />
                              Excel
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </PortalShell>
  );
}
