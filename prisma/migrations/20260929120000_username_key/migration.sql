-- Case-insensitive usernames: add a lowercased key, backfilled from existing usernames.
-- Fails on the unique index if two existing users differ only by case; rename one first if so.

-- AlterTable
ALTER TABLE "User" ADD COLUMN "usernameKey" TEXT;
UPDATE "User" SET "usernameKey" = LOWER("username");
ALTER TABLE "User" ALTER COLUMN "usernameKey" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_usernameKey_key" ON "User"("usernameKey");
