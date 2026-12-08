import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { calculateMpr } from "../src/lib/mpr/calculator";
import {
  createEmptyOpeningBalances,
  getFinancialYear,
} from "../src/lib/mpr/constants";
import type { MprInputData, MprOpeningBalances } from "../src/lib/mpr/types";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "MprAdmin@2026";
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { username },
    update: { passwordHash },
    create: { username, passwordHash },
  });

  // Seed November 2026 baseline report matching the supplied template (as DRAFT for review)
  const existingNov = await prisma.report.findUnique({
    where: { month_year: { month: 11, year: 2026 } },
  });

  if (!existingNov) {
    const opening: MprOpeningBalances = {
      ...createEmptyOpeningBalances(),
      financial: {
        cash: {
          training: 60.64,
          tooling: 0,
          otherJobWork: 7.23,
          consultancy: 0,
          misc: 3.53,
          testing: 0,
          expenditure: 154.7,
        },
        accrual: {
          training: 81.4,
          tooling: 0,
          otherJobWork: 7.45,
          consultancy: 0,
          misc: 3.53,
          testing: 0,
          expenditure: 154.7,
        },
      },
      physical: {
        toolingMsmeNos: 0,
        toolingMsmeValue: 0,
        toolingOthersNos: 0,
        toolingOthersValue: 0,
        jobWorkMsmeNos: 50,
        jobWorkMsmeValue: 7.45,
        jobWorkOthersNos: 0,
        jobWorkOthersValue: 0,
        consultancyMsmeNos: 2,
        consultancyOthersNos: 4,
        anyOthersNos: 89,
      },
      training: {
        longTermCourses: [9, 8, 0],
        longTermCoursesCompleted: 0,
        shortTermCourses: 13,
        shortTermTrainees: 158,
        othersCourses: 15,
        othersTrainees: 673,
        seminarsCount: 0,
        seminarsParticipants: 0,
        socialCategory: { gen: 743, sc: 35, st: 51, obc: 2, min: 0 },
        gender: { men: 686, women: 145, transgender: 0 },
        education: {
          below10th: 37,
          hsc10th: 658,
          intermediate12th: 95,
          itiPursuing: 8,
          diplomaPursuing: 17,
          graduateNonTechPursuing: 0,
          graduateTechPursuing: 16,
          pgNonTechPursuing: 0,
          pgTechPursuing: 0,
          phdMphil: 0,
        },
        age: { age15to20: 574, age21to25: 240, age26to30: 0, age31to40: 17, above40: 0 },
        ph: 0,
      },
      nsqf: { nsqf: 17, nsqfExempted: 60, nonNsqf: 754 },
      placement: {
        certified: { nsqf: 17, nsqfExempted: 60, nonNsqf: 754 },
        optedForPlacement: { nsqf: 17, nsqfExempted: 0, nonNsqf: 0 },
        registeredOnSampark: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
        gotPlacement: { nsqf: 17, nsqfExempted: 0, nonNsqf: 0 },
        alreadyEmployed: { nsqf: 0, nsqfExempted: 16, nonNsqf: 0 },
        optedForHigherStudies: { nsqf: 0, nsqfExempted: 44, nonNsqf: 728 },
        optedForSelfEmployment: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
        yetToBePlaced: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
      },
    };

    const input: MprInputData = {
      financial: {
        cash: {
          training: { target: 300, duringMonth: 6.9 },
          productionTarget: 50,
          tooling: { target: 0, duringMonth: 0 },
          otherJobWork: { target: 0, duringMonth: 0.89 },
          consultancy: { target: 0, duringMonth: 0 },
          misc: { target: 0, duringMonth: 0.2 },
          testing: { target: 0, duringMonth: 0 },
          expenditure: { target: 350, duringMonth: 26.09 },
        },
        accrual: {
          training: { target: 300, duringMonth: 29.7 },
          productionTarget: 50,
          tooling: { target: 0, duringMonth: 0 },
          otherJobWork: { target: 0, duringMonth: 1.8 },
          consultancy: { target: 0, duringMonth: 0 },
          misc: { target: 0, duringMonth: 0.2 },
          testing: { target: 0, duringMonth: 0 },
          expenditure: { target: 350, duringMonth: 26.09 },
        },
      },
      physical: {
        toolingMsmeNos: { target: 0, duringMonth: 0 },
        toolingMsmeValue: 0,
        toolingOthersNos: { target: 0, duringMonth: 0 },
        toolingOthersValue: 0,
        jobWorkMsmeNos: { target: 0, duringMonth: 12 },
        jobWorkMsmeValue: 1.8,
        jobWorkOthersNos: { target: 0, duringMonth: 0 },
        jobWorkOthersValue: 0,
        consultancyMsmeNos: { target: 0, duringMonth: 0 },
        consultancyOthersNos: { target: 0, duringMonth: 1 },
        anyOthersNos: { target: 0, duringMonth: 0 },
        totalTargetNos: 200,
      },
      training: {
        longTermCourses: [
          { slNo: 1, programName: "", target: 0, duringMonth: 0 },
          { slNo: 2, programName: "", target: 0, duringMonth: 0 },
          { slNo: 3, programName: "", target: 0, duringMonth: 0 },
        ],
        longTermCoursesCompletedDuringMonth: 0,
        shortTermCourses: { target: 0, duringMonth: 18 },
        shortTermTrainees: { target: 0, duringMonth: 460 },
        othersCoursesDuringMonth: 14,
        othersTrainees: { target: 0, duringMonth: 700 },
        totalCoursesTarget: 0,
        totalTraineesTarget: 0,
        seminarsCount: { target: 0, duringMonth: 0 },
        seminarsParticipants: { target: 0, duringMonth: 0 },
        socialCategory: { gen: 892, sc: 100, st: 84, obc: 84, min: 0 },
        gender: { men: 1081, women: 79, transgender: 0 },
        education: {
          below10th: 0,
          hsc10th: 700,
          intermediate12th: 460,
          itiPursuing: 0,
          diplomaPursuing: 0,
          graduateNonTechPursuing: 0,
          graduateTechPursuing: 0,
          pgNonTechPursuing: 0,
          pgTechPursuing: 0,
          phdMphil: 0,
        },
        age: { age15to20: 0, age21to25: 760, age26to30: 400, age31to40: 0, above40: 0 },
        ph: 0,
      },
      budget: {
        carryForward: { amount: 0, utilizationDuringMonth: 0 },
        giaReleased: { amount: 0, utilizationDuringMonth: 0 },
      },
      staff: {
        sanctioned: { groupA: 19, groupB: 35, groupC: 6, groupD: 0 },
        inPosition: { groupA: 3, groupB: 2, groupC: 0, groupD: 0 },
      },
      machine: { duringMonth: 0 },
      textSections: {
        visits:
          "1. Nationwide GRAM YUVA SHAKTI Campaign 2026 district launch event organised at MSME Technology centre sitarganj . Total participation was 105 nos. which includes members of GM DIC, NABARD, Samaj kalyan Vibhag and entrepreneurs.\n2. Visited M/s GPPL Sitarganj , Punjab Bevel Gears , PES Engineers etc for job work enquiries .",
        achievements:
          "TRAINING:- 1.Successfully Completed 3.5 Months Assistant Operator CNC Turning Tool Room (SC/ST Hub) Course at MSME TC Sitarganj for 30 participants. 2. Successfully Completed 2.5 Months Certificate Course in Wood Panel Processing Techniques (Carpentry-5th Batch) Course at MSME TC Sitarganj for 30 participants. 3. Successfully Completed 04 Weeks ESDP Courses (Computer Hard. & Maintenance/ ESDP Solar Energy Technology Application/Refrigeration Air Cond. Home Appl. & Carpentry) Course at MSME TC Sitarganj for 400 participants (16 Nos Batch). 4. Successfully Completed 14 Nos EAP Course at MSME TC Sitarganj for 700 participants.\nPRODUCTION :- \n1. Successfully completed and delivered after VMC Machining 01 no. Fork shifter drag pattern to M/s Ghaziabad Precision Products Pvt. Ltd. dated 05/11/2026.\n2. Successfully completed and delivered after HAAS VMC Machining 01 no. Robot base to M/sNexon Technologies dated 12/11/2026.\n3. Successfully completed and delivered after VMC Machining 10 nos. Foundry pattern to M/s Ghaziabad Precision Products Pvt. Ltd. dated 28/11/2026.\n4. Successfully completed and delivered after VMC Machining 06 nos. Forging Die sets( 24 Nos. ) to M/s Ghaziabad Precision Products Pvt. Ltd. dated 30/11/2026.",
        shortfalls: "",
        promotionalActivities: "",
      },
      nsqf: {
        nsqfDuringMonth: 30,
        nsqfExemptedDuringMonth: 0,
        nonNsqfDuringMonth: 1130,
      },
      placement: {
        certified: { nsqf: 30, nsqfExempted: 0, nonNsqf: 1130 },
        optedForPlacement: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
        registeredOnSampark: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
        gotPlacement: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
        alreadyEmployed: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
        optedForHigherStudies: { nsqf: 30, nsqfExempted: 400, nonNsqf: 730 },
        optedForSelfEmployment: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
        yetToBePlaced: { nsqf: 0, nsqfExempted: 0, nonNsqf: 0 },
      },
    };

    const calculated = calculateMpr(input, opening);

    await prisma.report.create({
      data: {
        month: 11,
        year: 2026,
        financialYear: getFinancialYear(11, 2026),
        status: "DRAFT",
        data: {
          create: {
            openingBalances: opening as object,
            financialData: input.financial as object,
            physicalData: input.physical as object,
            trainingData: input.training as object,
            budgetData: input.budget as object,
            staffData: input.staff as object,
            machineData: input.machine as object,
            textSections: input.textSections as object,
            nsqfData: input.nsqf as object,
            placementData: input.placement as object,
            calculatedData: calculated as object,
            warnings: [],
          },
        },
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
