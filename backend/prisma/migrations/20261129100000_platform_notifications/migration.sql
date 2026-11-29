-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'ORGANIZATION_REGISTERED';
ALTER TYPE "NotificationType" ADD VALUE 'ORGANIZATION_STATUS_CHANGED';
ALTER TYPE "NotificationType" ADD VALUE 'ORGANIZATION_TRIAL_ENDING';

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN "user_id" UUID,
ALTER COLUMN "organization_id" DROP NOT NULL,
ALTER COLUMN "membership_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Notification_user_id_created_at_idx" ON "Notification"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A notification is either a school one (membership and organization) or a platform one (user), never both and never neither
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_scope_check" CHECK (
  ("membership_id" IS NOT NULL AND "organization_id" IS NOT NULL AND "user_id" IS NULL)
  OR ("user_id" IS NOT NULL AND "membership_id" IS NULL AND "organization_id" IS NULL)
);

-- The platform types only live on platform rows and every other type on school rows. Compared as text because a value added in this
-- transaction cannot be used as an enum literal yet.
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_type_scope_check" CHECK (
  ("type"::text IN ('ORGANIZATION_REGISTERED', 'ORGANIZATION_STATUS_CHANGED', 'ORGANIZATION_TRIAL_ENDING')) = ("user_id" IS NOT NULL)
);

-- A platform admin is notified once per source and type
CREATE UNIQUE INDEX "Notification_user_id_type_source_id_key" ON "Notification"("user_id", "type", "source_id") WHERE "user_id" IS NOT NULL;
