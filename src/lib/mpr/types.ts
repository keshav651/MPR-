export type ReportStatus = "DRAFT" | "COMPLETED";

export interface TargetDuringInput {
  target: number;
  duringMonth: number;
}

export interface FinancialBasisInput {
  training: TargetDuringInput;
  productionTarget: number;
  tooling: TargetDuringInput;
  otherJobWork: TargetDuringInput;
  consultancy: TargetDuringInput;
  misc: TargetDuringInput;
  testing: TargetDuringInput;
  expenditure: TargetDuringInput;
}

export interface FinancialInput {
  cash: FinancialBasisInput;
  accrual: FinancialBasisInput;
}

export interface PhysicalInput {
  toolingMsmeNos: TargetDuringInput;
  toolingMsmeValue: number;
  toolingOthersNos: TargetDuringInput;
  toolingOthersValue: number;
  jobWorkMsmeNos: TargetDuringInput;
  jobWorkMsmeValue: number;
  jobWorkOthersNos: TargetDuringInput;
  jobWorkOthersValue: number;
  consultancyMsmeNos: TargetDuringInput;
  consultancyOthersNos: TargetDuringInput;
  anyOthersNos: TargetDuringInput;
  totalTargetNos: number;
}

export interface LongTermCourseInput {
  slNo: number;
  programName: string;
  target: number;
  duringMonth: number;
}

export interface SocialCategoryValues {
  gen: number;
  sc: number;
  st: number;
  obc: number;
  min: number;
}

export interface GenderValues {
  men: number;
  women: number;
  transgender: number;
}

export interface EducationValues {
  below10th: number;
  hsc10th: number;
  intermediate12th: number;
  itiPursuing: number;
  diplomaPursuing: number;
  graduateNonTechPursuing: number;
  graduateTechPursuing: number;
  pgNonTechPursuing: number;
  pgTechPursuing: number;
  phdMphil: number;
}

export interface AgeValues {
  age15to20: number;
  age21to25: number;
  age26to30: number;
  age31to40: number;
  above40: number;
}

export interface TrainingInput {
  longTermCourses: [LongTermCourseInput, LongTermCourseInput, LongTermCourseInput];
  longTermCoursesCompletedDuringMonth: number;
  shortTermCourses: TargetDuringInput;
  shortTermTrainees: TargetDuringInput;
  othersCoursesDuringMonth: number;
  othersTrainees: TargetDuringInput;
  totalCoursesTarget: number;
  totalTraineesTarget: number;
  seminarsCount: TargetDuringInput;
  seminarsParticipants: TargetDuringInput;
  socialCategory: SocialCategoryValues;
  gender: GenderValues;
  education: EducationValues;
  age: AgeValues;
  ph: number;
}

export interface BudgetRowInput {
  amount: number;
  utilizationDuringMonth: number;
}

export interface BudgetInput {
  carryForward: BudgetRowInput;
  giaReleased: BudgetRowInput;
}

export interface StaffGroupValues {
  groupA: number;
  groupB: number;
  groupC: number;
  groupD: number;
}

export interface StaffInput {
  sanctioned: StaffGroupValues;
  inPosition: StaffGroupValues;
}

export interface MachineInput {
  duringMonth: number;
}

export interface TextSectionsInput {
  visits: string;
  achievements: string;
  shortfalls: string;
  promotionalActivities: string;
}

export interface NsqfInput {
  nsqfDuringMonth: number;
  nsqfExemptedDuringMonth: number;
  nonNsqfDuringMonth: number;
}

export interface PlacementRowInput {
  nsqf: number;
  nsqfExempted: number;
  nonNsqf: number;
}

export interface PlacementInput {
  certified: PlacementRowInput;
  optedForPlacement: PlacementRowInput;
  registeredOnSampark: PlacementRowInput;
  gotPlacement: PlacementRowInput;
  alreadyEmployed: PlacementRowInput;
  optedForHigherStudies: PlacementRowInput;
  optedForSelfEmployment: PlacementRowInput;
  yetToBePlaced: PlacementRowInput;
}

export interface MprInputData {
  financial: FinancialInput;
  physical: PhysicalInput;
  training: TrainingInput;
  budget: BudgetInput;
  staff: StaffInput;
  machine: MachineInput;
  textSections: TextSectionsInput;
  nsqf: NsqfInput;
  placement: PlacementInput;
}

export interface MprOpeningBalances {
  financial: {
    cash: {
      training: number;
      tooling: number;
      otherJobWork: number;
      consultancy: number;
      misc: number;
      testing: number;
      expenditure: number;
    };
    accrual: {
      training: number;
      tooling: number;
      otherJobWork: number;
      consultancy: number;
      misc: number;
      testing: number;
      expenditure: number;
    };
  };
  physical: {
    toolingMsmeNos: number;
    toolingMsmeValue: number;
    toolingOthersNos: number;
    toolingOthersValue: number;
    jobWorkMsmeNos: number;
    jobWorkMsmeValue: number;
    jobWorkOthersNos: number;
    jobWorkOthersValue: number;
    consultancyMsmeNos: number;
    consultancyOthersNos: number;
    anyOthersNos: number;
  };
  training: {
    longTermCourses: [number, number, number];
    longTermCoursesCompleted: number;
    shortTermCourses: number;
    shortTermTrainees: number;
    othersCourses: number;
    othersTrainees: number;
    seminarsCount: number;
    seminarsParticipants: number;
    socialCategory: SocialCategoryValues;
    gender: GenderValues;
    education: EducationValues;
    age: AgeValues;
    ph: number;
  };
  budget: {
    carryForwardUtilization: number;
    giaReleasedUtilization: number;
  };
  machine: {
    cumulative: number;
  };
  nsqf: {
    nsqf: number;
    nsqfExempted: number;
    nonNsqf: number;
  };
  placement: PlacementInput;
}

