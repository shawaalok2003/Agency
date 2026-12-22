-- ScopeSync P1 & P2 — Additive, Zero-Data-Loss Migration + Performance Indexes

CREATE TABLE IF NOT EXISTS "Proposal" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "leadId" TEXT,
  "title" TEXT NOT NULL,
  "clientName" TEXT NOT NULL,
  "clientEmail" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "deliverablesJson" TEXT NOT NULL DEFAULT '[]',
  "exclusionsJson" TEXT NOT NULL DEFAULT '[]',
  "totalAmount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  "depositPercent" INTEGER NOT NULL DEFAULT 50,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "accessToken" TEXT NOT NULL UNIQUE,
  "approverName" TEXT,
  "approverEmail" TEXT,
  "signatureText" TEXT,
  "signedAt" TIMESTAMP(3),
  "projectId" TEXT,
  "scopeId" TEXT,
  "invoiceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Proposal_companyName_createdAt_idx" ON "Proposal" ("companyName", "createdAt");

CREATE TABLE IF NOT EXISTS "TimeEntry" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE,
  "taskId" TEXT,
  "userId" TEXT NOT NULL,
  "userName" TEXT NOT NULL,
  "description" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "endedAt" TIMESTAMP(3),
  "durationSeconds" INTEGER NOT NULL DEFAULT 0,
  "hourlyRate" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  "billable" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "TimeEntry_projectId_createdAt_idx" ON "TimeEntry" ("projectId", "createdAt");
CREATE INDEX IF NOT EXISTS "TimeEntry_userId_endedAt_idx" ON "TimeEntry" ("userId", "endedAt");

CREATE TABLE IF NOT EXISTS "WebhookEndpoint" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "label" TEXT NOT NULL DEFAULT 'Webhook',
  "url" TEXT NOT NULL,
  "events" TEXT NOT NULL DEFAULT 'ALL',
  "secret" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "lastStatus" INTEGER,
  "lastTriggeredAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "WebhookEndpoint_companyName_idx" ON "WebhookEndpoint" ("companyName");

-- Performance Indexes from MIGRATION_PLAN.md
CREATE INDEX IF NOT EXISTS idx_project_user_id ON "Project" ("userId");
CREATE INDEX IF NOT EXISTS idx_task_project_status ON "Task" ("projectId", "status");
CREATE INDEX IF NOT EXISTS idx_subtask_task ON "Subtask" ("taskId");
CREATE INDEX IF NOT EXISTS idx_lead_owner_status ON "Lead" ("ownerId", "status");
CREATE INDEX IF NOT EXISTS idx_contact_user ON "Contact" ("userId");
CREATE INDEX IF NOT EXISTS idx_daily_report_user_created ON "DailyReport" ("userId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_team_message_company_channel ON "TeamMessage" ("companyName", "channel", "createdAt" ASC);
CREATE INDEX IF NOT EXISTS idx_team_member_company ON "TeamMember" ("companyName");
