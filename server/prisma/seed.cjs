const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding roles...");
  // The roles to be created
  const roles = [
    { name: "admin" },
    { name: "main_lecturer" },
    { name: "junior_lecturer" },
    { name: "student" },
  ];

  // Using a loop with upsert to avoid errors on re-seeding
  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: { name: role.name },
    });
  }

  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