export interface CalculatedLineItem {
  target: number;
  duringMonth: number;
  prevCumulative: number;
  cumulative: number;
  percentTarget: number | null;
}

export interface CalculatedFinancialBasis {
  training: CalculatedLineItem;
  production: CalculatedLineItem;
  tooling: CalculatedLineItem;
  otherJobWork: CalculatedLineItem;
  consultancy: CalculatedLineItem;
  misc: CalculatedLineItem;
  testing: CalculatedLineItem;
  totalIncome: CalculatedLineItem;
  expenditure: CalculatedLineItem;
  excessIncome: {
    duringMonth: number;
    cumulative: number;
  };
  percentRecovery: {
    duringMonth: number | null;
    cumulative: number | null;
  };
}

export interface CalculatedLongTermCourse {
  slNo: number;
  programName: string;
  target: number;
  duringMonth: number;
  prevCumulative: number;
  cumulative: number;
  percentTarget: number | null;
}

export interface CalculatedBifurcationRow<T> {
  duringMonth: T & { total: number };
  prevCumulative: T & { total: number };
  cumulative: T & { total: number };
}

export interface CalculatedBudgetRow {
  amount: number;
  utilizationDuringMonth: number;
  prevUtilizationCumulative: number;
  utilizationCumulative: number;
  balance: number;
}

export interface CalculatedPlacementRow {
  nsqf: { duringMonth: number; prevCumulative: number; cumulative: number };
  nsqfExempted: { duringMonth: number; prevCumulative: number; cumulative: number };
  nonNsqf: { duringMonth: number; prevCumulative: number; cumulative: number };
}

export interface MprCalculatedData {
  financial: {
    cash: CalculatedFinancialBasis;
    accrual: CalculatedFinancialBasis;
  };
  physical: {
    toolingMsmeNos: CalculatedLineItem;
    toolingMsmeValue: { duringMonth: number; prevCumulative: number; cumulative: number };
    toolingOthersNos: CalculatedLineItem;
    toolingOthersValue: { duringMonth: number; prevCumulative: number; cumulative: number };
    jobWorkMsmeNos: CalculatedLineItem;
    jobWorkMsmeValue: { duringMonth: number; prevCumulative: number; cumulative: number };
    jobWorkOthersNos: CalculatedLineItem;
    jobWorkOthersValue: { duringMonth: number; prevCumulative: number; cumulative: number };
    consultancyMsmeNos: CalculatedLineItem;
    consultancyOthersNos: CalculatedLineItem;
    anyOthersNos: CalculatedLineItem;
    totalNos: CalculatedLineItem;
    totalValue: { duringMonth: number; prevCumulative: number; cumulative: number };
  };
  training: {
    longTermCourses: [CalculatedLongTermCourse, CalculatedLongTermCourse, CalculatedLongTermCourse];
    longTermTotal: CalculatedLineItem;
    longTermCoursesCompleted: { duringMonth: number; prevCumulative: number; cumulative: number };
    shortTermCourses: CalculatedLineItem;
    shortTermTrainees: CalculatedLineItem;
    othersCourses: { duringMonth: number; prevCumulative: number; cumulative: number };
    othersTrainees: CalculatedLineItem;
    totalCourses: CalculatedLineItem;
    totalTrainees: CalculatedLineItem;
    seminarsCount: CalculatedLineItem;
    seminarsParticipants: CalculatedLineItem;
    socialCategory: CalculatedBifurcationRow<SocialCategoryValues>;
    gender: CalculatedBifurcationRow<GenderValues>;
    education: CalculatedBifurcationRow<EducationValues>;
    age: CalculatedBifurcationRow<AgeValues>;
    ph: { duringMonth: number; prevCumulative: number; cumulative: number };
  };
  budget: {
    carryForward: CalculatedBudgetRow;
    giaReleased: CalculatedBudgetRow;
    total: CalculatedBudgetRow;
  };
  staff: {
    sanctioned: StaffGroupValues & { total: number };
    inPosition: StaffGroupValues & { total: number };
  };
  machine: {
    duringMonth: number;
    prevCumulative: number;
    cumulative: number;
  };
  nsqf: {
    nsqf: { duringMonth: number; prevCumulative: number; cumulative: number };
    nsqfExempted: { duringMonth: number; prevCumulative: number; cumulative: number };
    nonNsqf: { duringMonth: number; prevCumulative: number; cumulative: number };
    total: { duringMonth: number; prevCumulative: number; cumulative: number };
  };
  placement: {
    certified: CalculatedPlacementRow;
    optedForPlacement: CalculatedPlacementRow;
    registeredOnSampark: CalculatedPlacementRow;
    gotPlacement: CalculatedPlacementRow;
    alreadyEmployed: CalculatedPlacementRow;
    optedForHigherStudies: CalculatedPlacementRow;
    optedForSelfEmployment: CalculatedPlacementRow;
    yetToBePlaced: CalculatedPlacementRow;
  };
}

export interface ValidationIssue {
  code: string;
  section: string;
  field?: string;
  message: string;
}

export interface MprValidationResult {
  isValid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}
