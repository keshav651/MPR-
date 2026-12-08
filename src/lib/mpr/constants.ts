import type { MprInputData, MprOpeningBalances, PlacementInput } from "./types";

export const CENTRE_NAME = "MSME Technology Centre, Sitarganj";
export const CENTRE_SHORT_NAME = "MSME-TC, Sitarganj";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const FINANCIAL_YEAR_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3] as const;

export function getMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? `Month ${month}`;
}

/**
 * Indian Financial Year runs April (4) through March (3).
 * Example: April 2026 -> "2026-27", January 2027 -> "2026-27".
 */
export function getFinancialYear(month: number, year: number): string {
  const startYear = month >= 4 ? year : year - 1;
  const endYearShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}-${endYearShort}`;
}

export function isFinancialYearStart(month: number): boolean {
  return month === 4;
}

export function getPreviousReportingPeriod(
  month: number,
  year: number
): { month: number; year: number; financialYear: string } | null {
  // April starts a brand new financial year; never carry over from March.
  if (month === 4) {
    return null;
  }
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  return {
    month: prevMonth,
    year: prevYear,
    financialYear: getFinancialYear(prevMonth, prevYear),
  };
}

/**
 * Returns ordered list of subsequent periods in the SAME financial year (up to March).
 */
export function getSubsequentPeriodsInSameFY(
  month: number,
  year: number
): Array<{ month: number; year: number }> {
  const fy = getFinancialYear(month, year);
  const results: Array<{ month: number; year: number }> = [];
  let m = month;
  let y = year;

  for (let i = 0; i < 12; i++) {
    m = m === 12 ? 1 : m + 1;
    y = m === 1 ? y + 1 : y;
    if (getFinancialYear(m, y) !== fy) {
      break;
    }
    results.push({ month: m, year: y });
  }
  return results;
}

export const PLACEMENT_CATEGORIES: Array<{
  key: keyof PlacementInput;
  roman: string;
  label: string;
}> = [
  { key: "certified", roman: "(i)", label: "Trainees Certified" },
  { key: "optedForPlacement", roman: "(ii)", label: "Total trainees opted for placement" },
  { key: "registeredOnSampark", roman: "(iii)", label: "Trainees registered on Sampark Portal" },
  {
    key: "gotPlacement",
    roman: "(iv)",
    label: "Candidate got placement (through institute as well as after leaving the institution)",
  },
  {
    key: "alreadyEmployed",
    roman: "(v)",
    label: "Candidate who were already employed attend the training for re-skilling/up-skilling",
  },
  {
    key: "optedForHigherStudies",
    roman: "(vi)",
    label: "Candidate who opted for higher studies (including candidate continuing their education)",
  },
  { key: "optedForSelfEmployment", roman: "(vii)", label: "Candidate opted for self-employment" },
  { key: "yetToBePlaced", roman: "(viii)", label: "Candidate who were yet to be placed" },
];

export const EDUCATION_LABELS: Array<{
  key: keyof MprInputData["training"]["education"];
  label: string;
}> = [
  { key: "below10th", label: "HSC (10th) Dropout / Below 10th" },
  { key: "hsc10th", label: "HSC (10th)" },
  { key: "intermediate12th", label: "Intermediate (12th)" },
  { key: "itiPursuing", label: "ITI Pursuing" },
  { key: "diplomaPursuing", label: "Diploma & Pursuing" },
  { key: "graduateNonTechPursuing", label: "Graduate (Non-Tech) & Pursuing" },
  { key: "graduateTechPursuing", label: "Graduate (Tech) & Pursuing" },
  { key: "pgNonTechPursuing", label: "Post Graduate (Non-Tech) & Pursuing" },
  { key: "pgTechPursuing", label: "Post Graduate (Tech) & Pursuing" },
  { key: "phdMphil", label: "Ph.D. / M.Phil" },
];

export function createEmptyPlacementInput(): PlacementInput {
  const zeroRow = () => ({ nsqf: 0, nsqfExempted: 0, nonNsqf: 0 });
  return {
    certified: zeroRow(),
    optedForPlacement: zeroRow(),
    registeredOnSampark: zeroRow(),
    gotPlacement: zeroRow(),
    alreadyEmployed: zeroRow(),
    optedForHigherStudies: zeroRow(),
    optedForSelfEmployment: zeroRow(),
    yetToBePlaced: zeroRow(),
  };
}

export function createEmptyOpeningBalances(): MprOpeningBalances {
  return {
    financial: {
      cash: {
        training: 0,
        tooling: 0,
        otherJobWork: 0,
        consultancy: 0,
        misc: 0,
        testing: 0,
        expenditure: 0,
      },
      accrual: {
        training: 0,
        tooling: 0,
        otherJobWork: 0,
        consultancy: 0,
        misc: 0,
        testing: 0,
        expenditure: 0,
      },
    },
    physical: {
      toolingMsmeNos: 0,
      toolingMsmeValue: 0,
      toolingOthersNos: 0,
      toolingOthersValue: 0,
      jobWorkMsmeNos: 0,
      jobWorkMsmeValue: 0,
      jobWorkOthersNos: 0,
      jobWorkOthersValue: 0,
      consultancyMsmeNos: 0,
      consultancyOthersNos: 0,
      anyOthersNos: 0,
    },
    training: {
      longTermCourses: [0, 0, 0],
      longTermCoursesCompleted: 0,
      shortTermCourses: 0,
      shortTermTrainees: 0,
      othersCourses: 0,
      othersTrainees: 0,
      seminarsCount: 0,
      seminarsParticipants: 0,
      socialCategory: { gen: 0, sc: 0, st: 0, obc: 0, min: 0 },
      gender: { men: 0, women: 0, transgender: 0 },
      education: {
        below10th: 0,
        hsc10th: 0,
        intermediate12th: 0,
        itiPursuing: 0,
        diplomaPursuing: 0,
        graduateNonTechPursuing: 0,
        graduateTechPursuing: 0,
        pgNonTechPursuing: 0,
        pgTechPursuing: 0,
        phdMphil: 0,
      },
      age: { age15to20: 0, age21to25: 0, age26to30: 0, age31to40: 0, above40: 0 },
      ph: 0,
    },
    budget: {
      carryForwardUtilization: 0,
      giaReleasedUtilization: 0,
    },
    machine: {
      cumulative: 0,
    },
    nsqf: {
      nsqf: 0,
      nsqfExempted: 0,
      nonNsqf: 0,
    },
    placement: createEmptyPlacementInput(),
  };
}

export function createEmptyMprInput(): MprInputData {
  return {
    financial: {
      cash: {
        training: { target: 0, duringMonth: 0 },
        productionTarget: 0,
        tooling: { target: 0, duringMonth: 0 },
        otherJobWork: { target: 0, duringMonth: 0 },
        consultancy: { target: 0, duringMonth: 0 },
        misc: { target: 0, duringMonth: 0 },
        testing: { target: 0, duringMonth: 0 },
        expenditure: { target: 0, duringMonth: 0 },
      },
      accrual: {
        training: { target: 0, duringMonth: 0 },
        productionTarget: 0,
        tooling: { target: 0, duringMonth: 0 },
        otherJobWork: { target: 0, duringMonth: 0 },
        consultancy: { target: 0, duringMonth: 0 },
        misc: { target: 0, duringMonth: 0 },
        testing: { target: 0, duringMonth: 0 },
        expenditure: { target: 0, duringMonth: 0 },
      },
    },
    physical: {
      toolingMsmeNos: { target: 0, duringMonth: 0 },
      toolingMsmeValue: 0,
      toolingOthersNos: { target: 0, duringMonth: 0 },
      toolingOthersValue: 0,
      jobWorkMsmeNos: { target: 0, duringMonth: 0 },
      jobWorkMsmeValue: 0,
      jobWorkOthersNos: { target: 0, duringMonth: 0 },
      jobWorkOthersValue: 0,
      consultancyMsmeNos: { target: 0, duringMonth: 0 },
      consultancyOthersNos: { target: 0, duringMonth: 0 },
      anyOthersNos: { target: 0, duringMonth: 0 },
      totalTargetNos: 0,
    },
    training: {
      longTermCourses: [
        { slNo: 1, programName: "", target: 0, duringMonth: 0 },
        { slNo: 2, programName: "", target: 0, duringMonth: 0 },
        { slNo: 3, programName: "", target: 0, duringMonth: 0 },
      ],
      longTermCoursesCompletedDuringMonth: 0,
      shortTermCourses: { target: 0, duringMonth: 0 },
      shortTermTrainees: { target: 0, duringMonth: 0 },
      othersCoursesDuringMonth: 0,
      othersTrainees: { target: 0, duringMonth: 0 },
      totalCoursesTarget: 0,
      totalTraineesTarget: 0,
      seminarsCount: { target: 0, duringMonth: 0 },
      seminarsParticipants: { target: 0, duringMonth: 0 },
      socialCategory: { gen: 0, sc: 0, st: 0, obc: 0, min: 0 },
      gender: { men: 0, women: 0, transgender: 0 },
      education: {
        below10th: 0,
        hsc10th: 0,
        intermediate12th: 0,
        itiPursuing: 0,
        diplomaPursuing: 0,
        graduateNonTechPursuing: 0,
        graduateTechPursuing: 0,
        pgNonTechPursuing: 0,
        pgTechPursuing: 0,
        phdMphil: 0,
      },
      age: { age15to20: 0, age21to25: 0, age26to30: 0, age31to40: 0, above40: 0 },
      ph: 0,
    },
    budget: {
      carryForward: { amount: 0, utilizationDuringMonth: 0 },
      giaReleased: { amount: 0, utilizationDuringMonth: 0 },
    },
    staff: {
      sanctioned: { groupA: 0, groupB: 0, groupC: 0, groupD: 0 },
      inPosition: { groupA: 0, groupB: 0, groupC: 0, groupD: 0 },
    },
    machine: {
      duringMonth: 0,
    },
    textSections: {
      visits: "",
      achievements: "",
      shortfalls: "",
      promotionalActivities: "",
    },
    nsqf: {
      nsqfDuringMonth: 0,
      nsqfExemptedDuringMonth: 0,
      nonNsqfDuringMonth: 0,
    },
    placement: createEmptyPlacementInput(),
  };
}
