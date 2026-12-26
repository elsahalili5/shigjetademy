-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'ABSENCE';

-- AlterTable
ALTER TABLE "OrganizationSettings" ADD COLUMN     "absence_alerts_enabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "AttendanceRecord" ADD COLUMN     "absence_alerted_at" TIMESTAMP(3);

-- Absences marked before alerts existed are old news: nobody is told about them now
UPDATE "AttendanceRecord" SET "absence_alerted_at" = CURRENT_TIMESTAMP WHERE "status" = 'ABSENT';

-- The alert job reads only absences nobody has been told about yet
CREATE INDEX "AttendanceRecord_unalerted_absence_idx" ON "AttendanceRecord"("updated_at") WHERE "status" = 'ABSENT' AND "absence_alerted_at" IS NULL;
