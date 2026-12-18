-- AlterTable
ALTER TABLE "Exercise" ADD COLUMN     "mediaUrl" TEXT;

-- CreateTable
CREATE TABLE "UserFavoriteTemplate" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserFavoriteTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserFavoriteTemplate_userId_idx" ON "UserFavoriteTemplate"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserFavoriteTemplate_userId_templateId_key" ON "UserFavoriteTemplate"("userId", "templateId");

-- AddForeignKey
ALTER TABLE "UserFavoriteTemplate" ADD CONSTRAINT "UserFavoriteTemplate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFavoriteTemplate" ADD CONSTRAINT "UserFavoriteTemplate_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "WorkoutTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
