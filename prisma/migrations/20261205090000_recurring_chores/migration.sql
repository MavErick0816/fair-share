ALTER TABLE "Chore"
ADD COLUMN "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN "frequency" TEXT NOT NULL DEFAULT 'weekly';

ALTER TABLE "ChoreAssignment"
ADD COLUMN "periodKey" TEXT;

UPDATE "ChoreAssignment" AS assignment
SET "periodKey" = CASE
    WHEN chore."frequency" = 'daily' THEN 'daily-' || to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD')
    ELSE 'weekly-' || to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'IYYY-"W"IW')
END
FROM "Chore" AS chore
WHERE assignment."choreId" = chore."id";

UPDATE "ChoreAssignment"
SET "periodKey" = 'legacy'
WHERE "periodKey" IS NULL;

ALTER TABLE "ChoreAssignment"
ALTER COLUMN "periodKey" SET NOT NULL,
ALTER COLUMN "periodKey" SET DEFAULT 'legacy';

CREATE UNIQUE INDEX "ChoreAssignment_choreId_periodKey_key"
ON "ChoreAssignment"("choreId", "periodKey");
