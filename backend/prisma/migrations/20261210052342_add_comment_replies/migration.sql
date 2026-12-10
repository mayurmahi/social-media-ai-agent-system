-- CreateTable
CREATE TABLE "CommentReply" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "externalAccountId" TEXT NOT NULL,
    "externalPostId" TEXT NOT NULL,
    "externalCommentId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "postTitle" TEXT,
    "authorName" TEXT NOT NULL,
    "authorPicture" TEXT,
    "commentText" TEXT NOT NULL,
    "commentUrl" TEXT,
    "draftReply" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending_approval',
    "externalReplyId" TEXT,
    "error" TEXT,
    "repliedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CommentReply_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CommentReply_externalCommentId_key" ON "CommentReply"("externalCommentId");

-- CreateIndex
CREATE INDEX "CommentReply_companyId_status_idx" ON "CommentReply"("companyId", "status");
