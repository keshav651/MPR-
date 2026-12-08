import { z } from "zod";
import { isFinancialYearStart } from "./constants";
import type {
  MprCalculatedData,
  MprInputData,
  MprValidationResult,
  ValidationIssue,
} from "./types";

const nonNegMoney = z.number().finite().min(0, "Must be 0 or greater");
const nonNegInt = z.number().int("Must be a whole number").min(0, "Must be 0 or greater");

const targetDuringMoneySchema = z.object({
  target: nonNegMoney,
  duringMonth: nonNegMoney,
});

const targetDuringIntSchema = z.object({
  target: nonNegInt,
  duringMonth: nonNegInt,
});

const financialBasisSchema = z.object({
  training: targetDuringMoneySchema,
  productionTarget: nonNegMoney,
  tooling: targetDuringMoneySchema,
  otherJobWork: targetDuringMoneySchema,
  consultancy: targetDuringMoneySchema,
  misc: targetDuringMoneySchema,
  testing: targetDuringMoneySchema,
  expenditure: targetDuringMoneySchema,
});

const socialCategorySchema = z.object({
  gen: nonNegInt,
  sc: nonNegInt,
  st: nonNegInt,
  obc: nonNegInt,
  min: nonNegInt,
});

const genderSchema = z.object({
  men: nonNegInt,
  women: nonNegInt,
  transgender: nonNegInt,
});

const educationSchema = z.object({
  below10th: nonNegInt,
  hsc10th: nonNegInt,
  intermediate12th: nonNegInt,
  itiPursuing: nonNegInt,
  diplomaPursuing: nonNegInt,
  graduateNonTechPursuing: nonNegInt,
  graduateTechPursuing: nonNegInt,
  pgNonTechPursuing: nonNegInt,
  pgTechPursuing: nonNegInt,
  phdMphil: nonNegInt,
});

const ageSchema = z.object({
  age15to20: nonNegInt,
  age21to25: nonNegInt,
  age26to30: nonNegInt,
  age31to40: nonNegInt,
  above40: nonNegInt,
});

const placementRowSchema = z.object({
  nsqf: nonNegInt,
  nsqfExempted: nonNegInt,
  nonNsqf: nonNegInt,
});

const placementSchema = z.object({
  certified: placementRowSchema,
  optedForPlacement: placementRowSchema,
  registeredOnSampark: placementRowSchema,
  gotPlacement: placementRowSchema,
  alreadyEmployed: placementRowSchema,
  optedForHigherStudies: placementRowSchema,
  optedForSelfEmployment: placementRowSchema,
  yetToBePlaced: placementRowSchema,
});

export const mprInputSchema = z.object({
  financial: z.object({
    cash: financialBasisSchema,
    accrual: financialBasisSchema,
  }),
  physical: z.object({
    toolingMsmeNos: targetDuringIntSchema,
    toolingMsmeValue: nonNegMoney,
    toolingOthersNos: targetDuringIntSchema,
    toolingOthersValue: nonNegMoney,
    jobWorkMsmeNos: targetDuringIntSchema,
    jobWorkMsmeValue: nonNegMoney,
    jobWorkOthersNos: targetDuringIntSchema,
    jobWorkOthersValue: nonNegMoney,
    consultancyMsmeNos: targetDuringIntSchema,
    consultancyOthersNos: targetDuringIntSchema,
    anyOthersNos: targetDuringIntSchema,
    totalTargetNos: nonNegInt,
  }),
  training: z.object({
    longTermCourses: z.tuple([
      z.object({
        slNo: z.number().int(),
        programName: z.string().max(200),
        target: nonNegInt,
        duringMonth: nonNegInt,
      }),
      z.object({
        slNo: z.number().int(),
        programName: z.string().max(200),
        target: nonNegInt,
        duringMonth: nonNegInt,
      }),
      z.object({
        slNo: z.number().int(),
        programName: z.string().max(200),
        target: nonNegInt,
        duringMonth: nonNegInt,
      }),
    ]),
    longTermCoursesCompletedDuringMonth: nonNegInt,
    shortTermCourses: targetDuringIntSchema,
    shortTermTrainees: targetDuringIntSchema,
    othersCoursesDuringMonth: nonNegInt,
    othersTrainees: targetDuringIntSchema,
    totalCoursesTarget: nonNegInt,
    totalTraineesTarget: nonNegInt,
    seminarsCount: targetDuringIntSchema,
    seminarsParticipants: targetDuringIntSchema,
    socialCategory: socialCategorySchema,
    gender: genderSchema,
    education: educationSchema,
    age: ageSchema,
    ph: nonNegInt,
  }),
  budget: z.object({
    carryForward: z.object({
      amount: nonNegMoney,
      utilizationDuringMonth: nonNegMoney,
    }),
    giaReleased: z.object({
      amount: nonNegMoney,
      utilizationDuringMonth: nonNegMoney,
    }),
  }),
  staff: z.object({
    sanctioned: z.object({
      groupA: nonNegInt,
      groupB: nonNegInt,
      groupC: nonNegInt,
      groupD: nonNegInt,
    }),
    inPosition: z.object({
      groupA: nonNegInt,
      groupB: nonNegInt,
      groupC: nonNegInt,
      groupD: nonNegInt,
    }),
  }),
  machine: z.object({
    duringMonth: nonNegInt,
  }),
  textSections: z.object({
    visits: z.string().max(10000),
    achievements: z.string().max(10000),
    shortfalls: z.string().max(10000),
    promotionalActivities: z.string().max(10000),
  }),
  nsqf: z.object({
    nsqfDuringMonth: nonNegInt,
    nsqfExemptedDuringMonth: nonNegInt,
    nonNsqfDuringMonth: nonNegInt,
  }),
  placement: placementSchema,
});

