-- CreateEnum
CREATE TYPE "TestFormat" AS ENUM ('PAPER', 'ONLINE');

-- CreateEnum
CREATE TYPE "TestQuestionKind" AS ENUM ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'WRITTEN');

-- AlterTable
ALTER TABLE "Test" ADD COLUMN     "closes_at" TIMESTAMP(3),
ADD COLUMN     "format" "TestFormat" NOT NULL DEFAULT 'PAPER',
ADD COLUMN     "released_at" TIMESTAMP(3),
ADD COLUMN     "time_limit_minutes" INTEGER;

-- CreateTable
CREATE TABLE "TestQuestion" (
    "id" UUID NOT NULL,
    "test_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "kind" "TestQuestionKind" NOT NULL,
    "prompt" TEXT NOT NULL,
    "points" INTEGER NOT NULL,

    CONSTRAINT "TestQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestQuestionOption" (
    "id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TestQuestionOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestAttempt" (
    "id" UUID NOT NULL,
    "test_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TestAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestAnswer" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "selected_option_ids" UUID[],
    "text" TEXT,
    "awarded_points" INTEGER,
    "feedback" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TestAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TestQuestion_test_id_position_idx" ON "TestQuestion"("test_id", "position");

-- CreateIndex
CREATE INDEX "TestQuestionOption_question_id_position_idx" ON "TestQuestionOption"("question_id", "position");

-- CreateIndex
CREATE INDEX "TestAttempt_student_id_idx" ON "TestAttempt"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "TestAttempt_test_id_student_id_key" ON "TestAttempt"("test_id", "student_id");

-- CreateIndex
CREATE INDEX "TestAnswer_question_id_idx" ON "TestAnswer"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "TestAnswer_attempt_id_question_id_key" ON "TestAnswer"("attempt_id", "question_id");

-- AddForeignKey
ALTER TABLE "TestQuestion" ADD CONSTRAINT "TestQuestion_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestQuestionOption" ADD CONSTRAINT "TestQuestionOption_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "TestQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestAttempt" ADD CONSTRAINT "TestAttempt_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestAttempt" ADD CONSTRAINT "TestAttempt_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestAnswer" ADD CONSTRAINT "TestAnswer_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "TestAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestAnswer" ADD CONSTRAINT "TestAnswer_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "TestQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

