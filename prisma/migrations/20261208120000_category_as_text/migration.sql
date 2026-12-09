-- Clue categories become plain text, so each contest can define its own clue types in contest.config.ts.
-- Existing rows keep their values ('character', 'platform', 'game').

ALTER TABLE "GameAttempt" DROP CONSTRAINT "GameAttempt_day_category_fkey";

ALTER TABLE "DailyClue" ALTER COLUMN "category" TYPE TEXT USING "category"::TEXT;
ALTER TABLE "GameAttempt" ALTER COLUMN "category" TYPE TEXT USING "category"::TEXT;

DROP TYPE "Category";

ALTER TABLE "GameAttempt" ADD CONSTRAINT "GameAttempt_day_category_fkey" FOREIGN KEY ("day", "category") REFERENCES "DailyClue"("day", "category") ON DELETE RESTRICT ON UPDATE CASCADE;
