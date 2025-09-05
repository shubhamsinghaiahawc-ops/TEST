-- CreateTable
CREATE TABLE "public"."_AllowedUsers" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AllowedUsers_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_AllowedUsers_B_index" ON "public"."_AllowedUsers"("B");

-- AddForeignKey
ALTER TABLE "public"."_AllowedUsers" ADD CONSTRAINT "_AllowedUsers_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_AllowedUsers" ADD CONSTRAINT "_AllowedUsers_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
