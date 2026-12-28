-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'CERTIFICATE_ISSUED';

-- AlterEnum
ALTER TYPE "ActivityAction" ADD VALUE 'CERTIFICATE_ISSUED';

-- CreateTable
CREATE TABLE "IssuedCertificate" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "group_id" UUID NOT NULL,
    "certificate_number" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "issued_by_user_id" UUID,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IssuedCertificate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "IssuedCertificate_organization_id_idx" ON "IssuedCertificate"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "IssuedCertificate_student_id_group_id_key" ON "IssuedCertificate"("student_id", "group_id");

-- AddForeignKey
ALTER TABLE "IssuedCertificate" ADD CONSTRAINT "IssuedCertificate_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IssuedCertificate" ADD CONSTRAINT "IssuedCertificate_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IssuedCertificate" ADD CONSTRAINT "IssuedCertificate_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "Group"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IssuedCertificate" ADD CONSTRAINT "IssuedCertificate_issued_by_user_id_fkey" FOREIGN KEY ("issued_by_user_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
