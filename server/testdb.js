// server/test-read.js
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  console.log("Attempting to read one user from the database...");
  try {
    const user = await prisma.user.findFirst();
    if (user) {
      console.log("✅ Success! Found a user:", user);
    } else {
      console.log(
        "✅ Success! Connection worked, but no users are in the database."
      );
    }
  } catch (error) {
    console.error("❌ Prisma Client failed to read from the database.");
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
