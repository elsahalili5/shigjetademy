-- CreateEnum
CREATE TYPE "BillingModel" AS ENUM ('COMMISSION', 'SUBSCRIPTION', 'COMMISSION_AND_SUBSCRIPTION');

-- CreateEnum
CREATE TYPE "CoursePaymentType" AS ENUM ('FREE', 'ONE_TIME', 'MONTHLY', 'YEARLY', 'CUSTOM');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('OPEN', 'PAID', 'VOID');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');

-- CreateEnum
CREATE TYPE "LedgerEntryKind" AS ENUM ('PAYMENT', 'REFUND');

-- AlterEnum
ALTER TYPE "Permission" ADD VALUE 'MANAGE_PAYMENTS';

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'INVOICE_ISSUED';

-- CreateTable
CREATE TABLE "OrganizationBilling" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "billing_model" "BillingModel" NOT NULL DEFAULT 'COMMISSION',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationBilling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoursePaymentPlan" (
    "id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "payment_type" "CoursePaymentType" NOT NULL,
    "amount_minor" INTEGER,
    "currency" CHAR(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoursePaymentPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoursePaymentInstallment" (
    "id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "due_after_days" INTEGER NOT NULL,

    CONSTRAINT "CoursePaymentInstallment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "group_id" UUID NOT NULL,
    "enrolment_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "period_key" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "due_date" DATE NOT NULL,
    "period_start" DATE,
    "period_end" DATE,
    "installment_position" INTEGER,
    "terms" JSONB NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'OPEN',
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMP(3),
    "voided_at" TIMESTAMP(3),

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "payer_user_id" UUID,
    "guardian_id" UUID,
    "provider" TEXT NOT NULL,
    "provider_checkout_id" TEXT,
    "checkout_url" TEXT,
    "provider_payment_id" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amount_minor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "failure_reason" TEXT,
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerEntry" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "kind" "LedgerEntryKind" NOT NULL,
    "gross_minor" INTEGER NOT NULL,
    "fee_minor" INTEGER NOT NULL,
    "net_minor" INTEGER NOT NULL,
    "fee_rate_bps" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentWebhookEvent" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "outcome" TEXT,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),

    CONSTRAINT "PaymentWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationBilling_organization_id_key" ON "OrganizationBilling"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "CoursePaymentPlan_course_id_version_key" ON "CoursePaymentPlan"("course_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "CoursePaymentInstallment_plan_id_position_key" ON "CoursePaymentInstallment"("plan_id", "position");

-- CreateIndex
CREATE INDEX "Invoice_organization_id_status_due_date_idx" ON "Invoice"("organization_id", "status", "due_date");

-- CreateIndex
CREATE INDEX "Invoice_student_id_status_idx" ON "Invoice"("student_id", "status");

-- CreateIndex
CREATE INDEX "Invoice_enrolment_id_idx" ON "Invoice"("enrolment_id");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_student_id_course_id_period_key_key" ON "Invoice"("student_id", "course_id", "period_key");

-- CreateIndex
CREATE INDEX "Payment_organization_id_status_idx" ON "Payment"("organization_id", "status");

-- CreateIndex
CREATE INDEX "Payment_invoice_id_idx" ON "Payment"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_provider_provider_checkout_id_key" ON "Payment"("provider", "provider_checkout_id");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_provider_provider_payment_id_key" ON "Payment"("provider", "provider_payment_id");

-- CreateIndex
CREATE INDEX "LedgerEntry_organization_id_created_at_idx" ON "LedgerEntry"("organization_id", "created_at");

-- CreateIndex
CREATE INDEX "LedgerEntry_payment_id_idx" ON "LedgerEntry"("payment_id");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentWebhookEvent_provider_event_id_key" ON "PaymentWebhookEvent"("provider", "event_id");

-- AddForeignKey
ALTER TABLE "OrganizationBilling" ADD CONSTRAINT "OrganizationBilling_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoursePaymentPlan" ADD CONSTRAINT "CoursePaymentPlan_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoursePaymentInstallment" ADD CONSTRAINT "CoursePaymentInstallment_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "CoursePaymentPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "Group"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_enrolment_id_fkey" FOREIGN KEY ("enrolment_id") REFERENCES "GroupEnrolment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "CoursePaymentPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_payer_user_id_fkey" FOREIGN KEY ("payer_user_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_guardian_id_fkey" FOREIGN KEY ("guardian_id") REFERENCES "Guardian"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Rules Prisma cannot express. Money is whole minor units and never negative on a plan or an invoice.
ALTER TABLE "CoursePaymentPlan"
  ADD CONSTRAINT "CoursePaymentPlan_terms_check" CHECK (
    ("payment_type" = 'FREE' AND "amount_minor" IS NULL AND "currency" IS NULL)
    OR ("payment_type" IN ('ONE_TIME', 'MONTHLY', 'YEARLY') AND "amount_minor" > 0 AND "currency" IS NOT NULL)
    OR ("payment_type" = 'CUSTOM' AND "amount_minor" IS NULL AND "currency" IS NOT NULL)
  ),
  ADD CONSTRAINT "CoursePaymentPlan_version_check" CHECK ("version" >= 1);

ALTER TABLE "CoursePaymentInstallment"
  ADD CONSTRAINT "CoursePaymentInstallment_check" CHECK ("position" >= 1 AND "amount_minor" > 0 AND "due_after_days" >= 0);

ALTER TABLE "Invoice"
  ADD CONSTRAINT "Invoice_amount_check" CHECK ("amount_minor" > 0),
  ADD CONSTRAINT "Invoice_voided_check" CHECK (("status" = 'VOID') = ("voided_at" IS NOT NULL)),
  ADD CONSTRAINT "Invoice_paid_check" CHECK (("status" = 'PAID') = ("paid_at" IS NOT NULL));

ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_amount_check" CHECK ("amount_minor" > 0),
  ADD CONSTRAINT "Payment_paid_check" CHECK (("status" = 'SUCCEEDED') = ("paid_at" IS NOT NULL));

-- An invoice is paid by at most one successful payment, so a repeated or racing confirmation cannot count twice
CREATE UNIQUE INDEX "Payment_one_success_per_invoice" ON "Payment" ("invoice_id") WHERE "status" = 'SUCCEEDED';

ALTER TABLE "LedgerEntry"
  ADD CONSTRAINT "LedgerEntry_split_check" CHECK ("gross_minor" = "fee_minor" + "net_minor"),
  ADD CONSTRAINT "LedgerEntry_rate_check" CHECK ("fee_rate_bps" BETWEEN 0 AND 10000),
  ADD CONSTRAINT "LedgerEntry_sign_check" CHECK (
    ("kind" = 'PAYMENT' AND "gross_minor" > 0 AND "fee_minor" >= 0 AND "net_minor" >= 0)
    OR ("kind" = 'REFUND' AND "gross_minor" < 0 AND "fee_minor" <= 0 AND "net_minor" <= 0)
  );

-- A payment earns its commission once
CREATE UNIQUE INDEX "LedgerEntry_one_payment_entry" ON "LedgerEntry" ("payment_id") WHERE "kind" = 'PAYMENT';
