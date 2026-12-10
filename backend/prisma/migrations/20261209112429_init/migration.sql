-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "website" TEXT,
    "industry" TEXT,
    "zernioProfileId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CompanyAsset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "urlOrPath" TEXT NOT NULL,
    "filename" TEXT,
    "mimeType" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CompanyAsset_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BrandProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "tone" JSONB NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'English',
    "colors" JSONB NOT NULL,
    "usp" TEXT,
    "audience" TEXT,
    "products" TEXT,
    "postingFrequency" TEXT NOT NULL DEFAULT '3x / week',
    "preferredTime" TEXT NOT NULL DEFAULT '18:00',
    "format" TEXT NOT NULL DEFAULT '9:16 Reels / Shorts',
    "cta" TEXT,
    "watermark" BOOLEAN NOT NULL DEFAULT true,
    "videoGate" TEXT NOT NULL DEFAULT 'Ask my OK first',
    "replyGate" TEXT NOT NULL DEFAULT 'AI drafts, I approve',
    "voiceover" TEXT NOT NULL DEFAULT 'AI Voice + Captions',
    "guard" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BrandProfile_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SocialAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'zernio',
    "externalProfileId" TEXT,
    "externalAccountId" TEXT NOT NULL,
    "accountName" TEXT,
    "status" TEXT NOT NULL DEFAULT 'connected',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SocialAccount_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Post" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "topic" TEXT,
    "script" JSONB,
    "captions" JSONB,
    "videoPath" TEXT,
    "approvalNote" TEXT,
    "rejectTarget" TEXT,
    "publishedUrls" JSONB,
    "externalPostId" TEXT,
    "dispatchLockId" TEXT,
    "error" TEXT,
    "scheduledFor" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Post_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AgentLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postId" TEXT NOT NULL,
    "agent" TEXT NOT NULL,
    "input" JSONB,
    "output" JSONB,
    "status" TEXT NOT NULL,
    "durationMs" INTEGER,
    "error" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgentLog_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "CompanyAsset_companyId_idx" ON "CompanyAsset"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandProfile_companyId_key" ON "BrandProfile"("companyId");

-- CreateIndex
CREATE INDEX "SocialAccount_companyId_idx" ON "SocialAccount"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialAccount_companyId_platform_externalAccountId_key" ON "SocialAccount"("companyId", "platform", "externalAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Post_dispatchLockId_key" ON "Post"("dispatchLockId");

-- CreateIndex
CREATE INDEX "Post_companyId_status_idx" ON "Post"("companyId", "status");

-- CreateIndex
CREATE INDEX "AgentLog_postId_createdAt_idx" ON "AgentLog"("postId", "createdAt");
