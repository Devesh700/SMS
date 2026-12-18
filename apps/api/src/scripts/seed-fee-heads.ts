import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const schools = await prisma.school.findMany();
  for (const school of schools) {
    const defaultHeads = [
      {
        name: "Tuition Fee",
        code: "TUI-GEN",
        category: "ACADEMIC",
        frequency: "QUARTERLY",
        isRefundable: false,
        taxable: false,
        gstRate: 0,
        ledgerAccountCode: "ACC-3001",
        dueDateRule: "10th of every quarter",
        description: "Core academic curriculum and instructional fees",
      },
      {
        name: "Computer & STEM Lab Fee",
        code: "LAB-STEM",
        category: "INFRASTRUCTURE",
        frequency: "ANNUAL",
        isRefundable: false,
        taxable: false,
        gstRate: 0,
        ledgerAccountCode: "ACC-3002",
        dueDateRule: "Beginning of academic session",
        description: "Hands-on robotics, computer labs, and digital learning tools",
      },
      {
        name: "School Transport Service",
        code: "TRN-BUS",
        category: "TRANSPORT",
        frequency: "MONTHLY",
        isRefundable: false,
        taxable: true,
        gstRate: 5,
        ledgerAccountCode: "ACC-3003",
        dueDateRule: "5th of every month",
        description: "Daily pickup and drop-off transport across designated routes",
      },
      {
        name: "Examination & Assessment Fee",
        code: "EXM-TERM",
        category: "EXAMINATION",
        frequency: "HALF_YEARLY",
        isRefundable: false,
        taxable: false,
        gstRate: 0,
        ledgerAccountCode: "ACC-3004",
        dueDateRule: "Prior to term examinations",
        description: "Paper printing, standardized testing, and report card publishing",
      },
      {
        name: "Annual Development & Library Deposit",
        code: "DEP-CAUT",
        category: "MISCELLANEOUS",
        frequency: "ONE_TIME",
        isRefundable: true,
        taxable: false,
        gstRate: 0,
        ledgerAccountCode: "ACC-2001",
        dueDateRule: "At the time of student admission",
        description: "Refundable caution deposit returned upon school clearance/alumni transfer",
      },
    ];

    for (const head of defaultHeads) {
      await prisma.feeHead.upsert({
        where: {
          schoolId_code: {
            schoolId: school.id,
            code: head.code,
          },
        },
        update: {},
        create: {
          schoolId: school.id,
          ...head,
        },
      });
    }
    console.log(`Seeded standard fee heads for school: ${school.name}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
