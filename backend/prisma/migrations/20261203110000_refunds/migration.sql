-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');

-- AlterTable
ALTER TABLE "LedgerEntry" ADD COLUMN     "refund_id" UUID;

-- CreateTable
CREATE TABLE "Refund" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "RefundStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "provider_refund_id" TEXT,
    "failure_reason" TEXT,
    "requested_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Refund_organization_id_status_idx" ON "Refund"("organization_id", "status");

-- CreateIndex
CREATE INDEX "Refund_invoice_id_idx" ON "Refund"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "Refund_payment_id_provider_refund_id_key" ON "Refund"("payment_id", "provider_refund_id");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerEntry_refund_id_key" ON "LedgerEntry"("refund_id");

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_refund_id_fkey" FOREIGN KEY ("refund_id") REFERENCES "Refund"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "Refund"
  ADD CONSTRAINT "Refund_amount_check" CHECK ("amount_minor" > 0);

-- A refund's ledger entry says which refund it is for, and a payment's own entry never does
ALTER TABLE "LedgerEntry"
  ADD CONSTRAINT "LedgerEntry_refund_check" CHECK (("kind" = 'REFUND') = ("refund_id" IS NOT NULL));
