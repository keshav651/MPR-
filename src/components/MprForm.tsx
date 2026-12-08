"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  RotateCcw,
  Save,
} from "lucide-react";
import { calculateMpr } from "@/lib/mpr/calculator";
import {
  CENTRE_SHORT_NAME,
  createEmptyMprInput,
  createEmptyOpeningBalances,
  EDUCATION_LABELS,
  getFinancialYear,
  getMonthName,
  isFinancialYearStart,
  MONTH_NAMES,
  PLACEMENT_CATEGORIES,
} from "@/lib/mpr/constants";
import { validateMprBusinessRules } from "@/lib/mpr/schemas";
import type {
  FinancialBasisInput,
  MprInputData,
  MprOpeningBalances,
  ReportStatus,
} from "@/lib/mpr/types";
import {
  formatMoney,
  formatPercent,
  NumInput,
  ReconcileBadge,
  SectionBanner,
} from "./mpr/FormPrimitives";
import { OpeningBalancesEditor } from "./mpr/OpeningBalancesEditor";

interface MprFormProps {
  mode: "create" | "edit";
  reportId?: string;
  initialMonth: number;
  initialYear: number;
  initialStatus?: ReportStatus;
  initialInput?: MprInputData;
  initialOpening?: MprOpeningBalances;
  initialHasPreviousMonthReport?: boolean;
}