export const mprOpeningBalancesSchema = z.object({
  financial: z.object({
    cash: z.object({
      training: nonNegMoney,
      tooling: nonNegMoney,
      otherJobWork: nonNegMoney,
      consultancy: nonNegMoney,
      misc: nonNegMoney,
      testing: nonNegMoney,
      expenditure: nonNegMoney,
    }),
    accrual: z.object({
      training: nonNegMoney,
      tooling: nonNegMoney,
      otherJobWork: nonNegMoney,
      consultancy: nonNegMoney,
      misc: nonNegMoney,
      testing: nonNegMoney,
      expenditure: nonNegMoney,
    }),
  }),
  physical: z.object({
    toolingMsmeNos: nonNegInt,
    toolingMsmeValue: nonNegMoney,
    toolingOthersNos: nonNegInt,
    toolingOthersValue: nonNegMoney,
    jobWorkMsmeNos: nonNegInt,
    jobWorkMsmeValue: nonNegMoney,
    jobWorkOthersNos: nonNegInt,
    jobWorkOthersValue: nonNegMoney,
    consultancyMsmeNos: nonNegInt,
    consultancyOthersNos: nonNegInt,
    anyOthersNos: nonNegInt,
  }),
  training: z.object({
    longTermCourses: z.tuple([nonNegInt, nonNegInt, nonNegInt]),
    longTermCoursesCompleted: nonNegInt,
    shortTermCourses: nonNegInt,
    shortTermTrainees: nonNegInt,
    othersCourses: nonNegInt,
    othersTrainees: nonNegInt,
    seminarsCount: nonNegInt,
    seminarsParticipants: nonNegInt,
    socialCategory: socialCategorySchema,
    gender: genderSchema,
    education: educationSchema,
    age: ageSchema,
    ph: nonNegInt,
  }),
  budget: z.object({
    carryForwardUtilization: nonNegMoney,
    giaReleasedUtilization: nonNegMoney,
  }),
  machine: z.object({
    cumulative: nonNegInt,
  }),
  nsqf: z.object({
    nsqf: nonNegInt,
    nsqfExempted: nonNegInt,
    nonNsqf: nonNegInt,
  }),
  placement: placementSchema,
});

export const reportSavePayloadSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  status: z.enum(["DRAFT", "COMPLETED"]),
  inputData: mprInputSchema,
  openingBalances: mprOpeningBalancesSchema.optional(),
});

export interface ValidationContext {
  month: number;
  hasPreviousMonthReport: boolean;
  isFirstReportInFy: boolean;
  strictCompletion?: boolean;
}

