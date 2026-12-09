-- Three clues per day (character, platform, game) replace the single daily sprite.
-- Existing data is preserved: each DailySprite becomes that day's character clue, and each
-- existing GameAttempt becomes a character attempt.

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('character', 'platform', 'game');

-- CreateTable
CREATE TABLE "DailyClue" (
    "day" INTEGER NOT NULL,
    "category" "Category" NOT NULL,
    "correctAnswer" TEXT NOT NULL,
    "acceptedAnswers" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "falseName" TEXT NOT NULL,
    "facts" TEXT[],

    CONSTRAINT "DailyClue_pkey" PRIMARY KEY ("day","category")
);

-- Carry existing sprites across as character clues
INSERT INTO "DailyClue" ("day", "category", "correctAnswer", "acceptedAnswers", "falseName", "facts")
SELECT "day", 'character', "correctAnswer", "acceptedAnswers", "falseName", "facts" FROM "DailySprite";

-- Existing attempts are all character attempts
ALTER TABLE "GameAttempt" ADD COLUMN "category" "Category" NOT NULL DEFAULT 'character';
ALTER TABLE "GameAttempt" ALTER COLUMN "category" DROP DEFAULT;

-- Re-point attempts from DailySprite to DailyClue
ALTER TABLE "GameAttempt" DROP CONSTRAINT "GameAttempt_day_fkey";
DROP INDEX "GameAttempt_userId_day_key";
DROP TABLE "DailySprite";

-- CreateIndex
CREATE UNIQUE INDEX "GameAttempt_userId_day_category_key" ON "GameAttempt"("userId", "day", "category");

-- AddForeignKey
ALTER TABLE "GameAttempt" ADD CONSTRAINT "GameAttempt_day_category_fkey" FOREIGN KEY ("day", "category") REFERENCES "DailyClue"("day", "category") ON DELETE RESTRICT ON UPDATE CASCADE;
