-- CreateEnum
CREATE TYPE "StudentCreditKind" AS ENUM ('MOVED', 'APPLIED', 'RETURNED', 'REFUNDED');

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "credit_minor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "credited_out_minor" INTEGER NOT NULL DEFAULT 0;

-- An invoice's credit and what was turned into credit never pass what it is for
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_credit_check" CHECK ("credit_minor" >= 0 AND "credit_minor" <= "amount_minor" AND "credited_out_minor" >= 0 AND "credited_out_minor" <= "amount_minor");

-- AlterTable
ALTER TABLE "Refund" ADD COLUMN     "from_credit" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "StudentCreditEntry" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "kind" "StudentCreditKind" NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "invoice_id" UUID NOT NULL,
    "refund_id" UUID,
    "actor_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentCreditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StudentCreditEntry_refund_id_key" ON "StudentCreditEntry"("refund_id");

-- CreateIndex
CREATE INDEX "StudentCreditEntry_student_id_currency_idx" ON "StudentCreditEntry"("student_id", "currency");

-- CreateIndex
CREATE INDEX "StudentCreditEntry_organization_id_idx" ON "StudentCreditEntry"("organization_id");

-- AddForeignKey
ALTER TABLE "StudentCreditEntry" ADD CONSTRAINT "StudentCreditEntry_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentCreditEntry" ADD CONSTRAINT "StudentCreditEntry_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentCreditEntry" ADD CONSTRAINT "StudentCreditEntry_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentCreditEntry" ADD CONSTRAINT "StudentCreditEntry_refund_id_fkey" FOREIGN KEY ("refund_id") REFERENCES "Refund"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentCreditEntry" ADD CONSTRAINT "StudentCreditEntry_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
