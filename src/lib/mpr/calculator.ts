import Decimal from "decimal.js";
import { createEmptyOpeningBalances } from "./constants";
import type {
  AgeValues,
  CalculatedBifurcationRow,
  CalculatedFinancialBasis,
  CalculatedLineItem,
  CalculatedLongTermCourse,
  CalculatedPlacementRow,
  EducationValues,
  FinancialBasisInput,
  GenderValues,
  MprCalculatedData,
  MprInputData,
  MprOpeningBalances,
  PlacementInput,
  SocialCategoryValues,
  TargetDuringInput,
} from "./types";

function d(val: number | undefined | null): Decimal {
  if (val === undefined || val === null || Number.isNaN(val)) {
    return new Decimal(0);
  }
  return new Decimal(val);
}

function round2(val: Decimal): number {
  return val.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

function roundInt(val: Decimal): number {
  return val.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function calcPercentTarget(cumulative: number, target: number): number | null {
  const t = d(target);
  if (t.lte(0)) {
    return null;
  }
  return round2(d(cumulative).div(t).times(100));
}

export function calcPercentRecovery(income: number, expenditure: number): number | null {
  const exp = d(expenditure);
  if (exp.lte(0)) {
    return null;
  }
  return round2(d(income).div(exp).times(100));
}

function calcMoneyLine(
  input: TargetDuringInput,
  prevCumulative: number
): CalculatedLineItem {
  const target = round2(d(input.target));
  const duringMonth = round2(d(input.duringMonth));
  const prev = round2(d(prevCumulative));
  const cumulative = round2(d(prev).plus(duringMonth));
  return {
    target,
    duringMonth,
    prevCumulative: prev,
    cumulative,
    percentTarget: calcPercentTarget(cumulative, target),
  };
}

function calcCountLine(
  input: TargetDuringInput,
  prevCumulative: number
): CalculatedLineItem {
  const target = roundInt(d(input.target));
  const duringMonth = roundInt(d(input.duringMonth));
  const prev = roundInt(d(prevCumulative));
  const cumulative = roundInt(d(prev).plus(duringMonth));
  return {
    target,
    duringMonth,
    prevCumulative: prev,
    cumulative,
    percentTarget: calcPercentTarget(cumulative, target),
  };
}

function calcCountTriple(duringMonth: number, prevCumulative: number) {
  const dm = roundInt(d(duringMonth));
  const prev = roundInt(d(prevCumulative));
  return {
    duringMonth: dm,
    prevCumulative: prev,
    cumulative: dm + prev,
  };
}

function calcMoneyTriple(duringMonth: number, prevCumulative: number) {
  const dm = round2(d(duringMonth));
  const prev = round2(d(prevCumulative));
  return {
    duringMonth: dm,
    prevCumulative: prev,
    cumulative: round2(d(prev).plus(dm)),
  };
}

function calcFinancialBasis(
  input: FinancialBasisInput,
  prev: MprOpeningBalances["financial"]["cash"]
): CalculatedFinancialBasis {
  const training = calcMoneyLine(input.training, prev.training);
  const tooling = calcMoneyLine(input.tooling, prev.tooling);
  const otherJobWork = calcMoneyLine(input.otherJobWork, prev.otherJobWork);

  // Production parent aggregates Tooling + Other Job Work to prevent double counting.
  const prodTarget = d(input.productionTarget).gt(0)
    ? round2(d(input.productionTarget))
    : round2(d(tooling.target).plus(otherJobWork.target));
  const prodDuring = round2(d(tooling.duringMonth).plus(otherJobWork.duringMonth));
  const prodPrev = round2(d(tooling.prevCumulative).plus(otherJobWork.prevCumulative));
  const prodCum = round2(d(prodPrev).plus(prodDuring));
  const production: CalculatedLineItem = {
    target: prodTarget,
    duringMonth: prodDuring,
    prevCumulative: prodPrev,
    cumulative: prodCum,
    percentTarget: calcPercentTarget(prodCum, prodTarget),
  };

  const consultancy = calcMoneyLine(input.consultancy, prev.consultancy);
  const misc = calcMoneyLine(input.misc, prev.misc);
  const testing = calcMoneyLine(input.testing, prev.testing);

  // Sum parent Production instead of adding both Production and its children.
  const totalTarget = round2(
    d(training.target)
      .plus(production.target)
      .plus(consultancy.target)
      .plus(misc.target)
      .plus(testing.target)
  );
  const totalDuring = round2(
    d(training.duringMonth)
      .plus(production.duringMonth)
      .plus(consultancy.duringMonth)
      .plus(misc.duringMonth)
      .plus(testing.duringMonth)
  );
  const totalPrev = round2(
    d(training.prevCumulative)
      .plus(production.prevCumulative)
      .plus(consultancy.prevCumulative)
      .plus(misc.prevCumulative)
      .plus(testing.prevCumulative)
  );
  const totalCum = round2(d(totalPrev).plus(totalDuring));

  const totalIncome: CalculatedLineItem = {
    target: totalTarget,
    duringMonth: totalDuring,
    prevCumulative: totalPrev,
    cumulative: totalCum,
    percentTarget: calcPercentTarget(totalCum, totalTarget),
  };

  const expenditure = calcMoneyLine(input.expenditure, prev.expenditure);

  const excessDuring = round2(d(totalIncome.duringMonth).minus(expenditure.duringMonth));
  const excessCum = round2(d(totalIncome.cumulative).minus(expenditure.cumulative));

  return {
    training,
    production,
    tooling,
    otherJobWork,
    consultancy,
    misc,
    testing,
    totalIncome,
    expenditure,
    excessIncome: {
      duringMonth: excessDuring,
      cumulative: excessCum,
    },
    percentRecovery: {
      duringMonth: calcPercentRecovery(totalIncome.duringMonth, expenditure.duringMonth),
      cumulative: calcPercentRecovery(totalIncome.cumulative, expenditure.cumulative),
    },
  };
}

function calcBifurcation<T extends object>(
  during: T,
  prev: T,
  keys: Array<keyof T>
): CalculatedBifurcationRow<T> {
  const duringWithTotal = { ...during } as T & { total: number };
  const prevWithTotal = { ...prev } as T & { total: number };
  const cumWithTotal = { ...during } as T & { total: number };

  let sumDuring = 0;
  let sumPrev = 0;
  let sumCum = 0;

  for (const key of keys) {
    const dmVal = roundInt(d(during[key] as unknown as number));
    const prevVal = roundInt(d(prev[key] as unknown as number));
    const cumVal = dmVal + prevVal;

    (duringWithTotal[key] as unknown as number) = dmVal;
    (prevWithTotal[key] as unknown as number) = prevVal;
    (cumWithTotal[key] as unknown as number) = cumVal;

    sumDuring += dmVal;
    sumPrev += prevVal;
    sumCum += cumVal;
  }

  duringWithTotal.total = sumDuring;
  prevWithTotal.total = sumPrev;
  cumWithTotal.total = sumCum;

  return {
    duringMonth: duringWithTotal,
    prevCumulative: prevWithTotal,
    cumulative: cumWithTotal,
  };
}

export function calculateMpr(
  input: MprInputData,
  openingBalances?: MprOpeningBalances
): MprCalculatedData {
  const prev = openingBalances ?? createEmptyOpeningBalances();

  // Section A: Financial Progress
  const financial = {
    cash: calcFinancialBasis(input.financial.cash, prev.financial.cash),
    accrual: calcFinancialBasis(input.financial.accrual, prev.financial.accrual),
  };

  // Section B: Physical Progress
  const toolingMsmeNos = calcCountLine(input.physical.toolingMsmeNos, prev.physical.toolingMsmeNos);
  const toolingMsmeValue = calcMoneyTriple(
    input.physical.toolingMsmeValue,
    prev.physical.toolingMsmeValue
  );
  const toolingOthersNos = calcCountLine(
    input.physical.toolingOthersNos,
    prev.physical.toolingOthersNos
  );
  const toolingOthersValue = calcMoneyTriple(
    input.physical.toolingOthersValue,
    prev.physical.toolingOthersValue
  );
  const jobWorkMsmeNos = calcCountLine(input.physical.jobWorkMsmeNos, prev.physical.jobWorkMsmeNos);
  const jobWorkMsmeValue = calcMoneyTriple(
    input.physical.jobWorkMsmeValue,
    prev.physical.jobWorkMsmeValue
  );
  const jobWorkOthersNos = calcCountLine(
    input.physical.jobWorkOthersNos,
    prev.physical.jobWorkOthersNos
  );
  const jobWorkOthersValue = calcMoneyTriple(
    input.physical.jobWorkOthersValue,
    prev.physical.jobWorkOthersValue
  );
  const consultancyMsmeNos = calcCountLine(
    input.physical.consultancyMsmeNos,
    prev.physical.consultancyMsmeNos
  );
  const consultancyOthersNos = calcCountLine(
    input.physical.consultancyOthersNos,
    prev.physical.consultancyOthersNos
  );
  const anyOthersNos = calcCountLine(input.physical.anyOthersNos, prev.physical.anyOthersNos);

  const subTargetsNos =
    toolingMsmeNos.target +
    toolingOthersNos.target +
    jobWorkMsmeNos.target +
    jobWorkOthersNos.target +
    consultancyMsmeNos.target +
    consultancyOthersNos.target +
    anyOthersNos.target;
  const totalNosTarget =
    input.physical.totalTargetNos > 0 ? roundInt(d(input.physical.totalTargetNos)) : subTargetsNos;

  const totalNosDuring =
    toolingMsmeNos.duringMonth +
    toolingOthersNos.duringMonth +
    jobWorkMsmeNos.duringMonth +
    jobWorkOthersNos.duringMonth +
    consultancyMsmeNos.duringMonth +
    consultancyOthersNos.duringMonth +
    anyOthersNos.duringMonth;
  const totalNosPrev =
    toolingMsmeNos.prevCumulative +
    toolingOthersNos.prevCumulative +
    jobWorkMsmeNos.prevCumulative +
    jobWorkOthersNos.prevCumulative +
    consultancyMsmeNos.prevCumulative +
    consultancyOthersNos.prevCumulative +
    anyOthersNos.prevCumulative;
  const totalNosCum = totalNosDuring + totalNosPrev;

  const totalValDuring = round2(
    d(toolingMsmeValue.duringMonth)
      .plus(toolingOthersValue.duringMonth)
      .plus(jobWorkMsmeValue.duringMonth)
      .plus(jobWorkOthersValue.duringMonth)
  );
  const totalValPrev = round2(
    d(toolingMsmeValue.prevCumulative)
      .plus(toolingOthersValue.prevCumulative)
      .plus(jobWorkMsmeValue.prevCumulative)
      .plus(jobWorkOthersValue.prevCumulative)
  );
  const totalValCum = round2(d(totalValPrev).plus(totalValDuring));

  const physical = {
    toolingMsmeNos,
    toolingMsmeValue,
    toolingOthersNos,
    toolingOthersValue,
    jobWorkMsmeNos,
    jobWorkMsmeValue,
    jobWorkOthersNos,
    jobWorkOthersValue,
    consultancyMsmeNos,
    consultancyOthersNos,
    anyOthersNos,
    totalNos: {
      target: totalNosTarget,
      duringMonth: totalNosDuring,
      prevCumulative: totalNosPrev,
      cumulative: totalNosCum,
      percentTarget: calcPercentTarget(totalNosCum, totalNosTarget),
    },
    totalValue: {
      duringMonth: totalValDuring,
      prevCumulative: totalValPrev,
      cumulative: totalValCum,
    },
  };

  // Section C: Training Activities
  const longTermCourses = [0, 1, 2].map((idx) => {
    const row = input.training.longTermCourses[idx];
    const prevCum = roundInt(d(prev.training.longTermCourses[idx]));
    const target = roundInt(d(row.target));
    const duringMonth = roundInt(d(row.duringMonth));
    const cumulative = prevCum + duringMonth;
    return {
      slNo: row.slNo,
      programName: row.programName,
      target,
      duringMonth,
      prevCumulative: prevCum,
      cumulative,
      percentTarget: calcPercentTarget(cumulative, target),
    };
  }) as [CalculatedLongTermCourse, CalculatedLongTermCourse, CalculatedLongTermCourse];

  const ltTarget = longTermCourses.reduce((acc, c) => acc + c.target, 0);
  const ltDuring = longTermCourses.reduce((acc, c) => acc + c.duringMonth, 0);
  const ltPrev = longTermCourses.reduce((acc, c) => acc + c.prevCumulative, 0);
  const ltCum = ltDuring + ltPrev;
  const longTermTotal: CalculatedLineItem = {
    target: ltTarget,
    duringMonth: ltDuring,
    prevCumulative: ltPrev,
    cumulative: ltCum,
    percentTarget: calcPercentTarget(ltCum, ltTarget),
  };

  const longTermCoursesCompleted = calcCountTriple(
    input.training.longTermCoursesCompletedDuringMonth,
    prev.training.longTermCoursesCompleted
  );
  const shortTermCourses = calcCountLine(
    input.training.shortTermCourses,
    prev.training.shortTermCourses
  );
  const shortTermTrainees = calcCountLine(
    input.training.shortTermTrainees,
    prev.training.shortTermTrainees
  );
  const othersCourses = calcCountTriple(
    input.training.othersCoursesDuringMonth,
    prev.training.othersCourses
  );
  const othersTrainees = calcCountLine(input.training.othersTrainees, prev.training.othersTrainees);

  const totalCoursesTarget = roundInt(d(input.training.totalCoursesTarget));
  const totalCoursesDuring =
    longTermCoursesCompleted.duringMonth +
    shortTermCourses.duringMonth +
    othersCourses.duringMonth;
  const totalCoursesPrev =
    longTermCoursesCompleted.prevCumulative +
    shortTermCourses.prevCumulative +
    othersCourses.prevCumulative;
  const totalCoursesCum = totalCoursesDuring + totalCoursesPrev;

  const totalTraineesTarget =
    input.training.totalTraineesTarget > 0
      ? roundInt(d(input.training.totalTraineesTarget))
      : longTermTotal.target + shortTermTrainees.target + othersTrainees.target;
  const totalTraineesDuring =
    longTermTotal.duringMonth + shortTermTrainees.duringMonth + othersTrainees.duringMonth;
  const totalTraineesPrev =
    longTermTotal.prevCumulative +
    shortTermTrainees.prevCumulative +
    othersTrainees.prevCumulative;
  const totalTraineesCum = totalTraineesDuring + totalTraineesPrev;

  const seminarsCount = calcCountLine(input.training.seminarsCount, prev.training.seminarsCount);
  const seminarsParticipants = calcCountLine(
    input.training.seminarsParticipants,
    prev.training.seminarsParticipants
  );

  const socialCategory = calcBifurcation<SocialCategoryValues>(
    input.training.socialCategory,
    prev.training.socialCategory,
    ["gen", "sc", "st", "obc", "min"]
  );
  const gender = calcBifurcation<GenderValues>(input.training.gender, prev.training.gender, [
    "men",
    "women",
    "transgender",
  ]);
  const education = calcBifurcation<EducationValues>(
    input.training.education,
    prev.training.education,
    [
      "below10th",
      "hsc10th",
      "intermediate12th",
      "itiPursuing",
      "diplomaPursuing",
      "graduateNonTechPursuing",
      "graduateTechPursuing",
      "pgNonTechPursuing",
      "pgTechPursuing",
      "phdMphil",
    ]
  );
  const age = calcBifurcation<AgeValues>(input.training.age, prev.training.age, [
    "age15to20",
    "age21to25",
    "age26to30",
    "age31to40",
    "above40",
  ]);
  const ph = calcCountTriple(input.training.ph, prev.training.ph);

  const training = {
    longTermCourses,
    longTermTotal,
    longTermCoursesCompleted,
    shortTermCourses,
    shortTermTrainees,
    othersCourses,
    othersTrainees,
    totalCourses: {
      target: totalCoursesTarget,
      duringMonth: totalCoursesDuring,
      prevCumulative: totalCoursesPrev,
      cumulative: totalCoursesCum,
      percentTarget: calcPercentTarget(totalCoursesCum, totalCoursesTarget),
    },
    totalTrainees: {
      target: totalTraineesTarget,
      duringMonth: totalTraineesDuring,
      prevCumulative: totalTraineesPrev,
      cumulative: totalTraineesCum,
      percentTarget: calcPercentTarget(totalTraineesCum, totalTraineesTarget),
    },
    seminarsCount,
    seminarsParticipants,
    socialCategory,
    gender,
    education,
    age,
    ph,
  };

  // Budget Details
  const cfAmount = round2(d(input.budget.carryForward.amount));
  const cfUtilDuring = round2(d(input.budget.carryForward.utilizationDuringMonth));
  const cfPrevUtil = round2(d(prev.budget.carryForwardUtilization));
  const cfUtilCum = round2(d(cfPrevUtil).plus(cfUtilDuring));
  const cfBalance = round2(d(cfAmount).minus(cfUtilCum));

  const giaAmount = round2(d(input.budget.giaReleased.amount));
  const giaUtilDuring = round2(d(input.budget.giaReleased.utilizationDuringMonth));
  const giaPrevUtil = round2(d(prev.budget.giaReleasedUtilization));
  const giaUtilCum = round2(d(giaPrevUtil).plus(giaUtilDuring));
  const giaBalance = round2(d(giaAmount).minus(giaUtilCum));

  const totalBudgetAmount = round2(d(cfAmount).plus(giaAmount));
  const totalBudgetUtilDuring = round2(d(cfUtilDuring).plus(giaUtilDuring));
  const totalBudgetPrevUtil = round2(d(cfPrevUtil).plus(giaPrevUtil));
  const totalBudgetUtilCum = round2(d(cfUtilCum).plus(giaUtilCum));
  const totalBudgetBalance = round2(d(totalBudgetAmount).minus(totalBudgetUtilCum));

  const budget = {
    carryForward: {
      amount: cfAmount,
      utilizationDuringMonth: cfUtilDuring,
      prevUtilizationCumulative: cfPrevUtil,
      utilizationCumulative: cfUtilCum,
      balance: cfBalance,
    },
    giaReleased: {
      amount: giaAmount,
      utilizationDuringMonth: giaUtilDuring,
      prevUtilizationCumulative: giaPrevUtil,
      utilizationCumulative: giaUtilCum,
      balance: giaBalance,
    },
    total: {
      amount: totalBudgetAmount,
      utilizationDuringMonth: totalBudgetUtilDuring,
      prevUtilizationCumulative: totalBudgetPrevUtil,
      utilizationCumulative: totalBudgetUtilCum,
      balance: totalBudgetBalance,
    },
  };

  // Section D: Staff Strength
  const sancA = roundInt(d(input.staff.sanctioned.groupA));
  const sancB = roundInt(d(input.staff.sanctioned.groupB));
  const sancC = roundInt(d(input.staff.sanctioned.groupC));
  const sancD = roundInt(d(input.staff.sanctioned.groupD));
  const posA = roundInt(d(input.staff.inPosition.groupA));
  const posB = roundInt(d(input.staff.inPosition.groupB));
  const posC = roundInt(d(input.staff.inPosition.groupC));
  const posD = roundInt(d(input.staff.inPosition.groupD));

  const staff = {
    sanctioned: {
      groupA: sancA,
      groupB: sancB,
      groupC: sancC,
      groupD: sancD,
      total: sancA + sancB + sancC + sancD,
    },
    inPosition: {
      groupA: posA,
      groupB: posB,
      groupC: posC,
      groupD: posD,
      total: posA + posB + posC + posD,
    },
  };

  // Section E: Machine Procured
  const machine = calcCountTriple(input.machine.duringMonth, prev.machine.cumulative);

  // NSQF Section
  const nsqfRow = calcCountTriple(input.nsqf.nsqfDuringMonth, prev.nsqf.nsqf);
  const nsqfExemptedRow = calcCountTriple(
    input.nsqf.nsqfExemptedDuringMonth,
    prev.nsqf.nsqfExempted
  );
  const nonNsqfRow = calcCountTriple(input.nsqf.nonNsqfDuringMonth, prev.nsqf.nonNsqf);
  const nsqf = {
    nsqf: nsqfRow,
    nsqfExempted: nsqfExemptedRow,
    nonNsqf: nonNsqfRow,
    total: {
      duringMonth: nsqfRow.duringMonth + nsqfExemptedRow.duringMonth + nonNsqfRow.duringMonth,
      prevCumulative:
        nsqfRow.prevCumulative + nsqfExemptedRow.prevCumulative + nonNsqfRow.prevCumulative,
      cumulative: nsqfRow.cumulative + nsqfExemptedRow.cumulative + nonNsqfRow.cumulative,
    },
  };

  // Placement Section
  const calcPlacementRow = (key: keyof PlacementInput): CalculatedPlacementRow => ({
    nsqf: calcCountTriple(input.placement[key].nsqf, prev.placement[key].nsqf),
    nsqfExempted: calcCountTriple(
      input.placement[key].nsqfExempted,
      prev.placement[key].nsqfExempted
    ),
    nonNsqf: calcCountTriple(input.placement[key].nonNsqf, prev.placement[key].nonNsqf),
  });

  const placement = {
    certified: calcPlacementRow("certified"),
    optedForPlacement: calcPlacementRow("optedForPlacement"),
    registeredOnSampark: calcPlacementRow("registeredOnSampark"),
    gotPlacement: calcPlacementRow("gotPlacement"),
    alreadyEmployed: calcPlacementRow("alreadyEmployed"),
    optedForHigherStudies: calcPlacementRow("optedForHigherStudies"),
    optedForSelfEmployment: calcPlacementRow("optedForSelfEmployment"),
    yetToBePlaced: calcPlacementRow("yetToBePlaced"),
  };

  return {
    financial,
    physical,
    training,
    budget,
    staff,
    machine,
    nsqf,
    placement,
  };
}

/**
 * Converts a completed/saved month's calculated cumulative figures into the
 * opening balances for the immediately following month in the same financial year.
 */
export function extractClosingAsOpeningBalances(
  calc: MprCalculatedData
): MprOpeningBalances {
  const stripTotal = <T extends { total: number }>(obj: T): Omit<T, "total"> => {
    const { total: _total, ...rest } = obj;
    return rest;
  };

  return {
    financial: {
      cash: {
        training: calc.financial.cash.training.cumulative,
        tooling: calc.financial.cash.tooling.cumulative,
        otherJobWork: calc.financial.cash.otherJobWork.cumulative,
        consultancy: calc.financial.cash.consultancy.cumulative,
        misc: calc.financial.cash.misc.cumulative,
        testing: calc.financial.cash.testing.cumulative,
        expenditure: calc.financial.cash.expenditure.cumulative,
      },
      accrual: {
        training: calc.financial.accrual.training.cumulative,
        tooling: calc.financial.accrual.tooling.cumulative,
        otherJobWork: calc.financial.accrual.otherJobWork.cumulative,
        consultancy: calc.financial.accrual.consultancy.cumulative,
        misc: calc.financial.accrual.misc.cumulative,
        testing: calc.financial.accrual.testing.cumulative,
        expenditure: calc.financial.accrual.expenditure.cumulative,
      },
    },
    physical: {
      toolingMsmeNos: calc.physical.toolingMsmeNos.cumulative,
      toolingMsmeValue: calc.physical.toolingMsmeValue.cumulative,
      toolingOthersNos: calc.physical.toolingOthersNos.cumulative,
      toolingOthersValue: calc.physical.toolingOthersValue.cumulative,
      jobWorkMsmeNos: calc.physical.jobWorkMsmeNos.cumulative,
      jobWorkMsmeValue: calc.physical.jobWorkMsmeValue.cumulative,
      jobWorkOthersNos: calc.physical.jobWorkOthersNos.cumulative,
      jobWorkOthersValue: calc.physical.jobWorkOthersValue.cumulative,
      consultancyMsmeNos: calc.physical.consultancyMsmeNos.cumulative,
      consultancyOthersNos: calc.physical.consultancyOthersNos.cumulative,
      anyOthersNos: calc.physical.anyOthersNos.cumulative,
    },
    training: {
      longTermCourses: [
        calc.training.longTermCourses[0].cumulative,
        calc.training.longTermCourses[1].cumulative,
        calc.training.longTermCourses[2].cumulative,
      ],
      longTermCoursesCompleted: calc.training.longTermCoursesCompleted.cumulative,
      shortTermCourses: calc.training.shortTermCourses.cumulative,
      shortTermTrainees: calc.training.shortTermTrainees.cumulative,
      othersCourses: calc.training.othersCourses.cumulative,
      othersTrainees: calc.training.othersTrainees.cumulative,
      seminarsCount: calc.training.seminarsCount.cumulative,
      seminarsParticipants: calc.training.seminarsParticipants.cumulative,
      socialCategory: stripTotal(calc.training.socialCategory.cumulative) as SocialCategoryValues,
      gender: stripTotal(calc.training.gender.cumulative) as GenderValues,
      education: stripTotal(calc.training.education.cumulative) as EducationValues,
      age: stripTotal(calc.training.age.cumulative) as AgeValues,
      ph: calc.training.ph.cumulative,
    },
    budget: {
      carryForwardUtilization: calc.budget.carryForward.utilizationCumulative,
      giaReleasedUtilization: calc.budget.giaReleased.utilizationCumulative,
    },
    machine: {
      cumulative: calc.machine.cumulative,
    },
    nsqf: {
      nsqf: calc.nsqf.nsqf.cumulative,
      nsqfExempted: calc.nsqf.nsqfExempted.cumulative,
      nonNsqf: calc.nsqf.nonNsqf.cumulative,
    },
    placement: {
      certified: {
        nsqf: calc.placement.certified.nsqf.cumulative,
        nsqfExempted: calc.placement.certified.nsqfExempted.cumulative,
        nonNsqf: calc.placement.certified.nonNsqf.cumulative,
      },
      optedForPlacement: {
        nsqf: calc.placement.optedForPlacement.nsqf.cumulative,
        nsqfExempted: calc.placement.optedForPlacement.nsqfExempted.cumulative,
        nonNsqf: calc.placement.optedForPlacement.nonNsqf.cumulative,
      },
      registeredOnSampark: {
        nsqf: calc.placement.registeredOnSampark.nsqf.cumulative,
        nsqfExempted: calc.placement.registeredOnSampark.nsqfExempted.cumulative,
        nonNsqf: calc.placement.registeredOnSampark.nonNsqf.cumulative,
      },
      gotPlacement: {
        nsqf: calc.placement.gotPlacement.nsqf.cumulative,
        nsqfExempted: calc.placement.gotPlacement.nsqfExempted.cumulative,
        nonNsqf: calc.placement.gotPlacement.nonNsqf.cumulative,
      },
      alreadyEmployed: {
        nsqf: calc.placement.alreadyEmployed.nsqf.cumulative,
        nsqfExempted: calc.placement.alreadyEmployed.nsqfExempted.cumulative,
        nonNsqf: calc.placement.alreadyEmployed.nonNsqf.cumulative,
      },
      optedForHigherStudies: {
        nsqf: calc.placement.optedForHigherStudies.nsqf.cumulative,
        nsqfExempted: calc.placement.optedForHigherStudies.nsqfExempted.cumulative,
        nonNsqf: calc.placement.optedForHigherStudies.nonNsqf.cumulative,
      },
      optedForSelfEmployment: {
        nsqf: calc.placement.optedForSelfEmployment.nsqf.cumulative,
        nsqfExempted: calc.placement.optedForSelfEmployment.nsqfExempted.cumulative,
        nonNsqf: calc.placement.optedForSelfEmployment.nonNsqf.cumulative,
      },
      yetToBePlaced: {
        nsqf: calc.placement.yetToBePlaced.nsqf.cumulative,
        nsqfExempted: calc.placement.yetToBePlaced.nsqfExempted.cumulative,
        nonNsqf: calc.placement.yetToBePlaced.nonNsqf.cumulative,
      },
    },
  };
}