export function validateMprBusinessRules(
  input: MprInputData,
  calc: MprCalculatedData,
  context: ValidationContext
): MprValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  // 1. Missing previous-month report warning (mid-FY start)
  if (!isFinancialYearStart(context.month) && !context.hasPreviousMonthReport) {
    warnings.push({
      code: "MISSING_PREVIOUS_MONTH",
      section: "Opening Balances",
      message:
        "No saved report found for the previous month in this financial year. Please verify Opening Balances (previous month closing figures) before finalizing.",
    });
  }

  // 2. Missing target warnings
  if (calc.financial.cash.training.cumulative > 0 && calc.financial.cash.training.target <= 0) {
    warnings.push({
      code: "MISSING_TARGET_CASH_TRAINING",
      section: "Financial (Cash)",
      field: "financial.cash.training.target",
      message: "Cash basis Training has revenue recorded but Annual Target is 0.",
    });
  }
  if (calc.financial.cash.production.cumulative > 0 && calc.financial.cash.production.target <= 0) {
    warnings.push({
      code: "MISSING_TARGET_CASH_PRODUCTION",
      section: "Financial (Cash)",
      field: "financial.cash.productionTarget",
      message: "Cash basis Production has revenue recorded but Annual Target is 0.",
    });
  }
  if (calc.financial.cash.expenditure.cumulative > 0 && calc.financial.cash.expenditure.target <= 0) {
    warnings.push({
      code: "MISSING_TARGET_CASH_EXPENDITURE",
      section: "Financial (Cash)",
      field: "financial.cash.expenditure.target",
      message: "Cash basis Expenditure is recorded but Annual Target is 0.",
    });
  }
  if (calc.financial.accrual.totalIncome.cumulative > 0 && calc.financial.accrual.totalIncome.target <= 0) {
    warnings.push({
      code: "MISSING_TARGET_ACCRUAL_INCOME",
      section: "Financial (Accrual)",
      field: "financial.accrual.training.target",
      message: "Accrual basis Total Income is greater than 0 but Annual Target is 0.",
    });
  }
  if (calc.physical.totalNos.cumulative > 0 && calc.physical.totalNos.target <= 0) {
    warnings.push({
      code: "MISSING_TARGET_PHYSICAL",
      section: "Physical",
      field: "physical.totalTargetNos",
      message: "Physical Units Benefited has achievements recorded but Total Target (Nos.) is 0.",
    });
  }

  // 3. Training total vs Bifurcation reconciliation (During Month & Cumulative)
  const expectedDuring = calc.training.totalTrainees.duringMonth;
  const expectedCum = calc.training.totalTrainees.cumulative;

  const checkBifurcation = (
    name: string,
    field: string,
    duringTotal: number,
    cumTotal: number
  ) => {
    if (duringTotal !== expectedDuring) {
      const issue: ValidationIssue = {
        code: `RECONCILE_DURING_${field.toUpperCase()}`,
        section: "Training Bifurcation",
        field,
        message: `${name} (During Month = ${duringTotal}) does not match Total Trainees Trained (${expectedDuring}).`,
      };
      if (context.strictCompletion) {
        errors.push(issue);
      } else {
        warnings.push(issue);
      }
    }
    if (cumTotal !== expectedCum) {
      const issue: ValidationIssue = {
        code: `RECONCILE_CUM_${field.toUpperCase()}`,
        section: "Training Bifurcation",
        field,
        message: `${name} (Cumulative = ${cumTotal}) does not match Cumulative Total Trainees (${expectedCum}).`,
      };
      if (context.strictCompletion) {
        errors.push(issue);
      } else {
        warnings.push(issue);
      }
    }
  };

  checkBifurcation(
    "Social Category",
    "training.socialCategory",
    calc.training.socialCategory.duringMonth.total,
    calc.training.socialCategory.cumulative.total
  );
  checkBifurcation(
    "Gender",
    "training.gender",
    calc.training.gender.duringMonth.total,
    calc.training.gender.cumulative.total
  );
  checkBifurcation(
    "Educational Qualification",
    "training.education",
    calc.training.education.duringMonth.total,
    calc.training.education.cumulative.total
  );
  checkBifurcation(
    "Age Category",
    "training.age",
    calc.training.age.duringMonth.total,
    calc.training.age.cumulative.total
  );
  checkBifurcation(
    "NSQF / Non-NSQF / Exempted",
    "nsqf",
    calc.nsqf.total.duringMonth,
    calc.nsqf.total.cumulative
  );

  // PH cannot exceed total trainees
  if (calc.training.ph.duringMonth > expectedDuring) {
    errors.push({
      code: "PH_EXCEEDS_TOTAL_DURING",
      section: "Training Bifurcation",
      field: "training.ph",
      message: `PH trainees during month (${calc.training.ph.duringMonth}) cannot exceed Total Trainees (${expectedDuring}).`,
    });
  }
  if (calc.training.ph.cumulative > expectedCum) {
    errors.push({
      code: "PH_EXCEEDS_TOTAL_CUM",
      section: "Training Bifurcation",
      field: "training.ph",
      message: `PH cumulative trainees (${calc.training.ph.cumulative}) cannot exceed Cumulative Total Trainees (${expectedCum}).`,
    });
  }

  // 4. Budget negative balance warning
  if (calc.budget.carryForward.balance < 0) {
    warnings.push({
      code: "BUDGET_CF_NEGATIVE",
      section: "Budget Details",
      field: "budget.carryForward.utilizationDuringMonth",
      message: `Carry Forward budget balance is negative (${calc.budget.carryForward.balance} Lakh).`,
    });
  }
  if (calc.budget.giaReleased.balance < 0) {
    warnings.push({
      code: "BUDGET_GIA_NEGATIVE",
      section: "Budget Details",
      field: "budget.giaReleased.utilizationDuringMonth",
      message: `GIA Released budget balance is negative (${calc.budget.giaReleased.balance} Lakh).`,
    });
  }

  // 5. Staff strength sanity check
  const checkStaff = (group: "groupA" | "groupB" | "groupC" | "groupD", label: string) => {
    if (input.staff.inPosition[group] > input.staff.sanctioned[group]) {
      warnings.push({
        code: `STAFF_EXCEEDS_${group.toUpperCase()}`,
        section: "Staff Strength",
        field: `staff.inPosition.${group}`,
        message: `Staff In Position for ${label} (${input.staff.inPosition[group]}) exceeds Sanctioned (${input.staff.sanctioned[group]}).`,
      });
    }
  };
  checkStaff("groupA", "Group A");
  checkStaff("groupB", "Group B");
  checkStaff("groupC", "Group C");
  checkStaff("groupD", "Group D");

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}
