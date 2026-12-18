import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const students = await prisma.student.findMany({
    where: { enrollmentToken: null },
  });
  console.log(`Found ${students.length} students without enrollmentToken.`);
  for (const s of students) {
    const token = `ENR-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    await prisma.student.update({
      where: { id: s.id },
      data: { enrollmentToken: token },
    });
  }
  console.log("Tokens backfilled successfully.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
