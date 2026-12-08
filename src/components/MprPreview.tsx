"use client";

import Link from "next/link";
import { ArrowLeft, Download, Printer } from "lucide-react";
import {
  CENTRE_SHORT_NAME,
  EDUCATION_LABELS,
  getMonthName,
  PLACEMENT_CATEGORIES,
} from "@/lib/mpr/constants";
import type { ReportRecordDTO } from "@/lib/mpr/report-service";
import { formatMoney, formatPercent } from "./mpr/FormPrimitives";

export function MprPreview({ report }: { report: ReportRecordDTO }) {
  const { month, year, financialYear, status, inputData, calculatedData } = report;
  const c = calculatedData;

  const renderFinancialRows = (
    basisLabel: string,
    basis: typeof c.financial.cash
  ) => (
    <>
      <tr className="bg-slate-50">
        <td colSpan={6} className="font-bold text-slate-900">
          Revenue Earning &mdash; {basisLabel} (Rs. in Lakh)
        </td>
      </tr>
      {[
        { label: "Training", item: basis.training, indent: false },
        { label: "Production (Tooling + Other Job Work)", item: basis.production, indent: false, bold: true },
        { label: "(a) Tooling", item: basis.tooling, indent: true },
        { label: "(b) Other Job Work", item: basis.otherJobWork, indent: true },
        { label: "Consultancy", item: basis.consultancy, indent: false },
        { label: "Misc.", item: basis.misc, indent: false },
        { label: "Testing / Calibration / Services", item: basis.testing, indent: false },
      ].map((row) => (
        <tr key={`${basisLabel}-${row.label}`}>
          <td className={row.indent ? "pl-6" : row.bold ? "font-semibold" : ""}>
            {row.label}
          </td>
          <td className="text-right tabular-nums">
            {row.item.target > 0 ? formatMoney(row.item.target) : ""}
          </td>
          <td className="text-right tabular-nums">{formatMoney(row.item.duringMonth)}</td>
          <td className="text-right tabular-nums">{formatMoney(row.item.cumulative)}</td>
          <td className="text-right tabular-nums">{formatPercent(row.item.percentTarget)}</td>
        </tr>
      ))}
      <tr className="bg-maroon-50 font-bold">
        <td>Total ({basisLabel})</td>
        <td className="text-right tabular-nums">{formatMoney(basis.totalIncome.target)}</td>
        <td className="text-right tabular-nums">{formatMoney(basis.totalIncome.duringMonth)}</td>
        <td className="text-right tabular-nums">{formatMoney(basis.totalIncome.cumulative)}</td>
        <td className="text-right tabular-nums">{formatPercent(basis.totalIncome.percentTarget)}</td>
      </tr>
    </>
  );

  return (
    <div className="space-y-4 pb-10">
      {/* Toolbar */}
      <div className="no-print bg-white rounded-md border border-slate-200 shadow-sm p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            href={`/reports/${report.id}`}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Editing
          </Link>
          <span className="text-xs text-slate-500">
            Status: <strong>{status}</strong> &bull; FY {financialYear}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded border border-maroon-800 bg-white hover:bg-maroon-50 text-maroon-900 px-3 py-1.5 text-xs sm:text-sm font-semibold"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <a
            href={`/api/reports/${report.id}/export`}
            className="inline-flex items-center gap-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs sm:text-sm font-semibold"
          >
            <Download className="h-4 w-4" />
            Download Excel (.xlsx)
          </a>
        </div>
      </div>

      {/* Printable Official MPR Document */}
      <div className="print-area bg-white rounded-md border border-slate-300 shadow-sm p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="text-center border-b-2 border-maroon-900 pb-3">
          <h1 className="text-lg font-bold text-maroon-950">{CENTRE_SHORT_NAME}</h1>
          <h2 className="text-base font-bold text-slate-900">
            Monthly Progress Report of {getMonthName(month)} {year}
          </h2>
          <p className="text-xs text-slate-600">
            Financial Year: {financialYear} &bull; Status: {status}
          </p>
        </div>

        {/* Section A: Financial */}
        <div className="print-break-inside-avoid overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left">A. Financial Cash Basis / Accrual Basis</th>
                <th>Target</th>
                <th>During the Month</th>
                <th>Cumulative Upto the Month</th>
                <th>%age w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              {renderFinancialRows("Cash Basis", c.financial.cash)}
              {renderFinancialRows("Accrual Basis", c.financial.accrual)}
              <tr>
                <td className="font-semibold">Revenue Expenditure — Cash Basis</td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.cash.expenditure.target)}
                </td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.cash.expenditure.duringMonth)}
                </td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.cash.expenditure.cumulative)}
                </td>
                <td className="text-right tabular-nums">
                  {formatPercent(c.financial.cash.expenditure.percentTarget)}
                </td>
              </tr>
              <tr>
                <td className="font-semibold">Revenue Expenditure — Accrual Basis</td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.accrual.expenditure.target)}
                </td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.accrual.expenditure.duringMonth)}
                </td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.accrual.expenditure.cumulative)}
                </td>
                <td className="text-right tabular-nums">
                  {formatPercent(c.financial.accrual.expenditure.percentTarget)}
                </td>
              </tr>
              <tr>
                <td className="font-semibold">Excess of income over expenditure — Cash Basis</td>
                <td></td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.cash.excessIncome.duringMonth)}
                </td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.cash.excessIncome.cumulative)}
                </td>
                <td></td>
              </tr>
              <tr>
                <td className="font-semibold">Excess of income over expenditure — Accrual Basis</td>
                <td></td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.accrual.excessIncome.duringMonth)}
                </td>
                <td className="text-right tabular-nums">
                  {formatMoney(c.financial.accrual.excessIncome.cumulative)}
                </td>
                <td></td>
              </tr>
              <tr>
                <td className="font-semibold">%age recovery — Cash Basis</td>
                <td></td>
                <td className="text-right tabular-nums">
                  {formatPercent(c.financial.cash.percentRecovery.duringMonth)}
                </td>
                <td className="text-right tabular-nums">
                  {formatPercent(c.financial.cash.percentRecovery.cumulative)}
                </td>
                <td></td>
              </tr>
              <tr>
                <td className="font-semibold">%age recovery — Accrual Basis</td>
                <td></td>
                <td className="text-right tabular-nums">
                  {formatPercent(c.financial.accrual.percentRecovery.duringMonth)}
                </td>
                <td className="text-right tabular-nums">
                  {formatPercent(c.financial.accrual.percentRecovery.cumulative)}
                </td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section B: Physical */}
        <div className="print-break-inside-avoid overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left">B. PHYSICAL — Number of Unit Benefited</th>
                <th>Target</th>
                <th>During the Month</th>
                <th>Cumulative Upto Month</th>
                <th>%age w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>(a)(i) Tooling Work — MSMEs (Nos.)</td>
                <td className="text-right">{c.physical.toolingMsmeNos.target || ""}</td>
                <td className="text-right">{c.physical.toolingMsmeNos.duringMonth}</td>
                <td className="text-right">{c.physical.toolingMsmeNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.toolingMsmeNos.percentTarget)}</td>
              </tr>
              <tr>
                <td className="pl-6">Values (Rs. In Lakh)</td>
                <td></td>
                <td className="text-right">{formatMoney(c.physical.toolingMsmeValue.duringMonth)}</td>
                <td className="text-right">{formatMoney(c.physical.toolingMsmeValue.cumulative)}</td>
                <td></td>
              </tr>
              <tr>
                <td>(a)(ii) Tooling Work — Others (Nos.)</td>
                <td className="text-right">{c.physical.toolingOthersNos.target || ""}</td>
                <td className="text-right">{c.physical.toolingOthersNos.duringMonth}</td>
                <td className="text-right">{c.physical.toolingOthersNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.toolingOthersNos.percentTarget)}</td>
              </tr>
              <tr>
                <td className="pl-6">Values (Rs. In Lakh)</td>
                <td></td>
                <td className="text-right">{formatMoney(c.physical.toolingOthersValue.duringMonth)}</td>
                <td className="text-right">{formatMoney(c.physical.toolingOthersValue.cumulative)}</td>
                <td></td>
              </tr>
              <tr>
                <td>(b)(i) Other Job Work — MSMEs (Nos.)</td>
                <td className="text-right">{c.physical.jobWorkMsmeNos.target || ""}</td>
                <td className="text-right">{c.physical.jobWorkMsmeNos.duringMonth}</td>
                <td className="text-right">{c.physical.jobWorkMsmeNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.jobWorkMsmeNos.percentTarget)}</td>
              </tr>
              <tr>
                <td className="pl-6">Values (Rs. In Lakh)</td>
                <td></td>
                <td className="text-right">{formatMoney(c.physical.jobWorkMsmeValue.duringMonth)}</td>
                <td className="text-right">{formatMoney(c.physical.jobWorkMsmeValue.cumulative)}</td>
                <td></td>
              </tr>
              <tr>
                <td>(b)(ii) Other Job Work — Others (Nos.)</td>
                <td className="text-right">{c.physical.jobWorkOthersNos.target || ""}</td>
                <td className="text-right">{c.physical.jobWorkOthersNos.duringMonth}</td>
                <td className="text-right">{c.physical.jobWorkOthersNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.jobWorkOthersNos.percentTarget)}</td>
              </tr>
              <tr>
                <td className="pl-6">Values (Rs. In Lakh)</td>
                <td></td>
                <td className="text-right">{formatMoney(c.physical.jobWorkOthersValue.duringMonth)}</td>
                <td className="text-right">{formatMoney(c.physical.jobWorkOthersValue.cumulative)}</td>
                <td></td>
              </tr>
              <tr>
                <td>(c)(i) Consultancies — MSMEs</td>
                <td className="text-right">{c.physical.consultancyMsmeNos.target || ""}</td>
                <td className="text-right">{c.physical.consultancyMsmeNos.duringMonth}</td>
                <td className="text-right">{c.physical.consultancyMsmeNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.consultancyMsmeNos.percentTarget)}</td>
              </tr>
              <tr>
                <td>(c)(ii) Consultancies — Others</td>
                <td className="text-right">{c.physical.consultancyOthersNos.target || ""}</td>
                <td className="text-right">{c.physical.consultancyOthersNos.duringMonth}</td>
                <td className="text-right">{c.physical.consultancyOthersNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.consultancyOthersNos.percentTarget)}</td>
              </tr>
              <tr>
                <td>(d) Any Others</td>
                <td className="text-right">{c.physical.anyOthersNos.target || ""}</td>
                <td className="text-right">{c.physical.anyOthersNos.duringMonth}</td>
                <td className="text-right">{c.physical.anyOthersNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.anyOthersNos.percentTarget)}</td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td>Total (a+b+c+d) — Nos.</td>
                <td className="text-right">{c.physical.totalNos.target || ""}</td>
                <td className="text-right">{c.physical.totalNos.duringMonth}</td>
                <td className="text-right">{c.physical.totalNos.cumulative}</td>
                <td className="text-right">{formatPercent(c.physical.totalNos.percentTarget)}</td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td>Total (a+b+c+d) — Values (Rs. In Lakh)</td>
                <td></td>
                <td className="text-right">{formatMoney(c.physical.totalValue.duringMonth)}</td>
                <td className="text-right">{formatMoney(c.physical.totalValue.cumulative)}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section C: Training */}
        <div className="print-break-inside-avoid space-y-3 overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th colSpan={6} className="text-left">
                  C. Training Activities — (a) Long Term Courses
                </th>
              </tr>
              <tr>
                <th>Sl. No</th>
                <th className="text-left">Name of the Program</th>
                <th>Target</th>
                <th>During the Month</th>
                <th>Up to Month</th>
                <th>%age w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              {c.training.longTermCourses.map((row) => (
                <tr key={row.slNo}>
                  <td className="text-center">{row.slNo}</td>
                  <td>{row.programName || "—"}</td>
                  <td className="text-right">{row.target || ""}</td>
                  <td className="text-right">{row.duringMonth}</td>
                  <td className="text-right">{row.cumulative}</td>
                  <td className="text-right">{formatPercent(row.percentTarget)}</td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td colSpan={2}>Total Long Term</td>
                <td className="text-right">{c.training.longTermTotal.target || ""}</td>
                <td className="text-right">{c.training.longTermTotal.duringMonth}</td>
                <td className="text-right">{c.training.longTermTotal.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.longTermTotal.percentTarget)}</td>
              </tr>
            </tbody>
          </table>

          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left">Short Term, Others &amp; Seminars</th>
                <th>Target</th>
                <th>During the Month</th>
                <th>Cumulative Upto Month</th>
                <th>%age w.r.t. Target</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>(b)(i) Short Term — Number of courses completed</td>
                <td className="text-right">{c.training.shortTermCourses.target || ""}</td>
                <td className="text-right">{c.training.shortTermCourses.duringMonth}</td>
                <td className="text-right">{c.training.shortTermCourses.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.shortTermCourses.percentTarget)}</td>
              </tr>
              <tr>
                <td>(b)(ii) Short Term — Number of trainees trained</td>
                <td className="text-right">{c.training.shortTermTrainees.target || ""}</td>
                <td className="text-right">{c.training.shortTermTrainees.duringMonth}</td>
                <td className="text-right">{c.training.shortTermTrainees.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.shortTermTrainees.percentTarget)}</td>
              </tr>
              <tr>
                <td>(c) Others — Trainees trained</td>
                <td className="text-right">{c.training.othersTrainees.target || ""}</td>
                <td className="text-right">{c.training.othersTrainees.duringMonth}</td>
                <td className="text-right">{c.training.othersTrainees.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.othersTrainees.percentTarget)}</td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td>Total (a+b+c) — No. of courses</td>
                <td className="text-right">{c.training.totalCourses.target || ""}</td>
                <td className="text-right">{c.training.totalCourses.duringMonth}</td>
                <td className="text-right">{c.training.totalCourses.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.totalCourses.percentTarget)}</td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td>Total (a+b+c) — No. of trainees</td>
                <td className="text-right">{c.training.totalTrainees.target || ""}</td>
                <td className="text-right">{c.training.totalTrainees.duringMonth}</td>
                <td className="text-right">{c.training.totalTrainees.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.totalTrainees.percentTarget)}</td>
              </tr>
              <tr>
                <td>Seminars / Workshops — No.</td>
                <td className="text-right">{c.training.seminarsCount.target || ""}</td>
                <td className="text-right">{c.training.seminarsCount.duringMonth}</td>
                <td className="text-right">{c.training.seminarsCount.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.seminarsCount.percentTarget)}</td>
              </tr>
              <tr>
                <td>Seminars / Workshops — Participants</td>
                <td className="text-right">{c.training.seminarsParticipants.target || ""}</td>
                <td className="text-right">{c.training.seminarsParticipants.duringMonth}</td>
                <td className="text-right">{c.training.seminarsParticipants.cumulative}</td>
                <td className="text-right">{formatPercent(c.training.seminarsParticipants.percentTarget)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bifurcations */}
        <div className="print-break-inside-avoid space-y-3 overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left">Trainees Trained (Social Category)</th>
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
                <td className="text-right">{c.training.socialCategory.duringMonth.gen}</td>
                <td className="text-right">{c.training.socialCategory.duringMonth.sc}</td>
                <td className="text-right">{c.training.socialCategory.duringMonth.st}</td>
                <td className="text-right">{c.training.socialCategory.duringMonth.obc}</td>
                <td className="text-right">{c.training.socialCategory.duringMonth.min}</td>
                <td className="text-right font-bold">{c.training.socialCategory.duringMonth.total}</td>
              </tr>
              <tr>
                <td className="font-semibold">Cumulative</td>
                <td className="text-right">{c.training.socialCategory.cumulative.gen}</td>
                <td className="text-right">{c.training.socialCategory.cumulative.sc}</td>
                <td className="text-right">{c.training.socialCategory.cumulative.st}</td>
                <td className="text-right">{c.training.socialCategory.cumulative.obc}</td>
                <td className="text-right">{c.training.socialCategory.cumulative.min}</td>
                <td className="text-right font-bold">{c.training.socialCategory.cumulative.total}</td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <table className="mpr-table">
              <thead>
                <tr>
                  <th className="text-left">Gender</th>
                  <th>MEN</th>
                  <th>WOMEN</th>
                  <th>TRANSGENDER</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold">During Month</td>
                  <td className="text-right">{c.training.gender.duringMonth.men}</td>
                  <td className="text-right">{c.training.gender.duringMonth.women}</td>
                  <td className="text-right">{c.training.gender.duringMonth.transgender}</td>
                  <td className="text-right font-bold">{c.training.gender.duringMonth.total}</td>
                </tr>
                <tr>
                  <td className="font-semibold">Cumulative</td>
                  <td className="text-right">{c.training.gender.cumulative.men}</td>
                  <td className="text-right">{c.training.gender.cumulative.women}</td>
                  <td className="text-right">{c.training.gender.cumulative.transgender}</td>
                  <td className="text-right font-bold">{c.training.gender.cumulative.total}</td>
                </tr>
              </tbody>
            </table>

            <table className="mpr-table">
              <thead>
                <tr>
                  <th className="text-left">Age Category</th>
                  <th>15-20</th>
                  <th>21-25</th>
                  <th>26-30</th>
                  <th>31-40</th>
                  <th>&gt;40</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold">Month</td>
                  <td className="text-right">{c.training.age.duringMonth.age15to20}</td>
                  <td className="text-right">{c.training.age.duringMonth.age21to25}</td>
                  <td className="text-right">{c.training.age.duringMonth.age26to30}</td>
                  <td className="text-right">{c.training.age.duringMonth.age31to40}</td>
                  <td className="text-right">{c.training.age.duringMonth.above40}</td>
                  <td className="text-right font-bold">{c.training.age.duringMonth.total}</td>
                </tr>
                <tr>
                  <td className="font-semibold">Cum.</td>
                  <td className="text-right">{c.training.age.cumulative.age15to20}</td>
                  <td className="text-right">{c.training.age.cumulative.age21to25}</td>
                  <td className="text-right">{c.training.age.cumulative.age26to30}</td>
                  <td className="text-right">{c.training.age.cumulative.age31to40}</td>
                  <td className="text-right">{c.training.age.cumulative.above40}</td>
                  <td className="text-right font-bold">{c.training.age.cumulative.total}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left">Educational Qualification</th>
                <th>During the Month</th>
                <th>Cumulative</th>
                <th className="text-left">Persons with Disabilities (PH)</th>
                <th>During Month</th>
                <th>Cumulative</th>
              </tr>
            </thead>
            <tbody>
              {EDUCATION_LABELS.map((edu, idx) => (
                <tr key={edu.key}>
                  <td>{edu.label}</td>
                  <td className="text-right">{c.training.education.duringMonth[edu.key]}</td>
                  <td className="text-right">{c.training.education.cumulative[edu.key]}</td>
                  {idx === 0 ? (
                    <>
                      <td rowSpan={EDUCATION_LABELS.length + 1} className="align-top font-semibold">
                        PH Trainees
                      </td>
                      <td rowSpan={EDUCATION_LABELS.length + 1} className="align-top text-right">
                        {c.training.ph.duringMonth}
                      </td>
                      <td rowSpan={EDUCATION_LABELS.length + 1} className="align-top text-right font-bold">
                        {c.training.ph.cumulative}
                      </td>
                    </>
                  ) : null}
                </tr>
              ))}
              <tr className="bg-maroon-50 font-bold">
                <td>Total (Education)</td>
                <td className="text-right">{c.training.education.duringMonth.total}</td>
                <td className="text-right">{c.training.education.cumulative.total}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Budget, Staff, Machine */}
        <div className="print-break-inside-avoid space-y-3 overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="text-left">Budget B.E. (Rs. Lakh)</th>
                <th>Amount (Rs. Lakh)</th>
                <th>Utilization (During Month)</th>
                <th>Utilization (Cumulative)</th>
                <th>Balance (Rs. Lakh)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>(a) Carry forward from previous year</td>
                <td className="text-right">{formatMoney(c.budget.carryForward.amount)}</td>
                <td className="text-right">{formatMoney(c.budget.carryForward.utilizationDuringMonth)}</td>
                <td className="text-right">{formatMoney(c.budget.carryForward.utilizationCumulative)}</td>
                <td className="text-right">{formatMoney(c.budget.carryForward.balance)}</td>
              </tr>
              <tr>
                <td>(b) GIA Released during the year (Till Date)</td>
                <td className="text-right">{formatMoney(c.budget.giaReleased.amount)}</td>
                <td className="text-right">{formatMoney(c.budget.giaReleased.utilizationDuringMonth)}</td>
                <td className="text-right">{formatMoney(c.budget.giaReleased.utilizationCumulative)}</td>
                <td className="text-right">{formatMoney(c.budget.giaReleased.balance)}</td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td>Total</td>
                <td className="text-right">{formatMoney(c.budget.total.amount)}</td>
                <td className="text-right">{formatMoney(c.budget.total.utilizationDuringMonth)}</td>
                <td className="text-right">{formatMoney(c.budget.total.utilizationCumulative)}</td>
                <td className="text-right">{formatMoney(c.budget.total.balance)}</td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <table className="mpr-table">
              <thead>
                <tr>
                  <th className="text-left">D. Staff Strength</th>
                  <th>A</th>
                  <th>B</th>
                  <th>C</th>
                  <th>D</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold">Sanctioned</td>
                  <td className="text-right">{c.staff.sanctioned.groupA}</td>
                  <td className="text-right">{c.staff.sanctioned.groupB}</td>
                  <td className="text-right">{c.staff.sanctioned.groupC}</td>
                  <td className="text-right">{c.staff.sanctioned.groupD}</td>
                  <td className="text-right font-bold">{c.staff.sanctioned.total}</td>
                </tr>
                <tr>
                  <td className="font-semibold">In Position</td>
                  <td className="text-right">{c.staff.inPosition.groupA}</td>
                  <td className="text-right">{c.staff.inPosition.groupB}</td>
                  <td className="text-right">{c.staff.inPosition.groupC}</td>
                  <td className="text-right">{c.staff.inPosition.groupD}</td>
                  <td className="text-right font-bold">{c.staff.inPosition.total}</td>
                </tr>
              </tbody>
            </table>

            <table className="mpr-table">
              <thead>
                <tr>
                  <th className="text-left">E. Machine Procured</th>
                  <th>During the Month</th>
                  <th>Cumulative</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold">Machines Procured</td>
                  <td className="text-right">{c.machine.duringMonth}</td>
                  <td className="text-right font-bold">{c.machine.cumulative}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Sections F-I */}
        <div className="print-break-inside-avoid overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="w-12">Sec.</th>
                <th className="w-60 text-left">Particulars</th>
                <th className="text-left">Details</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-center font-bold">F</td>
                <td className="font-semibold">Details of visits of MSME / Industries / Association / Institutions</td>
                <td className="whitespace-pre-wrap">{inputData.textSections.visits || "—"}</td>
              </tr>
              <tr>
                <td className="text-center font-bold">G</td>
                <td className="font-semibold">Significant achievements, if any, including new initiatives taken</td>
                <td className="whitespace-pre-wrap">{inputData.textSections.achievements || "—"}</td>
              </tr>
              <tr>
                <td className="text-center font-bold">H</td>
                <td className="font-semibold">Shortfalls if any (with reasons)</td>
                <td className="whitespace-pre-wrap">{inputData.textSections.shortfalls || "—"}</td>
              </tr>
              <tr>
                <td className="text-center font-bold">I</td>
                <td className="font-semibold">Promotional Activities</td>
                <td className="whitespace-pre-wrap">
                  {inputData.textSections.promotionalActivities || "—"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* NSQF & Placement */}
        <div className="print-break-inside-avoid space-y-3 overflow-x-auto">
          <table className="mpr-table">
            <thead>
              <tr>
                <th className="w-12">S.No.</th>
                <th className="text-left">Trainees Trained (NSQF / NON-NSQF / Exempted)</th>
                <th>During the Month</th>
                <th>Cumulative (up to the month)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-center">(i)</td>
                <td>NSQF (NSQF Compliance, AICTE/NCVT/SCVTC Courses)</td>
                <td className="text-right">{c.nsqf.nsqf.duringMonth}</td>
                <td className="text-right">{c.nsqf.nsqf.cumulative}</td>
              </tr>
              <tr>
                <td className="text-center">(ii)</td>
                <td>NSQF exempted courses - 26 courses</td>
                <td className="text-right">{c.nsqf.nsqfExempted.duringMonth}</td>
                <td className="text-right">{c.nsqf.nsqfExempted.cumulative}</td>
              </tr>
              <tr>
                <td className="text-center">(iii)</td>
                <td>Non NSQF (all other short term / tailor made courses)</td>
                <td className="text-right">{c.nsqf.nonNsqf.duringMonth}</td>
                <td className="text-right">{c.nsqf.nonNsqf.cumulative}</td>
              </tr>
              <tr className="bg-maroon-50 font-bold">
                <td colSpan={2}>Total</td>
                <td className="text-right">{c.nsqf.total.duringMonth}</td>
                <td className="text-right">{c.nsqf.total.cumulative}</td>
              </tr>
            </tbody>
          </table>

          <table className="mpr-table">
            <thead>
              <tr>
                <th rowSpan={2} className="w-12">S.No.</th>
                <th rowSpan={2} className="text-left">Placement Section</th>
                <th colSpan={2}>NSQF</th>
                <th colSpan={2}>NSQF Exempted</th>
                <th colSpan={2}>Non-NSQF</th>
              </tr>
              <tr>
                <th>During Month</th>
                <th>Cumulative</th>
                <th>During Month</th>
                <th>Cumulative</th>
                <th>During Month</th>
                <th>Cumulative</th>
              </tr>
            </thead>
            <tbody>
              {PLACEMENT_CATEGORIES.map((cat) => {
                const row = c.placement[cat.key];
                return (
                  <tr key={cat.key}>
                    <td className="text-center">{cat.roman}</td>
                    <td>{cat.label}</td>
                    <td className="text-right">{row.nsqf.duringMonth}</td>
                    <td className="text-right">{row.nsqf.cumulative}</td>
                    <td className="text-right">{row.nsqfExempted.duringMonth}</td>
                    <td className="text-right">{row.nsqfExempted.cumulative}</td>
                    <td className="text-right">{row.nonNsqf.duringMonth}</td>
                    <td className="text-right">{row.nonNsqf.cumulative}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
