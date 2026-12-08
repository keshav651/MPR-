"use client";

import { ChevronDown, ChevronRight, Info } from "lucide-react";
import { useState } from "react";
import { EDUCATION_LABELS, PLACEMENT_CATEGORIES } from "@/lib/mpr/constants";
import type { MprOpeningBalances } from "@/lib/mpr/types";
import { NumInput } from "./FormPrimitives";

interface OpeningBalancesEditorProps {
  opening: MprOpeningBalances;
  onChange: (next: MprOpeningBalances) => void;
  disabled: boolean;
}

export function OpeningBalancesEditor({
  opening,
  onChange,
  disabled,
}: OpeningBalancesEditorProps) {
  const [expanded, setExpanded] = useState(false);

  const updateFin = (
    basis: "cash" | "accrual",
    field: keyof MprOpeningBalances["financial"]["cash"],
    val: number
  ) => {
    onChange({
      ...opening,
      financial: {
        ...opening.financial,
        [basis]: {
          ...opening.financial[basis],
          [field]: val,
        },
      },
    });
  };

  return (
    <div className="bg-amber-50/60 border border-amber-300 rounded-md overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-4 py-2.5 flex items-center justify-between text-left bg-amber-100/70 hover:bg-amber-100"
      >
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-amber-800 shrink-0" />
          <div>
            <div className="text-xs sm:text-sm font-bold text-amber-950">
              Opening Balances (Previous Month Closing Figures)
            </div>
            <div className="text-xs text-amber-800">
              No previous month report exists in PostgreSQL for this Financial Year. Click to review or enter closing cumulative figures from the prior month.
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronDown className="h-4 w-4 text-amber-900" />
        ) : (
          <ChevronRight className="h-4 w-4 text-amber-900" />
        )}
      </button>

      {expanded && (
        <div className="p-4 space-y-4 bg-white border-t border-amber-200 text-xs">
          {/* Financial Opening */}
          <div>
            <h4 className="font-bold text-slate-800 mb-2">
              A. Financial Cumulative Up to Previous Month (Rs. Lakh)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {(
                [
                  ["training", "Training"],
                  ["tooling", "Tooling"],
                  ["otherJobWork", "Job Work"],
                  ["consultancy", "Consultancy"],
                  ["misc", "Misc."],
                  ["testing", "Testing"],
                  ["expenditure", "Expenditure"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1 border border-slate-200 rounded p-2">
                  <div className="font-semibold text-slate-700">{label}</div>
                  <label className="block text-[11px] text-slate-500">Cash</label>
                  <NumInput
                    value={opening.financial.cash[key]}
                    onChange={(v) => updateFin("cash", key, v)}
                    disabled={disabled}
                  />
                  <label className="block text-[11px] text-slate-500">Accrual</label>
                  <NumInput
                    value={opening.financial.accrual[key]}
                    onChange={(v) => updateFin("accrual", key, v)}
                    disabled={disabled}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Physical Opening */}
          <div>
            <h4 className="font-bold text-slate-800 mb-2">
              B. Physical Cumulative Up to Previous Month
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
              {(
                [
                  ["toolingMsmeNos", "Tooling MSME Nos", true],
                  ["toolingMsmeValue", "Tooling MSME Val", false],
                  ["toolingOthersNos", "Tooling Oth Nos", true],
                  ["toolingOthersValue", "Tooling Oth Val", false],
                  ["jobWorkMsmeNos", "JobWork MSME Nos", true],
                  ["jobWorkMsmeValue", "JobWork MSME Val", false],
                  ["jobWorkOthersNos", "JobWork Oth Nos", true],
                  ["jobWorkOthersValue", "JobWork Oth Val", false],
                  ["consultancyMsmeNos", "Consultancy MSME", true],
                  ["consultancyOthersNos", "Consultancy Oth", true],
                  ["anyOthersNos", "Any Others Nos", true],
                ] as const
              ).map(([key, label, isInt]) => (
                <div key={key}>
                  <label className="block text-[11px] text-slate-600 mb-0.5">{label}</label>
                  <NumInput
                    integer={isInt}
                    value={opening.physical[key]}
                    disabled={disabled}
                    onChange={(v) =>
                      onChange({
                        ...opening,
                        physical: { ...opening.physical, [key]: v },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Training & Bifurcations Opening */}
          <div>
            <h4 className="font-bold text-slate-800 mb-2">
              C. Training &amp; Bifurcations Cumulative Up to Previous Month
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3">
              <div>
                <label className="block text-[11px] text-slate-600">LT Course 1</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.longTermCourses[0]}
                  onChange={(v) => {
                    const next: [number, number, number] = [
                      ...opening.training.longTermCourses,
                    ] as [number, number, number];
                    next[0] = v;
                    onChange({
                      ...opening,
                      training: { ...opening.training, longTermCourses: next },
                    });
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">LT Course 2</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.longTermCourses[1]}
                  onChange={(v) => {
                    const next: [number, number, number] = [
                      ...opening.training.longTermCourses,
                    ] as [number, number, number];
                    next[1] = v;
                    onChange({
                      ...opening,
                      training: { ...opening.training, longTermCourses: next },
                    });
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">LT Course 3</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.longTermCourses[2]}
                  onChange={(v) => {
                    const next: [number, number, number] = [
                      ...opening.training.longTermCourses,
                    ] as [number, number, number];
                    next[2] = v;
                    onChange({
                      ...opening,
                      training: { ...opening.training, longTermCourses: next },
                    });
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">ST Courses</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.shortTermCourses}
                  onChange={(v) =>
                    onChange({
                      ...opening,
                      training: { ...opening.training, shortTermCourses: v },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">ST Trainees</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.shortTermTrainees}
                  onChange={(v) =>
                    onChange({
                      ...opening,
                      training: { ...opening.training, shortTermTrainees: v },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Others Courses</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.othersCourses}
                  onChange={(v) =>
                    onChange({
                      ...opening,
                      training: { ...opening.training, othersCourses: v },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Others Trainees</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.othersTrainees}
                  onChange={(v) =>
                    onChange({
                      ...opening,
                      training: { ...opening.training, othersTrainees: v },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Seminars No.</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.seminarsCount}
                  onChange={(v) =>
                    onChange({
                      ...opening,
                      training: { ...opening.training, seminarsCount: v },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Seminar Participants</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.seminarsParticipants}
                  onChange={(v) =>
                    onChange({
                      ...opening,
                      training: { ...opening.training, seminarsParticipants: v },
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">PH</label>
                <NumInput
                  integer
                  disabled={disabled}
                  value={opening.training.ph}
                  onChange={(v) =>
                    onChange({
                      ...opening,
                      training: { ...opening.training, ph: v },
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
              <div className="border border-slate-200 rounded p-2">
                <div className="font-semibold mb-1">Social Category</div>
                <div className="grid grid-cols-5 gap-1">
                  {(["gen", "sc", "st", "obc", "min"] as const).map((k) => (
                    <div key={k}>
                      <label className="block text-[10px] uppercase">{k}</label>
                      <NumInput
                        integer
                        disabled={disabled}
                        value={opening.training.socialCategory[k]}
                        onChange={(v) =>
                          onChange({
                            ...opening,
                            training: {
                              ...opening.training,
                              socialCategory: {
                                ...opening.training.socialCategory,
                                [k]: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-slate-200 rounded p-2">
                <div className="font-semibold mb-1">Gender</div>
                <div className="grid grid-cols-3 gap-1">
                  {(["men", "women", "transgender"] as const).map((k) => (
                    <div key={k}>
                      <label className="block text-[10px] capitalize">{k}</label>
                      <NumInput
                        integer
                        disabled={disabled}
                        value={opening.training.gender[k]}
                        onChange={(v) =>
                          onChange({
                            ...opening,
                            training: {
                              ...opening.training,
                              gender: { ...opening.training.gender, [k]: v },
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-slate-200 rounded p-2">
                <div className="font-semibold mb-1">Age Categories</div>
                <div className="grid grid-cols-5 gap-1">
                  {(
                    [
                      ["age15to20", "15-20"],
                      ["age21to25", "21-25"],
                      ["age26to30", "26-30"],
                      ["age31to40", "31-40"],
                      ["above40", "40+"],
                    ] as const
                  ).map(([k, lbl]) => (
                    <div key={k}>
                      <label className="block text-[10px]">{lbl}</label>
                      <NumInput
                        integer
                        disabled={disabled}
                        value={opening.training.age[k]}
                        onChange={(v) =>
                          onChange({
                            ...opening,
                            training: {
                              ...opening.training,
                              age: { ...opening.training.age, [k]: v },
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded p-2 mb-3">
              <div className="font-semibold mb-1">Educational Qualification</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {EDUCATION_LABELS.map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-[10px] text-slate-600 truncate" title={label}>
                      {label}
                    </label>
                    <NumInput
                      integer
                      disabled={disabled}
                      value={opening.training.education[key]}
                      onChange={(v) =>
                        onChange({
                          ...opening,
                          training: {
                            ...opening.training,
                            education: { ...opening.training.education, [key]: v },
                          },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Budget, Machine, NSQF Opening */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="border border-slate-200 rounded p-2 space-y-1">
              <div className="font-semibold">Budget Prior Utilization (Rs. Lakh)</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px]">Carry Forward Util.</label>
                  <NumInput
                    disabled={disabled}
                    value={opening.budget.carryForwardUtilization}
                    onChange={(v) =>
                      onChange({
                        ...opening,
                        budget: { ...opening.budget, carryForwardUtilization: v },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[10px]">GIA Released Util.</label>
                  <NumInput
                    disabled={disabled}
                    value={opening.budget.giaReleasedUtilization}
                    onChange={(v) =>
                      onChange({
                        ...opening,
                        budget: { ...opening.budget, giaReleasedUtilization: v },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded p-2 space-y-1">
              <div className="font-semibold">E. Machines Procured Prior Cum.</div>
              <NumInput
                integer
                disabled={disabled}
                value={opening.machine.cumulative}
                onChange={(v) => onChange({ ...opening, machine: { cumulative: v } })}
              />
            </div>

            <div className="border border-slate-200 rounded p-2 space-y-1">
              <div className="font-semibold">NSQF Prior Cumulative</div>
              <div className="grid grid-cols-3 gap-1">
                <div>
                  <label className="block text-[10px]">NSQF</label>
                  <NumInput
                    integer
                    disabled={disabled}
                    value={opening.nsqf.nsqf}
                    onChange={(v) =>
                      onChange({ ...opening, nsqf: { ...opening.nsqf, nsqf: v } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[10px]">Exempted</label>
                  <NumInput
                    integer
                    disabled={disabled}
                    value={opening.nsqf.nsqfExempted}
                    onChange={(v) =>
                      onChange({ ...opening, nsqf: { ...opening.nsqf, nsqfExempted: v } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[10px]">Non-NSQF</label>
                  <NumInput
                    integer
                    disabled={disabled}
                    value={opening.nsqf.nonNsqf}
                    onChange={(v) =>
                      onChange({ ...opening, nsqf: { ...opening.nsqf, nonNsqf: v } })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Placement Opening */}
          <div className="border border-slate-200 rounded p-2 overflow-x-auto">
            <div className="font-semibold mb-1.5">Placement Prior Cumulative</div>
            <table className="mpr-table text-xs">
              <thead>
                <tr>
                  <th className="text-left">Category</th>
                  <th>NSQF</th>
                  <th>NSQF Exempted</th>
                  <th>Non-NSQF</th>
                </tr>
              </thead>
              <tbody>
                {PLACEMENT_CATEGORIES.map((cat) => (
                  <tr key={cat.key}>
                    <td>
                      {cat.roman} {cat.label}
                    </td>
                    <td className="w-24">
                      <NumInput
                        integer
                        disabled={disabled}
                        value={opening.placement[cat.key].nsqf}
                        onChange={(v) =>
                          onChange({
                            ...opening,
                            placement: {
                              ...opening.placement,
                              [cat.key]: { ...opening.placement[cat.key], nsqf: v },
                            },
                          })
                        }
                      />
                    </td>
                    <td className="w-24">
                      <NumInput
                        integer
                        disabled={disabled}
                        value={opening.placement[cat.key].nsqfExempted}
                        onChange={(v) =>
                          onChange({
                            ...opening,
                            placement: {
                              ...opening.placement,
                              [cat.key]: {
                                ...opening.placement[cat.key],
                                nsqfExempted: v,
                              },
                            },
                          })
                        }
                      />
                    </td>
                    <td className="w-24">
                      <NumInput
                        integer
                        disabled={disabled}
                        value={opening.placement[cat.key].nonNsqf}
                        onChange={(v) =>
                          onChange({
                            ...opening,
                            placement: {
                              ...opening.placement,
                              [cat.key]: { ...opening.placement[cat.key], nonNsqf: v },
                            },
                          })
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
