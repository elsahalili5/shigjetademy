
-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('ANNOUNCEMENT', 'ASSIGNMENT', 'ASSIGNMENT_MARKED', 'TEST', 'TEST_RESULT', 'INBOX_MESSAGE');

-- AlterTable
ALTER TABLE "Announcement" ADD COLUMN     "notified_at" TIMESTAMP(3);

-- Announcements that exist now were already seen by their readers; only later ones notify
UPDATE "Announcement" SET "notified_at" = CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link" TEXT NOT NULL,
    "source_id" UUID NOT NULL,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Notification_membership_id_created_at_idx" ON "Notification"("membership_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "Notification_created_at_idx" ON "Notification"("created_at");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_membership_id_fkey" FOREIGN KEY ("membership_id") REFERENCES "Membership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A member is notified once per source, except a conversation: a new message after the last one was read starts a new notification
CREATE UNIQUE INDEX "Notification_membership_id_type_source_id_key" ON "Notification"("membership_id", "type", "source_id") WHERE "type" <> 'INBOX_MESSAGE';

CREATE UNIQUE INDEX "Notification_unread_inbox_message_key" ON "Notification"("membership_id", "source_id") WHERE "type" = 'INBOX_MESSAGE' AND "read_at" IS NULL;
