-- When each payment reminder email went out, so each is sent once
ALTER TABLE "Invoice" ADD COLUMN "reminded_before_at" TIMESTAMP(3),
ADD COLUMN "reminded_after_at" TIMESTAMP(3);
