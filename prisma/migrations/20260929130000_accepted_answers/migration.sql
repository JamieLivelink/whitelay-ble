-- Per-day alternative answers that also count as correct (e.g. "rockman" for "mega man").

-- AlterTable
ALTER TABLE "DailySprite" ADD COLUMN "acceptedAnswers" TEXT[] DEFAULT ARRAY[]::TEXT[];