export function MprForm({
  mode,
  reportId,
  initialMonth,
  initialYear,
  initialStatus = "DRAFT",
  initialInput,
  initialOpening,
  initialHasPreviousMonthReport = true,
}: MprFormProps) {
  const router = useRouter();

  const [month, setMonth] = useState(initialMonth);
  const [year, setYear] = useState(initialYear);
  const [status, setStatus] = useState<ReportStatus>(initialStatus);
  const [input, setInput] = useState<MprInputData>(
    () => initialInput ?? createEmptyMprInput()
  );
  const [openingBalances, setOpeningBalances] = useState<MprOpeningBalances>(
    () => initialOpening ?? createEmptyOpeningBalances()
  );
  const [hasPreviousMonth, setHasPreviousMonth] = useState(
    initialHasPreviousMonthReport
  );
  const [duplicateReport, setDuplicateReport] = useState<{
    id: string;
    status: ReportStatus;
  } | null>(null);
  const [loadingPrev, setLoadingPrev] = useState(false);

  const [saving, setSaving] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isLocked = status === "COMPLETED";
  const financialYear = getFinancialYear(month, year);
  const isApril = isFinancialYearStart(month);

  // When creating a new report, fetch previous month closing balances whenever period changes
  useEffect(() => {
    if (mode !== "create") return;
    let active = true;
    setLoadingPrev(true);
    setDuplicateReport(null);

    fetch(`/api/reports/previous?month=${month}&year=${year}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.existingReportId) {
          setDuplicateReport({
            id: data.existingReportId,
            status: data.existingReportStatus,
          });
        } else {
          setDuplicateReport(null);
        }
        setHasPreviousMonth(Boolean(data.hasPreviousMonthReport));
        if (data.openingBalances) {
          setOpeningBalances(data.openingBalances);
        }
      })
      .catch(() => {
        // Keep current opening balances on transient fetch error
      })
      .finally(() => {
        if (active) setLoadingPrev(false);
      });

    return () => {
      active = false;
    };
  }, [mode, month, year]);

  const effectiveOpening = useMemo(
    () => (isApril ? createEmptyOpeningBalances() : openingBalances),
    [isApril, openingBalances]
  );

  const calculated = useMemo(
    () => calculateMpr(input, effectiveOpening),
    [input, effectiveOpening]
  );

  const validation = useMemo(
    () =>
      validateMprBusinessRules(input, calculated, {
        month,
        hasPreviousMonthReport: hasPreviousMonth,
        isFirstReportInFy: isApril,
        strictCompletion: false,
      }),
    [input, calculated, month, hasPreviousMonth, isApril]
  );

  const completionCheck = useMemo(
    () =>
      validateMprBusinessRules(input, calculated, {
        month,
        hasPreviousMonthReport: hasPreviousMonth,
        isFirstReportInFy: isApril,
        strictCompletion: true,
      }),
    [input, calculated, month, hasPreviousMonth, isApril]
  );

  async function handleSave(targetStatus: ReportStatus) {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (targetStatus === "COMPLETED" && !completionCheck.isValid) {
      setErrorMsg(
        `Cannot finalize report until reconciliation errors are resolved: ${completionCheck.errors
          .map((e) => e.message)
          .join(" ")}`
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSaving(true);
    try {
      const endpoint = reportId ? `/api/reports/${reportId}` : "/api/reports";
      const method = reportId ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          year,
          status: targetStatus,
          inputData: input,
          openingBalances: effectiveOpening,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save report.");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const cascaded = Array.isArray(data.recalculatedSubsequent)
        ? data.recalculatedSubsequent
        : [];
      const cascadeNote =
        cascaded.length > 0
          ? ` Automatically recalculated cumulative totals for ${cascaded
              .map((c: { month: number; year: number }) => `${getMonthName(c.month)} ${c.year}`)
              .join(", ")}.`
          : "";

      setStatus(targetStatus);
      setSuccessMsg(
        `${targetStatus === "COMPLETED" ? "Report finalized and locked." : "Draft saved successfully."}${cascadeNote}`
      );

      if (mode === "create" && data.report?.id) {
        router.push(`/reports/${data.report.id}`);
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setErrorMsg("Network error while saving report.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReopen() {
    if (!reportId) return;
    setReopening(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/reports/${reportId}/reopen`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to reopen report.");
        return;
      }
      setStatus("DRAFT");
      setSuccessMsg("Report reopened for editing.");
      router.refresh();
    } finally {
      setReopening(false);
    }
  }

  const updateFinBasis = (
    basis: "cash" | "accrual",
    updater: (prev: FinancialBasisInput) => FinancialBasisInput
  ) => {
    setInput((prev) => ({
      ...prev,
      financial: {
        ...prev.financial,
        [basis]: updater(prev.financial[basis]),
      },
    }));
  };

  const renderFinancialBasisRows = (basis: "cash" | "accrual", label: string) => {
    const inp = input.financial[basis];
    const calc = calculated.financial[basis];
    const leafRows: Array<{
      key: "training" | "consultancy" | "misc" | "testing";
      title: string;
    }> = [
      { key: "training", title: "Training" },
      { key: "consultancy", title: "Consultancy" },
      { key: "misc", title: "Misc." },
      { key: "testing", title: "Testing / Calibration / Services" },
    ];

    const renderLeaf = (
      key: "training" | "tooling" | "otherJobWork" | "consultancy" | "misc" | "testing",
      title: string,
      indent = false,
      allowTarget = true
    ) => {
      const itemInput = inp[key];
      const itemCalc = calc[key];
      return (
        <tr key={`${basis}-${key}`}>
          <td className={`font-medium ${indent ? "pl-6 text-slate-700" : "text-slate-900"}`}>
            {title}
          </td>
          <td className="w-28">
            {allowTarget ? (
              <NumInput
                disabled={isLocked}
                value={itemInput.target}
                ariaLabel={`${label} ${title} Target`}
                onChange={(v) =>
                  updateFinBasis(basis, (b) => ({
                    ...b,
                    [key]: { ...b[key], target: v },
                  }))
                }
              />
            ) : (
              <div className="text-center text-slate-400 text-xs">—</div>
            )}
          </td>
          <td className="w-32">
            <NumInput
              disabled={isLocked}
              value={itemInput.duringMonth}
              ariaLabel={`${label} ${title} During Month`}
              onChange={(v) =>
                updateFinBasis(basis, (b) => ({
                  ...b,
                  [key]: { ...b[key], duringMonth: v },
                }))
              }
            />
          </td>
          <td className="w-32 mpr-readonly">{formatMoney(itemCalc.cumulative)}</td>
          <td className="w-28 mpr-readonly">{formatPercent(itemCalc.percentTarget)}</td>
        </tr>
      );
    };

    return (
      <>
        <tr className="bg-maroon-50/70">
          <td colSpan={5} className="font-bold text-maroon-950 text-xs uppercase tracking-wider">
            Revenue Earning &mdash; {label} (Rs. in Lakh)
          </td>
        </tr>
        {renderLeaf(leafRows[0].key, leafRows[0].title)}
        {/* Production Parent (Aggregated from Tooling + Other Job Work to prevent double counting) */}
        <tr className="bg-slate-50">
          <td className="font-semibold text-slate-900">
            Production <span className="text-[11px] font-normal text-slate-500">(Auto-sum of Tooling + Job Work)</span>
          </td>
          <td className="w-28">
            <NumInput
              disabled={isLocked}
              value={inp.productionTarget}
              ariaLabel={`${label} Production Target`}
              onChange={(v) =>
                updateFinBasis(basis, (b) => ({ ...b, productionTarget: v }))
              }
            />
          </td>
          <td className="w-32 mpr-readonly">{formatMoney(calc.production.duringMonth)}</td>
          <td className="w-32 mpr-readonly">{formatMoney(calc.production.cumulative)}</td>
          <td className="w-28 mpr-readonly">{formatPercent(calc.production.percentTarget)}</td>
        </tr>
        {renderLeaf("tooling", "(a) Tooling", true, false)}
        {renderLeaf("otherJobWork", "(b) Other Job Work", true, false)}
        {renderLeaf("consultancy", "Consultancy")}
        {renderLeaf("misc", "Misc.")}
        {renderLeaf("testing", "Testing / Calibration / Services")}
        <tr className="bg-maroon-50 font-bold">
          <td className="text-maroon-950">Total Revenue Earning ({label})</td>
          <td className="mpr-readonly text-maroon-950">{formatMoney(calc.totalIncome.target)}</td>
          <td className="mpr-readonly text-maroon-950">{formatMoney(calc.totalIncome.duringMonth)}</td>
          <td className="mpr-readonly text-maroon-950">{formatMoney(calc.totalIncome.cumulative)}</td>
          <td className="mpr-readonly text-maroon-950">{formatPercent(calc.totalIncome.percentTarget)}</td>
        </tr>
      </>
    );
  };

  const sectionLinks = [
    { href: "#sec-a", label: "A. Financial" },
    { href: "#sec-b", label: "B. Physical" },
    { href: "#sec-c", label: "C. Training" },
    { href: "#sec-bifurcation", label: "Bifurcations" },
    { href: "#sec-budget", label: "Budget" },
    { href: "#sec-staff", label: "D-E. Staff & Machine" },
    { href: "#sec-text", label: "F-I. Narrative" },
    { href: "#sec-nsqf", label: "NSQF & Placement" },
  ];

  return (
    <div className="space-y-4 pb-10">
      {/* Top Sticky Action & Period Bar */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border border-slate-200 rounded-md shadow-sm p-3 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="text-xs font-semibold text-maroon-800">{CENTRE_SHORT_NAME}</div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                {mode === "create" ? "New Monthly Progress Report" : `MPR — ${getMonthName(month)} ${year}`}
              </h1>
            </div>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
              <select
                value={month}
                disabled={mode === "edit" || isLocked}
                onChange={(e) => setMonth(Number(e.target.value))}
                aria-label="Reporting Month"
                className="bg-transparent text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none disabled:opacity-70"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={2020}
                max={2050}
                value={year}
                disabled={mode === "edit" || isLocked}
                onChange={(e) => setYear(Number(e.target.value) || 2026)}
                aria-label="Reporting Year"
                className="w-16 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none disabled:opacity-70"
              />

              <span className="text-xs font-semibold rounded bg-maroon-100 text-maroon-900 px-2 py-0.5">
                FY {financialYear}
              </span>
            </div>

            {isLocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-semibold">
                <Lock className="h-3.5 w-3.5" />
                Completed &amp; Locked
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isLocked ? (
              <>
                <button
                  type="button"
                  disabled={saving || Boolean(duplicateReport)}
                  onClick={() => handleSave("DRAFT")}
                  className="inline-flex items-center gap-1.5 rounded border border-maroon-800 bg-white hover:bg-maroon-50 text-maroon-900 px-3 py-1.5 text-xs sm:text-sm font-semibold disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Draft"}
                </button>
                <button
                  type="button"
                  disabled={saving || Boolean(duplicateReport)}
                  onClick={() => handleSave("COMPLETED")}
                  className="inline-flex items-center gap-1.5 rounded bg-maroon-800 hover:bg-maroon-900 text-white px-3 py-1.5 text-xs sm:text-sm font-semibold shadow-sm disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Complete Report
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={reopening}
                onClick={handleReopen}
                className="inline-flex items-center gap-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs sm:text-sm font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                {reopening ? "Reopening..." : "Reopen for Editing"}
              </button>
            )}

            {reportId && (
              <>
                <Link
                  href={`/reports/${reportId}/preview`}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs sm:text-sm font-semibold"
                >
                  <Eye className="h-4 w-4" />
                  Preview
                </Link>
                <a
                  href={`/api/reports/${reportId}/export`}
                  className="inline-flex items-center gap-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs sm:text-sm font-semibold"
                >
                  <Download className="h-4 w-4" />
                  Download Excel
                </a>
              </>
            )}
          </div>
        </div>

        {/* Section Quick-Jump Nav */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
          {sectionLinks.map((s) => (
            <a
              key={s.href}
              href={s.href}
              className="rounded bg-slate-100 hover:bg-maroon-100 hover:text-maroon-900 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
            >
              {s.label}
            </a>
          ))}
        </div>
      </div>

      {/* Status / Duplicate / FY Notices */}
      {loadingPrev && (
        <div className="rounded border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          Checking previous month closing figures...
        </div>
      )}

      {duplicateReport && mode === "create" && (
        <div className="rounded border border-red-300 bg-red-50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-red-800">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              A report for {getMonthName(month)} {year} already exists ({duplicateReport.status}). Duplicate reports for the same period are prevented.
            </span>
          </div>
          <Link
            href={`/reports/${duplicateReport.id}`}
            className="rounded bg-red-700 hover:bg-red-800 text-white px-3 py-1 text-xs font-semibold"
          >
            Open Existing Report
          </Link>
        </div>
      )}

      {isApril && (
        <div className="rounded border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900 font-medium">
          <strong>Financial Year Reset (April):</strong> April starts FY {financialYear}. Cumulative values automatically start at 0 and previous financial-year figures are not carried over.
        </div>
      )}

      {!isApril && hasPreviousMonth && (
        <div className="rounded border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900 font-medium">
          <strong>Auto-Carry Forward Active:</strong> Cumulative columns automatically add your current month entries to the previous month&apos;s closing figures in FY {financialYear}.
        </div>
      )}

      {!isApril && !hasPreviousMonth && (
        <OpeningBalancesEditor
          opening={openingBalances}
          onChange={setOpeningBalances}
          disabled={isLocked}
        />
      )}

      {errorMsg && (
        <div className="rounded border border-red-300 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800 font-medium flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="rounded border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900 font-medium flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Warnings Summary */}
      {validation.warnings.length > 0 && (
        <div className="rounded border border-amber-300 bg-amber-50 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4" />
            <span>Validation &amp; Reconciliation Notices ({validation.warnings.length})</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-amber-900 space-y-0.5">
            {validation.warnings.map((w, i) => (
              <li key={`${w.code}-${i}`}>
                <strong>{w.section}:</strong> {w.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* SECTION A: FINANCIAL PROGRESS */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
        <SectionBanner
          id="sec-a"
          code="A"
          title="Financial Progress (Cash Basis & Accrual Basis)"
          subtitle="All monetary figures in Rs. Lakh • Yellow = Editable • Grey = Auto-Calculated"
        />
        <div className="overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[240px]">Particulars</th>
                <th className="w-28">Target</th>
                <th className="w-32">During the Month</th>
                <th className="w-32">Cumulative Upto Month</th>
                <th className="w-28">% w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              {renderFinancialBasisRows("cash", "Cash Basis")}
              {renderFinancialBasisRows("accrual", "Accrual Basis")}

              {/* Revenue Expenditure */}
              <tr className="bg-slate-100">
                <td colSpan={5} className="font-bold text-slate-800 text-xs uppercase">
                  Revenue Expenditure (Rs. in Lakh)
                </td>
              </tr>
              <tr>
                <td className="font-medium">Revenue Expenditure — Cash Basis</td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.financial.cash.expenditure.target}
                    ariaLabel="Cash Expenditure Target"
                    onChange={(v) =>
                      updateFinBasis("cash", (b) => ({
                        ...b,
                        expenditure: { ...b.expenditure, target: v },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.financial.cash.expenditure.duringMonth}
                    ariaLabel="Cash Expenditure During Month"
                    onChange={(v) =>
                      updateFinBasis("cash", (b) => ({
                        ...b,
                        expenditure: { ...b.expenditure, duringMonth: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">
                  {formatMoney(calculated.financial.cash.expenditure.cumulative)}
                </td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.financial.cash.expenditure.percentTarget)}
                </td>
              </tr>
              <tr>
                <td className="font-medium">Revenue Expenditure — Accrual Basis</td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.financial.accrual.expenditure.target}
                    ariaLabel="Accrual Expenditure Target"
                    onChange={(v) =>
                      updateFinBasis("accrual", (b) => ({
                        ...b,
                        expenditure: { ...b.expenditure, target: v },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.financial.accrual.expenditure.duringMonth}
                    ariaLabel="Accrual Expenditure During Month"
                    onChange={(v) =>
                      updateFinBasis("accrual", (b) => ({
                        ...b,
                        expenditure: { ...b.expenditure, duringMonth: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">
                  {formatMoney(calculated.financial.accrual.expenditure.cumulative)}
                </td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.financial.accrual.expenditure.percentTarget)}
                </td>
              </tr>

              {/* Excess of Income over Expenditure */}
              <tr className="bg-slate-100">
                <td colSpan={5} className="font-bold text-slate-800 text-xs uppercase">
                  Excess of Income Over Expenditure &amp; %age Recovery
                </td>
              </tr>
              <tr>
                <td className="font-medium">Excess of Income over Expenditure — Cash Basis</td>
                <td className="text-center text-slate-400">—</td>
                <td
                  className={`mpr-readonly ${
                    calculated.financial.cash.excessIncome.duringMonth < 0
                      ? "text-red-700"
                      : "text-emerald-800"
                  }`}
                >
                  {formatMoney(calculated.financial.cash.excessIncome.duringMonth)}
                </td>
                <td
                  className={`mpr-readonly ${
                    calculated.financial.cash.excessIncome.cumulative < 0
                      ? "text-red-700"
                      : "text-emerald-800"
                  }`}
                >
                  {formatMoney(calculated.financial.cash.excessIncome.cumulative)}
                </td>
                <td className="text-center text-slate-400">—</td>
              </tr>
              <tr>
                <td className="font-medium">Excess of Income over Expenditure — Accrual Basis</td>
                <td className="text-center text-slate-400">—</td>
                <td
                  className={`mpr-readonly ${
                    calculated.financial.accrual.excessIncome.duringMonth < 0
                      ? "text-red-700"
                      : "text-emerald-800"
                  }`}
                >
                  {formatMoney(calculated.financial.accrual.excessIncome.duringMonth)}
                </td>
                <td
                  className={`mpr-readonly ${
                    calculated.financial.accrual.excessIncome.cumulative < 0
                      ? "text-red-700"
                      : "text-emerald-800"
                  }`}
                >
                  {formatMoney(calculated.financial.accrual.excessIncome.cumulative)}
                </td>
                <td className="text-center text-slate-400">—</td>
              </tr>
              <tr>
                <td className="font-medium">%age Recovery — Cash Basis</td>
                <td className="text-center text-slate-400">—</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.financial.cash.percentRecovery.duringMonth)}
                </td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.financial.cash.percentRecovery.cumulative)}
                </td>
                <td className="text-center text-slate-400">—</td>
              </tr>
              <tr>
                <td className="font-medium">%age Recovery — Accrual Basis</td>
                <td className="text-center text-slate-400">—</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.financial.accrual.percentRecovery.duringMonth)}
                </td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.financial.accrual.percentRecovery.cumulative)}
                </td>
                <td className="text-center text-slate-400">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION B: PHYSICAL PROGRESS */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
        <SectionBanner
          id="sec-b"
          code="B"
          title="Physical Progress — Number of Units Benefited"
          subtitle="Nos. & Values (Rs. in Lakh)"
        />
        <div className="overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[260px]">Particulars</th>
                <th className="w-28">Target</th>
                <th className="w-32">During the Month</th>
                <th className="w-32">Cumulative Upto Month</th>
                <th className="w-28">% w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  {
                    group: "(a) Number of Tooling Work",
                    nosKey: "toolingMsmeNos" as const,
                    valKey: "toolingMsmeValue" as const,
                    label: "(i) MSMEs",
                  },
                  {
                    group: null,
                    nosKey: "toolingOthersNos" as const,
                    valKey: "toolingOthersValue" as const,
                    label: "(ii) Others",
                  },
                  {
                    group: "(b) Number of Other Job Work",
                    nosKey: "jobWorkMsmeNos" as const,
                    valKey: "jobWorkMsmeValue" as const,
                    label: "(i) MSMEs",
                  },
                  {
                    group: null,
                    nosKey: "jobWorkOthersNos" as const,
                    valKey: "jobWorkOthersValue" as const,
                    label: "(ii) Others",
                  },
                ] as const
              ).map((item) => {
                const nosInp = input.physical[item.nosKey];
                const nosCalc = calculated.physical[item.nosKey];
                const valInp = input.physical[item.valKey];
                const valCalc = calculated.physical[item.valKey];
                return (
                  <Fragment key={item.nosKey}>
                    {item.group && (
                      <tr className="bg-slate-50">
                        <td colSpan={5} className="font-bold text-slate-800">
                          {item.group}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="pl-4 font-medium">{item.label} &mdash; Nos.</td>
                      <td>
                        <NumInput
                          integer
                          disabled={isLocked}
                          value={nosInp.target}
                          onChange={(v) =>
                            setInput((p) => ({
                              ...p,
                              physical: {
                                ...p.physical,
                                [item.nosKey]: { ...p.physical[item.nosKey], target: v },
                              },
                            }))
                          }
                        />
                      </td>
                      <td>
                        <NumInput
                          integer
                          disabled={isLocked}
                          value={nosInp.duringMonth}
                          onChange={(v) =>
                            setInput((p) => ({
                              ...p,
                              physical: {
                                ...p.physical,
                                [item.nosKey]: { ...p.physical[item.nosKey], duringMonth: v },
                              },
                            }))
                          }
                        />
                      </td>
                      <td className="mpr-readonly">{nosCalc.cumulative}</td>
                      <td className="mpr-readonly">{formatPercent(nosCalc.percentTarget)}</td>
                    </tr>
                    <tr>
                      <td className="pl-8 text-slate-600">Values (Rs. in Lakh)</td>
                      <td className="text-center text-slate-400">—</td>
                      <td>
                        <NumInput
                          disabled={isLocked}
                          value={valInp}
                          onChange={(v) =>
                            setInput((p) => ({
                              ...p,
                              physical: { ...p.physical, [item.valKey]: v },
                            }))
                          }
                        />
                      </td>
                      <td className="mpr-readonly">{formatMoney(valCalc.cumulative)}</td>
                      <td className="text-center text-slate-400">—</td>
                    </tr>
                  </Fragment>
                );
              })}

              <tr className="bg-slate-50">
                <td colSpan={5} className="font-bold text-slate-800">
                  (c) Consultancies
                </td>
              </tr>
              {(
                [
                  { key: "consultancyMsmeNos" as const, label: "(i) MSMEs" },
                  { key: "consultancyOthersNos" as const, label: "(ii) Others" },
                ] as const
              ).map((c) => (
                <tr key={c.key}>
                  <td className="pl-4 font-medium">{c.label}</td>
                  <td>
                    <NumInput
                      integer
                      disabled={isLocked}
                      value={input.physical[c.key].target}
                      onChange={(v) =>
                        setInput((p) => ({
                          ...p,
                          physical: {
                            ...p.physical,
                            [c.key]: { ...p.physical[c.key], target: v },
                          },
                        }))
                      }
                    />
                  </td>
                  <td>
                    <NumInput
                      integer
                      disabled={isLocked}
                      value={input.physical[c.key].duringMonth}
                      onChange={(v) =>
                        setInput((p) => ({
                          ...p,
                          physical: {
                            ...p.physical,
                            [c.key]: { ...p.physical[c.key], duringMonth: v },
                          },
                        }))
                      }
                    />
                  </td>
                  <td className="mpr-readonly">{calculated.physical[c.key].cumulative}</td>
                  <td className="mpr-readonly">
                    {formatPercent(calculated.physical[c.key].percentTarget)}
                  </td>
                </tr>
              ))}

              <tr>
                <td className="font-bold">(d) Any Others</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.physical.anyOthersNos.target}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        physical: {
                          ...p.physical,
                          anyOthersNos: { ...p.physical.anyOthersNos, target: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.physical.anyOthersNos.duringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        physical: {
                          ...p.physical,
                          anyOthersNos: { ...p.physical.anyOthersNos, duringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.physical.anyOthersNos.cumulative}</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.physical.anyOthersNos.percentTarget)}
                </td>
              </tr>

              <tr className="bg-maroon-50 font-bold">
                <td className="text-maroon-950">Total (a+b+c+d) &mdash; Nos.</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.physical.totalTargetNos}
                    ariaLabel="Total Physical Target Nos"
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        physical: { ...p.physical, totalTargetNos: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.physical.totalNos.duringMonth}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.physical.totalNos.cumulative}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {formatPercent(calculated.physical.totalNos.percentTarget)}
                </td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td className="text-maroon-950">Total (a+b+c+d) &mdash; Values (Rs. in Lakh)</td>
                <td className="text-center text-slate-400">—</td>
                <td className="mpr-readonly text-maroon-950">
                  {formatMoney(calculated.physical.totalValue.duringMonth)}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {formatMoney(calculated.physical.totalValue.cumulative)}
                </td>
                <td className="text-center text-slate-400">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION C: TRAINING ACTIVITIES */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
        <SectionBanner
          id="sec-c"
          code="C"
          title="Training Activities (Long Term, Short Term, Others & Seminars)"
          subtitle="Total Trainees automatically includes Long Term + Short Term + Others"
        />

        {/* (a) Long Term Courses */}
        <div className="p-3 border-b border-slate-200 bg-slate-50 font-bold text-xs text-slate-800">
          (a) Long Term Courses (Course-wise details of trainees)
        </div>
        <div className="overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="w-16">Sl. No</th>
                <th className="text-left min-w-[220px]">Name of the Program</th>
                <th className="w-28">Target</th>
                <th className="w-32">Trainees During Month</th>
                <th className="w-32">Trainees Up to Month</th>
                <th className="w-28">% w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              {input.training.longTermCourses.map((course, idx) => {
                const calcCourse = calculated.training.longTermCourses[idx];
                return (
                  <tr key={course.slNo}>
                    <td className="text-center font-semibold">{course.slNo}</td>
                    <td>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={course.programName}
                        placeholder={`Long term program ${course.slNo} (optional)`}
                        onChange={(e) => {
                          const val = e.target.value;
                          setInput((p) => {
                            const next = [...p.training.longTermCourses] as typeof p.training.longTermCourses;
                            next[idx] = { ...next[idx], programName: val };
                            return { ...p, training: { ...p.training, longTermCourses: next } };
                          });
                        }}
                        className="mpr-input-text disabled:opacity-65 disabled:bg-slate-100"
                      />
                    </td>
                    <td>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={course.target}
                        onChange={(v) =>
                          setInput((p) => {
                            const next = [...p.training.longTermCourses] as typeof p.training.longTermCourses;
                            next[idx] = { ...next[idx], target: v };
                            return { ...p, training: { ...p.training, longTermCourses: next } };
                          })
                        }
                      />
                    </td>
                    <td>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={course.duringMonth}
                        onChange={(v) =>
                          setInput((p) => {
                            const next = [...p.training.longTermCourses] as typeof p.training.longTermCourses;
                            next[idx] = { ...next[idx], duringMonth: v };
                            return { ...p, training: { ...p.training, longTermCourses: next } };
                          })
                        }
                      />
                    </td>
                    <td className="mpr-readonly">{calcCourse.cumulative}</td>
                    <td className="mpr-readonly">{formatPercent(calcCourse.percentTarget)}</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-100 font-bold">
                <td colSpan={2}>Total Long Term Trainees</td>
                <td className="mpr-readonly">{calculated.training.longTermTotal.target}</td>
                <td className="mpr-readonly">{calculated.training.longTermTotal.duringMonth}</td>
                <td className="mpr-readonly">{calculated.training.longTermTotal.cumulative}</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.training.longTermTotal.percentTarget)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Short Term, Others, Totals, Seminars */}
        <div className="overflow-x-auto border-t border-slate-200">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[260px]">Training Category</th>
                <th className="w-28">Target</th>
                <th className="w-32">During the Month</th>
                <th className="w-32">Cumulative Upto Month</th>
                <th className="w-28">% w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">(a-extra) Long Term Courses Completed (No. of courses)</td>
                <td className="text-center text-slate-400">—</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.longTermCoursesCompletedDuringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: { ...p.training, longTermCoursesCompletedDuringMonth: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">
                  {calculated.training.longTermCoursesCompleted.cumulative}
                </td>
                <td className="text-center text-slate-400">—</td>
              </tr>
              <tr>
                <td className="font-medium">(b) Short Term — (i) Number of courses completed</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.shortTermCourses.target}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          shortTermCourses: { ...p.training.shortTermCourses, target: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.shortTermCourses.duringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          shortTermCourses: { ...p.training.shortTermCourses, duringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.training.shortTermCourses.cumulative}</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.training.shortTermCourses.percentTarget)}
                </td>
              </tr>
              <tr>
                <td className="font-medium">(b) Short Term — (ii) Number of trainees trained (completed)</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.shortTermTrainees.target}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          shortTermTrainees: { ...p.training.shortTermTrainees, target: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.shortTermTrainees.duringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          shortTermTrainees: { ...p.training.shortTermTrainees, duringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.training.shortTermTrainees.cumulative}</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.training.shortTermTrainees.percentTarget)}
                </td>
              </tr>
              <tr>
                <td className="font-medium">(c) Others — Number of courses (e.g. EAP batches)</td>
                <td className="text-center text-slate-400">—</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.othersCoursesDuringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: { ...p.training, othersCoursesDuringMonth: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.training.othersCourses.cumulative}</td>
                <td className="text-center text-slate-400">—</td>
              </tr>
              <tr>
                <td className="font-medium">(c) Others — Number of trainees trained</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.othersTrainees.target}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          othersTrainees: { ...p.training.othersTrainees, target: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.othersTrainees.duringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          othersTrainees: { ...p.training.othersTrainees, duringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.training.othersTrainees.cumulative}</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.training.othersTrainees.percentTarget)}
                </td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td className="text-maroon-950">Total (a+b+c) — No. of courses</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.totalCoursesTarget}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: { ...p.training, totalCoursesTarget: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.training.totalCourses.duringMonth}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.training.totalCourses.cumulative}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {formatPercent(calculated.training.totalCourses.percentTarget)}
                </td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td className="text-maroon-950">Total (a+b+c) — No. of trainees</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.totalTraineesTarget}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: { ...p.training, totalTraineesTarget: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.training.totalTrainees.duringMonth}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.training.totalTrainees.cumulative}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {formatPercent(calculated.training.totalTrainees.percentTarget)}
                </td>
              </tr>
              <tr>
                <td className="font-medium">Seminars / Workshops — No.</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.seminarsCount.target}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          seminarsCount: { ...p.training.seminarsCount, target: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.seminarsCount.duringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          seminarsCount: { ...p.training.seminarsCount, duringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.training.seminarsCount.cumulative}</td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.training.seminarsCount.percentTarget)}
                </td>
              </tr>
              <tr>
                <td className="font-medium">Seminars / Workshops — Participants</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.seminarsParticipants.target}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          seminarsParticipants: { ...p.training.seminarsParticipants, target: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.seminarsParticipants.duringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        training: {
                          ...p.training,
                          seminarsParticipants: { ...p.training.seminarsParticipants, duringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">
                  {calculated.training.seminarsParticipants.cumulative}
                </td>
                <td className="mpr-readonly">
                  {formatPercent(calculated.training.seminarsParticipants.percentTarget)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BIFURCATION TABLES */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden space-y-4 pb-4">
        <SectionBanner
          id="sec-bifurcation"
          title="Trainees Trained Bifurcation Tables"
          subtitle={`Must reconcile with Total Trainees (During Month: ${calculated.training.totalTrainees.duringMonth}, Cumulative: ${calculated.training.totalTrainees.cumulative})`}
        />

        <div className="px-3 flex flex-wrap gap-2">
          <ReconcileBadge
            label="Social (Month)"
            actual={calculated.training.socialCategory.duringMonth.total}
            expected={calculated.training.totalTrainees.duringMonth}
          />
          <ReconcileBadge
            label="Gender (Month)"
            actual={calculated.training.gender.duringMonth.total}
            expected={calculated.training.totalTrainees.duringMonth}
          />
          <ReconcileBadge
            label="Education (Month)"
            actual={calculated.training.education.duringMonth.total}
            expected={calculated.training.totalTrainees.duringMonth}
          />
          <ReconcileBadge
            label="Age (Month)"
            actual={calculated.training.age.duringMonth.total}
            expected={calculated.training.totalTrainees.duringMonth}
          />
        </div>

        {/* 1. Social Category */}
        <div className="overflow-x-auto px-3">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[200px]">Social Category</th>
                <th>GEN</th>
                <th>SC</th>
                <th>ST</th>
                <th>OBC</th>
                <th>MIN.</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-semibold">During the Month</td>
                {(["gen", "sc", "st", "obc", "min"] as const).map((k) => (
                  <td key={k}>
                    <NumInput
                      integer
                      disabled={isLocked}
                      value={input.training.socialCategory[k]}
                      onChange={(v) =>
                        setInput((p) => ({
                          ...p,
                          training: {
                            ...p.training,
                            socialCategory: { ...p.training.socialCategory, [k]: v },
                          },
                        }))
                      }
                    />
                  </td>
                ))}
                <td className="mpr-readonly">
                  {calculated.training.socialCategory.duringMonth.total}
                </td>
              </tr>
              <tr>
                <td className="font-semibold">Cumulative</td>
                {(["gen", "sc", "st", "obc", "min"] as const).map((k) => (
                  <td key={k} className="mpr-readonly">
                    {calculated.training.socialCategory.cumulative[k]}
                  </td>
                ))}
                <td className="mpr-readonly">
                  {calculated.training.socialCategory.cumulative.total}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 2. Gender */}
        <div className="overflow-x-auto px-3">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[200px]">Gender</th>
                <th>MEN</th>
                <th>WOMEN</th>
                <th>TRANSGENDER</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-semibold">During the Month</td>
                {(["men", "women", "transgender"] as const).map((k) => (
                  <td key={k}>
                    <NumInput
                      integer
                      disabled={isLocked}
                      value={input.training.gender[k]}
                      onChange={(v) =>
                        setInput((p) => ({
                          ...p,
                          training: {
                            ...p.training,
                            gender: { ...p.training.gender, [k]: v },
                          },
                        }))
                      }
                    />
                  </td>
                ))}
                <td className="mpr-readonly">{calculated.training.gender.duringMonth.total}</td>
              </tr>
              <tr>
                <td className="font-semibold">Cumulative</td>
                {(["men", "women", "transgender"] as const).map((k) => (
                  <td key={k} className="mpr-readonly">
                    {calculated.training.gender.cumulative[k]}
                  </td>
                ))}
                <td className="mpr-readonly">{calculated.training.gender.cumulative.total}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 3. Educational Qualification */}
        <div className="overflow-x-auto px-3">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[220px]">Educational Qualification</th>
                <th className="w-32">During the Month</th>
                <th className="w-32">Cumulative</th>
              </tr>
            </thead>
            <tbody>
              {EDUCATION_LABELS.map(({ key, label }) => (
                <tr key={key}>
                  <td className="font-medium">{label}</td>
                  <td>
                    <NumInput
                      integer
                      disabled={isLocked}
                      value={input.training.education[key]}
                      onChange={(v) =>
                        setInput((p) => ({
                          ...p,
                          training: {
                            ...p.training,
                            education: { ...p.training.education, [key]: v },
                          },
                        }))
                      }
                    />
                  </td>
                  <td className="mpr-readonly">{calculated.training.education.cumulative[key]}</td>
                </tr>
              ))}
              <tr className="bg-maroon-50 font-bold">
                <td className="text-maroon-950">Total (All Educational Qualifications)</td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.training.education.duringMonth.total}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.training.education.cumulative.total}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 4. Age Categories & 5. PH */}
        <div className="overflow-x-auto px-3 space-y-4">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[200px]">Age Category</th>
                <th>15-20</th>
                <th>21-25</th>
                <th>26-30</th>
                <th>31-40</th>
                <th>Above 40</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-semibold">During the Month</td>
                {(["age15to20", "age21to25", "age26to30", "age31to40", "above40"] as const).map(
                  (k) => (
                    <td key={k}>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={input.training.age[k]}
                        onChange={(v) =>
                          setInput((p) => ({
                            ...p,
                            training: {
                              ...p.training,
                              age: { ...p.training.age, [k]: v },
                            },
                          }))
                        }
                      />
                    </td>
                  )
                )}
                <td className="mpr-readonly">{calculated.training.age.duringMonth.total}</td>
              </tr>
              <tr>
                <td className="font-semibold">Cumulative</td>
                {(["age15to20", "age21to25", "age26to30", "age31to40", "above40"] as const).map(
                  (k) => (
                    <td key={k} className="mpr-readonly">
                      {calculated.training.age.cumulative[k]}
                    </td>
                  )
                )}
                <td className="mpr-readonly">{calculated.training.age.cumulative.total}</td>
              </tr>
            </tbody>
          </table>

          <table className="mpr-table max-w-md">
            <thead>
              <tr>
                <th className="text-left">Persons with Disabilities (PH)</th>
                <th>During Month</th>
                <th>Cumulative</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">PH Trainees</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.training.ph}
                    onChange={(v) =>
                      setInput((p) => ({ ...p, training: { ...p.training, ph: v } }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.training.ph.cumulative}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BUDGET DETAILS */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
        <SectionBanner
          id="sec-budget"
          title="Budget Details — B.E. (Rs. in Lakh)"
          subtitle="Balance = Amount − Cumulative Utilization"
        />
        <div className="overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left min-w-[260px]">Budget Head</th>
                <th className="w-32">Amount (Rs. Lakh)</th>
                <th className="w-32">Utilization (During Month)</th>
                <th className="w-32">Utilization (Cumulative)</th>
                <th className="w-32">Balance (Rs. Lakh)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">(a) Carry forward from previous year</td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.budget.carryForward.amount}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        budget: {
                          ...p.budget,
                          carryForward: { ...p.budget.carryForward, amount: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.budget.carryForward.utilizationDuringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        budget: {
                          ...p.budget,
                          carryForward: { ...p.budget.carryForward, utilizationDuringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">
                  {formatMoney(calculated.budget.carryForward.utilizationCumulative)}
                </td>
                <td
                  className={`mpr-readonly ${
                    calculated.budget.carryForward.balance < 0 ? "text-red-700" : ""
                  }`}
                >
                  {formatMoney(calculated.budget.carryForward.balance)}
                </td>
              </tr>
              <tr>
                <td className="font-medium">(b) GIA Released during the year (Till Date)</td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.budget.giaReleased.amount}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        budget: {
                          ...p.budget,
                          giaReleased: { ...p.budget.giaReleased, amount: v },
                        },
                      }))
                    }
                  />
                </td>
                <td>
                  <NumInput
                    disabled={isLocked}
                    value={input.budget.giaReleased.utilizationDuringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        budget: {
                          ...p.budget,
                          giaReleased: { ...p.budget.giaReleased, utilizationDuringMonth: v },
                        },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">
                  {formatMoney(calculated.budget.giaReleased.utilizationCumulative)}
                </td>
                <td
                  className={`mpr-readonly ${
                    calculated.budget.giaReleased.balance < 0 ? "text-red-700" : ""
                  }`}
                >
                  {formatMoney(calculated.budget.giaReleased.balance)}
                </td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td className="text-maroon-950">Total Budget</td>
                <td className="mpr-readonly text-maroon-950">
                  {formatMoney(calculated.budget.total.amount)}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {formatMoney(calculated.budget.total.utilizationDuringMonth)}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {formatMoney(calculated.budget.total.utilizationCumulative)}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {formatMoney(calculated.budget.total.balance)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION D & E: STAFF STRENGTH & MACHINE PROCURED */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
          <SectionBanner id="sec-staff" code="D" title="Staff Strength" />
          <div className="overflow-x-auto">
            <table className="mpr-table">
              <thead>
                <tr>
                  <th className="text-left">Category</th>
                  <th>Group A</th>
                  <th>Group B</th>
                  <th>Group C</th>
                  <th>Group D</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold">Sanctioned</td>
                  {(["groupA", "groupB", "groupC", "groupD"] as const).map((g) => (
                    <td key={g}>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={input.staff.sanctioned[g]}
                        onChange={(v) =>
                          setInput((p) => ({
                            ...p,
                            staff: {
                              ...p.staff,
                              sanctioned: { ...p.staff.sanctioned, [g]: v },
                            },
                          }))
                        }
                      />
                    </td>
                  ))}
                  <td className="mpr-readonly">{calculated.staff.sanctioned.total}</td>
                </tr>
                <tr>
                  <td className="font-semibold">In Position</td>
                  {(["groupA", "groupB", "groupC", "groupD"] as const).map((g) => (
                    <td key={g}>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={input.staff.inPosition[g]}
                        onChange={(v) =>
                          setInput((p) => ({
                            ...p,
                            staff: {
                              ...p.staff,
                              inPosition: { ...p.staff.inPosition, [g]: v },
                            },
                          }))
                        }
                      />
                    </td>
                  ))}
                  <td className="mpr-readonly">{calculated.staff.inPosition.total}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
          <SectionBanner code="E" id="sec-machine" title="Machine Procured" />
          <div className="p-3">
            <table className="mpr-table">
              <thead>
                <tr>
                  <th>During the Month</th>
                  <th>Cumulative</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <NumInput
                      integer
                      disabled={isLocked}
                      value={input.machine.duringMonth}
                      onChange={(v) =>
                        setInput((p) => ({ ...p, machine: { duringMonth: v } }))
                      }
                    />
                  </td>
                  <td className="mpr-readonly">{calculated.machine.cumulative}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTIONS F-I: TEXT NARRATIVES */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
        <SectionBanner id="sec-text" code="F–I" title="Visits, Achievements, Shortfalls & Promotional Activities" />
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              {
                key: "visits" as const,
                code: "F",
                label: "Details of visits of MSME / Industries / Association / Institutions",
                rows: 4,
              },
              {
                key: "achievements" as const,
                code: "G",
                label: "Significant achievements, if any, including new initiatives taken",
                rows: 6,
              },
              {
                key: "shortfalls" as const,
                code: "H",
                label: "Shortfalls if any (with reasons)",
                rows: 3,
              },
              {
                key: "promotionalActivities" as const,
                code: "I",
                label: "Promotional Activities",
                rows: 3,
              },
            ] as const
          ).map((item) => (
            <div key={item.key} className="space-y-1">
              <label className="block text-xs font-bold text-slate-800">
                <span className="inline-block rounded bg-maroon-100 text-maroon-900 px-1.5 py-0.5 mr-1.5">
                  {item.code}
                </span>
                {item.label}
              </label>
              <textarea
                rows={item.rows}
                disabled={isLocked}
                value={input.textSections[item.key]}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    textSections: { ...p.textSections, [item.key]: e.target.value },
                  }))
                }
                placeholder={`Enter ${item.label.toLowerCase()}...`}
                className="mpr-input-text disabled:opacity-65 disabled:bg-slate-100"
              />
            </div>
          ))}
        </div>
      </section>

      {/* NSQF SECTION */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
        <SectionBanner
          id="sec-nsqf"
          title="Trainees Trained (NSQF / NON-NSQF / Exempted)"
          subtitle="Must reconcile with Section C Total Trainees"
        />
        <div className="px-3 pt-2.5">
          <ReconcileBadge
            label="NSQF Total (Month)"
            actual={calculated.nsqf.total.duringMonth}
            expected={calculated.training.totalTrainees.duringMonth}
          />
        </div>
        <div className="overflow-x-auto mt-2">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="w-16">S.No.</th>
                <th className="text-left min-w-[260px]">Trainees Trained Under</th>
                <th className="w-36">During the Month</th>
                <th className="w-36">Cumulative (up to the month)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-center font-semibold">(i)</td>
                <td>NSQF (NSQF Compliance, AICTE/NCVT/SCVTC Courses)</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.nsqf.nsqfDuringMonth}
                    onChange={(v) =>
                      setInput((p) => ({ ...p, nsqf: { ...p.nsqf, nsqfDuringMonth: v } }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.nsqf.nsqf.cumulative}</td>
              </tr>
              <tr>
                <td className="text-center font-semibold">(ii)</td>
                <td>NSQF exempted courses - 26 courses</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.nsqf.nsqfExemptedDuringMonth}
                    onChange={(v) =>
                      setInput((p) => ({
                        ...p,
                        nsqf: { ...p.nsqf, nsqfExemptedDuringMonth: v },
                      }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.nsqf.nsqfExempted.cumulative}</td>
              </tr>
              <tr>
                <td className="text-center font-semibold">(iii)</td>
                <td>Non NSQF (all other short term / tailor made courses)</td>
                <td>
                  <NumInput
                    integer
                    disabled={isLocked}
                    value={input.nsqf.nonNsqfDuringMonth}
                    onChange={(v) =>
                      setInput((p) => ({ ...p, nsqf: { ...p.nsqf, nonNsqfDuringMonth: v } }))
                    }
                  />
                </td>
                <td className="mpr-readonly">{calculated.nsqf.nonNsqf.cumulative}</td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td colSpan={2} className="text-maroon-950">
                  Total Trainees Trained (NSQF / Exempted / Non-NSQF)
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.nsqf.total.duringMonth}
                </td>
                <td className="mpr-readonly text-maroon-950">
                  {calculated.nsqf.total.cumulative}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* PLACEMENT SECTION */}
      <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
        <SectionBanner
          id="sec-placement"
          title="Placement Section"
          subtitle="All 8 categories across NSQF, NSQF Exempted & Non-NSQF"
        />
        <div className="overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th rowSpan={2} className="w-12">
                  S.No.
                </th>
                <th rowSpan={2} className="text-left min-w-[260px]">
                  Name
                </th>
                <th colSpan={2}>NSQF</th>
                <th colSpan={2}>NSQF Exempted</th>
                <th colSpan={2}>Non-NSQF</th>
              </tr>
              <tr>
                <th className="w-24">During Month</th>
                <th className="w-24">Cumulative</th>
                <th className="w-24">During Month</th>
                <th className="w-24">Cumulative</th>
                <th className="w-24">During Month</th>
                <th className="w-24">Cumulative</th>
              </tr>
            </thead>
            <tbody>
              {PLACEMENT_CATEGORIES.map((cat) => {
                const inpRow = input.placement[cat.key];
                const calcRow = calculated.placement[cat.key];
                return (
                  <tr key={cat.key}>
                    <td className="text-center font-semibold">{cat.roman}</td>
                    <td className="font-medium">{cat.label}</td>
                    <td>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={inpRow.nsqf}
                        onChange={(v) =>
                          setInput((p) => ({
                            ...p,
                            placement: {
                              ...p.placement,
                              [cat.key]: { ...p.placement[cat.key], nsqf: v },
                            },
                          }))
                        }
                      />
                    </td>
                    <td className="mpr-readonly">{calcRow.nsqf.cumulative}</td>
                    <td>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={inpRow.nsqfExempted}
                        onChange={(v) =>
                          setInput((p) => ({
                            ...p,
                            placement: {
                              ...p.placement,
                              [cat.key]: { ...p.placement[cat.key], nsqfExempted: v },
                            },
                          }))
                        }
                      />
                    </td>
                    <td className="mpr-readonly">{calcRow.nsqfExempted.cumulative}</td>
                    <td>
                      <NumInput
                        integer
                        disabled={isLocked}
                        value={inpRow.nonNsqf}
                        onChange={(v) =>
                          setInput((p) => ({
                            ...p,
                            placement: {
                              ...p.placement,
                              [cat.key]: { ...p.placement[cat.key], nonNsqf: v },
                            },
                          }))
                        }
                      />
                    </td>
                    <td className="mpr-readonly">{calcRow.nonNsqf.cumulative}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
