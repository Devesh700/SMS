import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting SchoolERP database seed...");

  // 1. Create Default School
  const school = await prisma.school.upsert({
    where: { code: "SPRINGFIELD" },
    update: {},
    create: {
      name: "Springfield Academy",
      code: "SPRINGFIELD",
      timezone: "Asia/Kolkata",
      academicYearStart: 4,
    },
  });

  console.log(`✅ School created: ${school.name} (Code: ${school.code})`);

  // Hash password for default accounts
  const passwordHash = await bcrypt.hash("AdminPassword123!", 10);
  const superPasswordHash = await bcrypt.hash("SuperAdmin123!", 10);

  // 2. Create Default Super Admin Account
  const superAdmin = await prisma.user.upsert({
    where: {
      schoolId_email: {
        schoolId: school.id,
        email: "superadmin@schoolerp.com",
      },
    },
    update: {},
    create: {
      schoolId: school.id,
      email: "superadmin@schoolerp.com",
      passwordHash: superPasswordHash,
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
  });

  console.log(`✅ Super Admin created: ${superAdmin.email}`);

  // 3. Create Default School Admin Account
  const schoolAdmin = await prisma.user.upsert({
    where: {
      schoolId_email: {
        schoolId: school.id,
        email: "admin@springfield.com",
      },
    },
    update: {},
    create: {
      schoolId: school.id,
      email: "admin@springfield.com",
      passwordHash,
      role: Role.SCHOOL_ADMIN,
      isActive: true,
    },
  });

  console.log(`✅ School Admin created: ${schoolAdmin.email}`);

  // 4. Create Default Academic Year
  const academicYear = await prisma.academicYear.upsert({
    where: {
      schoolId_label: {
        schoolId: school.id,
        label: "2026-2027",
      },
    },
    update: {},
    create: {
      schoolId: school.id,
      label: "2026-2027",
      startDate: new Date("2026-04-01T00:00:00.000Z"),
      endDate: new Date("2027-03-31T23:59:59.999Z"),
      isCurrent: true,
    },
  });

  console.log(`✅ Academic Year created: ${academicYear.label}`);

  // 5. Create Default Class & Sections
  const classA = await prisma.classSection.upsert({
    where: {
      schoolId_academicYearId_className_section: {
        schoolId: school.id,
        academicYearId: academicYear.id,
        className: "Class 10",
        section: "A",
      },
    },
    update: {},
    create: {
      schoolId: school.id,
      academicYearId: academicYear.id,
      className: "Class 10",
      section: "A",
    },
  });

  const classB = await prisma.classSection.upsert({
    where: {
      schoolId_academicYearId_className_section: {
        schoolId: school.id,
        academicYearId: academicYear.id,
        className: "Class 10",
        section: "B",
      },
    },
    update: {},
    create: {
      schoolId: school.id,
      academicYearId: academicYear.id,
      className: "Class 10",
      section: "B",
    },
  });

  console.log(`✅ Class Sections created: ${classA.className}-${classA.section}, ${classB.className}-${classB.section}`);

  // 6. Create Default Master Subjects
  const subjects = [
    { name: "Mathematics", code: "MATH101" },
    { name: "Physics", code: "PHY101" },
    { name: "English Literature", code: "ENG101" },
  ];

  for (const s of subjects) {
    await prisma.subject.upsert({
      where: {
        schoolId_name: {
          schoolId: school.id,
          name: s.name,
        },
      },
      update: {},
      create: {
        schoolId: school.id,
        name: s.name,
        code: s.code,
      },
    });
  }

  console.log(`✅ Master Subjects created: ${subjects.map((s) => s.name).join(", ")}`);

  console.log("\n🎉 Seed completed successfully!");
  console.log("-------------------------------------------------------");
  console.log("School Code     : SPRINGFIELD");
  console.log("School Admin    : admin@springfield.com / AdminPassword123!");
  console.log("Super Admin     : superadmin@schoolerp.com / SuperAdmin123!");
  console.log("-------------------------------------------------------");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
