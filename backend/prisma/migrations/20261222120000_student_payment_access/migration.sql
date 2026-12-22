-- Payment and access events in the activity log
ALTER TYPE "ActivityAction" ADD VALUE 'INVOICE_PAID';
ALTER TYPE "ActivityAction" ADD VALUE 'PAYMENT_FAILED';
ALTER TYPE "ActivityAction" ADD VALUE 'INVOICE_VOIDED';
ALTER TYPE "ActivityAction" ADD VALUE 'PAYMENT_REFUNDED';
ALTER TYPE "ActivityAction" ADD VALUE 'STUDENT_ACCESS_SUSPENDED';
ALTER TYPE "ActivityAction" ADD VALUE 'STUDENT_ACCESS_RESTORED';

-- When a student's access was suspended for an overdue invoice; null while they have access
ALTER TABLE "Student" ADD COLUMN "access_suspended_at" TIMESTAMP(3);
