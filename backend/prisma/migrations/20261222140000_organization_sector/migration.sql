-- Public or private: a public organization is never restricted over unpaid invoices
CREATE TYPE "OrganizationSector" AS ENUM ('PUBLIC', 'PRIVATE');

ALTER TABLE "Organization" ADD COLUMN "sector" "OrganizationSector" NOT NULL DEFAULT 'PRIVATE';
