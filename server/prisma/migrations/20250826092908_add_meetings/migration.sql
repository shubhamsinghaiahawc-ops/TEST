-- CreateEnum
CREATE TYPE "public"."MeetingType" AS ENUM ('LECTURE', 'STANDARD');

-- CreateTable
CREATE TABLE "public"."Meeting" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "public"."MeetingType" NOT NULL DEFAULT 'LECTURE',
    "class" TEXT,
    "subject" TEXT,
    "board" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "creatorId" TEXT NOT NULL,

    CONSTRAINT "Meeting_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."Meeting" ADD CONSTRAINT "Meeting_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
