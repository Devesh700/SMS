import { prisma } from "../lib/prisma";
import { feeAutomationService } from "../modules/fees/fee-automation.service";
import { examinationService } from "../modules/examination/examination.service";

async function main() {
  console.log("=== Starting Schema Relational & Longitudinal Backfill Migration ===");

  const schools = await prisma.school.findMany({ include: { classSections: true, academicYears: true } });
  let migratedStudents = 0;
  let unmatchedStudents = 0;
  let migratedFeeStructures = 0;

  for (const school of schools) {
    const defaultYear = school.academicYears.find((y) => y.isCurrent) || school.academicYears[0];

    // 1. Backfill Student classSectionId & joining fields
    const students = await prisma.student.findMany({ where: { schoolId: school.id } });
    for (const student of students) {
      let matchedClassSectionId = student.classSectionId;

      if (!matchedClassSectionId && (student.classId || student.sectionId)) {
        const matchedCS = school.classSections.find(
          (cs) =>
            cs.className.toLowerCase() === (student.classId || "").toLowerCase() &&
            cs.section.toLowerCase() === (student.sectionId || "A").toLowerCase()
        );

        if (matchedCS) {
          matchedClassSectionId = matchedCS.id;
        } else {
          unmatchedStudents++;
          console.warn(`[WARN] Student ${student.admissionNo} (${student.firstName}) has no matching ClassSection for classId='${student.classId}', section='${student.sectionId}'`);
        }
      }

      const joiningYearId = student.joiningAcademicYearId || defaultYear?.id || null;
      const joiningCSId = student.joiningClassSectionId || matchedClassSectionId || null;

      await prisma.student.update({
        where: { id: student.id },
        data: {
          classSectionId: matchedClassSectionId,
          joiningAcademicYearId: joiningYearId,
          joiningClassSectionId: joiningCSId,
        },
      });
      migratedStudents++;
    }

    // 2. Backfill FeeStructure classSectionId
    const feeStructures = await prisma.feeStructure.findMany({ where: { schoolId: school.id } });
    for (const fs of feeStructures) {
      if (!fs.classSectionId && fs.classId) {
        const matchedCS = school.classSections.find(
          (cs) => cs.className.toLowerCase() === fs.classId?.toLowerCase()
        );
        if (matchedCS) {
          await prisma.feeStructure.update({
            where: { id: fs.id },
            data: { classSectionId: matchedCS.id },
          });
          migratedFeeStructures++;
        }
      }
    }

    // 3. Backfill StudentFeeSummary
    const feeLedgers = await prisma.studentFeeLedger.findMany({ where: { schoolId: school.id } });
    const studentYearPairs = new Set<string>();
    for (const entry of feeLedgers) {
      studentYearPairs.add(`${entry.studentId}:::${entry.academicYearId}`);
    }

    for (const pair of studentYearPairs) {
      const [sId, ayId] = pair.split(":::");
      await feeAutomationService.recalculateStudentFeeSummary(school.id, sId, ayId);
    }

    // 4. Backfill StudentAcademicSummary
    const examResults = await prisma.examResult.findMany({
      where: { schoolId: school.id },
      include: { exam: true },
    });
    const examResultPairs = new Set<string>();
    for (const res of examResults) {
      if (res.exam) {
        examResultPairs.add(`${res.studentId}:::${res.exam.academicYearId}:::${res.examId}:::${res.exam.term || "Annual"}`);
      }
    }

    for (const pair of examResultPairs) {
      const [sId, ayId, eId, t] = pair.split(":::");
      await examinationService.recalculateStudentAcademicSummary(school.id, sId, ayId, eId, t);
    }
  }

  console.log("=== Migration Summary ===");
  console.log(`- Total Students Processed: ${migratedStudents}`);
  console.log(`- Unmatched Students (Need Manual Admin Review): ${unmatchedStudents}`);
  console.log(`- Fee Structures Migrated: ${migratedFeeStructures}`);
  console.log("=== Migration Completed Successfully ===");
}

main()
  .catch((e) => {
    console.error("Migration Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
