-- The trial was never enforced: pricing is a commission on paid fees, so nothing reads these
ALTER TABLE "Organization" DROP COLUMN "trial_ends_at";

ALTER TABLE "PlatformSettings" DROP COLUMN "default_trial_days";
