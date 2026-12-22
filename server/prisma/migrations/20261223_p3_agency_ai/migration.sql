-- ScopeSync P3 Additive Migration (Agency Management & AI Foundations)
-- Strictly additive & idempotent: safe to run on existing databases.

ALTER TABLE "WorkspaceSetting"
  ADD COLUMN IF NOT EXISTS "gstin" TEXT,
  ADD COLUMN IF NOT EXISTS "upiId" TEXT,
  ADD COLUMN IF NOT EXISTS "upiPayeeName" TEXT;

ALTER TABLE "Project"
  ADD COLUMN IF NOT EXISTS "githubRepo" TEXT,
  ADD COLUMN IF NOT EXISTS "startDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "targetEndDate" TIMESTAMP(3);

ALTER TABLE "Invoice"
  ADD COLUMN IF NOT EXISTS "taxMode" TEXT NOT NULL DEFAULT 'NONE',
  ADD COLUMN IF NOT EXISTS "clientGstin" TEXT,
  ADD COLUMN IF NOT EXISTS "hsnSacCode" TEXT;

ALTER TABLE "Lead"
  ADD COLUMN IF NOT EXISTS "followUpAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Lead_followUpAt_idx" ON "Lead"("followUpAt");

ALTER TABLE "Task"
  ADD COLUMN IF NOT EXISTS "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
  ADD COLUMN IF NOT EXISTS "startDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "dependsOnTaskId" TEXT,
  ADD COLUMN IF NOT EXISTS "recurrence" TEXT NOT NULL DEFAULT 'NONE';

CREATE TABLE IF NOT EXISTS "LeadActivity" (
  "id" TEXT PRIMARY KEY,
  "leadId" TEXT NOT NULL REFERENCES "Lead"("id") ON DELETE CASCADE,
  "companyName" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'NOTE',
  "message" TEXT NOT NULL,
  "actorName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "LeadActivity_leadId_createdAt_idx" ON "LeadActivity"("leadId", "createdAt");

CREATE TABLE IF NOT EXISTS "ProjectTemplate" (
  "id" TEXT PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "defaultTasksJson" TEXT NOT NULL DEFAULT '[]',
  "defaultScopeItemsJson" TEXT NOT NULL DEFAULT '[]',
  "defaultPrice" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ProjectTemplate_companyName_idx" ON "ProjectTemplate"("companyName");

CREATE TABLE IF NOT EXISTS "TaskComment" (
  "id" TEXT PRIMARY KEY,
  "taskId" TEXT NOT NULL REFERENCES "Task"("id") ON DELETE CASCADE,
  "companyName" TEXT NOT NULL,
  "authorName" TEXT NOT NULL,
  "authorEmail" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "TaskComment_taskId_createdAt_idx" ON "TaskComment"("taskId", "createdAt");

CREATE TABLE IF NOT EXISTS "LeaveRequest" (
  "id" TEXT PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userName" TEXT NOT NULL,
  "userEmail" TEXT NOT NULL,
  "startDate" TIMESTAMP(3) NOT NULL,
  "endDate" TIMESTAMP(3) NOT NULL,
  "reason" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "LeaveRequest_companyName_status_idx" ON "LeaveRequest"("companyName", "status");
CREATE INDEX IF NOT EXISTS "LeaveRequest_userId_startDate_idx" ON "LeaveRequest"("userId", "startDate");

CREATE TABLE IF NOT EXISTS "RecurringInvoice" (
  "id" TEXT PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "interval" TEXT NOT NULL DEFAULT 'MONTHLY',
  "nextRunAt" TIMESTAMP(3) NOT NULL,
  "lastRunAt" TIMESTAMP(3),
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RecurringInvoice_companyName_active_nextRunAt_idx" ON "RecurringInvoice"("companyName", "active", "nextRunAt");
