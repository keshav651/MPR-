"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { getMonthName } from "@/lib/mpr/constants";
import type { ReportStatus } from "@/lib/mpr/types";

export interface ReportSummaryItem {
  id: string;
  month: number;
  year: number;
  financialYear: string;
  status: ReportStatus;
  updatedAt: string;
  cashIncomeCum: number | null;
  accrualIncomeCum: number | null;
  totalTraineesCum: number | null;
  physicalNosCum: number | null;
  warningCount: number;
}

interface ReportsListClientProps {
  initialReports: ReportSummaryItem[];
  initialStatusFilter?: string;
}

export function ReportsListClient({
  initialReports,
  initialStatusFilter = "ALL",
}: ReportsListClientProps) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [fyFilter, setFyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const financialYears = useMemo(() => {
    const set = new Set(reports.map((r) => r.financialYear));
    return Array.from(set).sort().reverse();
  }, [reports]);

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (fyFilter !== "ALL" && r.financialYear !== fyFilter) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      return true;
    });
  }, [reports, fyFilter, statusFilter]);

  async function handleReopen(id: string) {
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/reports/${id}/reopen`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Failed to reopen report.");
        return;
      }
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "DRAFT" } : r))
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!window.confirm(`Delete draft report for ${label}? This cannot be undone.`)) {
      return;
    }
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/reports/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Failed to delete report.");
        return;
      }
      setReports((prev) => prev.filter((r) => r.id !== id));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-md border border-slate-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Monthly Progress Reports</h1>
          <p className="text-xs text-slate-500">
            Filter historical monthly reports by Financial Year and Status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={fyFilter}
            onChange={(e) => setFyFilter(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:text-sm"
            aria-label="Filter by Financial Year"
          >
            <option value="ALL">All Financial Years</option>
            {financialYears.map((fy) => (
              <option key={fy} value={fy}>
                FY {fy}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:text-sm"
            aria-label="Filter by Status"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <Link
            href="/reports/new"
            className="inline-flex items-center gap-1.5 rounded bg-maroon-800 hover:bg-maroon-900 text-white px-3 py-1.5 text-xs sm:text-sm font-semibold"
          >
            <FilePlus2 className="h-4 w-4" />
            New MPR
          </Link>
        </div>
      </div>

      {message && (
        <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 font-medium">
          {message}
        </div>
      )}

      <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No reports match the selected filters.
          </div>
        ) : (
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left">Reporting Period</th>
                <th>FY</th>
                <th>Status</th>
                <th className="text-right">Cash Income (Cum.)</th>
                <th className="text-right">Accrual Income (Cum.)</th>
                <th className="text-right">Units (Cum.)</th>
                <th className="text-right">Trainees (Cum.)</th>
                <th>Warnings</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const label = `${getMonthName(r.month)} ${r.year}`;
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="font-semibold text-slate-900">{label}</td>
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
                      {r.cashIncomeCum !== null ? `₹${r.cashIncomeCum.toFixed(2)} L` : "-"}
                    </td>
                    <td className="text-right tabular-nums">
                      {r.accrualIncomeCum !== null ? `₹${r.accrualIncomeCum.toFixed(2)} L` : "-"}
                    </td>
                    <td className="text-right tabular-nums">
                      {r.physicalNosCum ?? "-"}
                    </td>
                    <td className="text-right tabular-nums">
                      {r.totalTraineesCum ?? "-"}
                    </td>
                    <td className="text-center">
                      {r.warningCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-xs text-amber-800">
                          <AlertTriangle className="h-3 w-3" />
                          {r.warningCount}
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-700 font-medium">Clean</span>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        <Link
                          href={`/reports/${r.id}`}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                        >
                          <Edit3 className="h-3 w-3" />
                          {r.status === "DRAFT" ? "Edit" : "View"}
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
                        {r.status === "COMPLETED" ? (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleReopen(r.id)}
                            className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reopen
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleDelete(r.id, label)}
                            className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 hover:bg-red-100 px-2 py-1 text-xs font-medium text-red-700 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
