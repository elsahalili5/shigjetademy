-- Credit is kept per course: the course a student moved to is the only one its credit pays. The table is new and empty, so the column can be required.
DROP INDEX "StudentCreditEntry_refund_id_key";
DROP INDEX "StudentCreditEntry_student_id_currency_idx";

ALTER TABLE "StudentCreditEntry" ADD COLUMN "course_id" UUID NOT NULL;

CREATE INDEX "StudentCreditEntry_student_id_course_id_currency_idx" ON "StudentCreditEntry"("student_id", "course_id", "currency");
CREATE INDEX "StudentCreditEntry_refund_id_idx" ON "StudentCreditEntry"("refund_id");

ALTER TABLE "StudentCreditEntry" ADD CONSTRAINT "StudentCreditEntry_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
