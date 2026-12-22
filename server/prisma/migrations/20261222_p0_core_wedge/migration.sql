-- ScopeSync P0 Core Wedge — Additive, Backward-Compatible Migration
-- Safe to run on existing databases (zero drops, zero data loss).

CREATE TABLE IF NOT EXISTS "WorkspaceSetting" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "companyName" TEXT NOT NULL UNIQUE,
  "displayName" TEXT,
  "logoUrl" TEXT,
  "brandColor" TEXT NOT NULL DEFAULT '#2563EB',
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "taxLabel" TEXT NOT NULL DEFAULT 'Tax',
  "taxRate" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  "invoicePrefix" TEXT NOT NULL DEFAULT 'INV',
  "nextInvoiceSeq" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "Project"
  ADD COLUMN IF NOT EXISTS "clientTokenExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "clientTokenRevokedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "clientRequireOtp" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Deliverable"
  ADD COLUMN IF NOT EXISTS "mimeType" TEXT,
  ADD COLUMN IF NOT EXISTS "fileSize" INTEGER,
  ADD COLUMN IF NOT EXISTS "storageKey" TEXT;

ALTER TABLE "Invoice"
  ADD COLUMN IF NOT EXISTS "invoiceNumber" TEXT,
  ADD COLUMN IF NOT EXISTS "currency" TEXT,
  ADD COLUMN IF NOT EXISTS "taxLabel" TEXT,
  ADD COLUMN IF NOT EXISTS "taxRate" DECIMAL(5,2);

CREATE TABLE IF NOT EXISTS "ScopeItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "scopeId" TEXT NOT NULL REFERENCES "Scope"("id") ON DELETE CASCADE,
  "kind" TEXT NOT NULL DEFAULT 'DELIVERABLE',
  "title" TEXT NOT NULL,
  "description" TEXT,
  "milestone" TEXT,
  "dueDate" TIMESTAMP(3),
  "cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ScopeItem_scopeId_sortOrder_idx" ON "ScopeItem" ("scopeId", "sortOrder");

CREATE TABLE IF NOT EXISTS "ScopeApproval" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "scopeId" TEXT NOT NULL REFERENCES "Scope"("id") ON DELETE CASCADE,
  "version" INTEGER NOT NULL,
  "approverName" TEXT NOT NULL,
  "approverEmail" TEXT,
  "signatureText" TEXT NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ScopeApproval_scopeId_approvedAt_idx" ON "ScopeApproval" ("scopeId", "approvedAt");

CREATE TABLE IF NOT EXISTS "ScopeChangeRequest" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE,
  "baseScopeId" TEXT REFERENCES "Scope"("id") ON DELETE SET NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "costImpact" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  "scheduleImpactDays" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "requestedBy" TEXT NOT NULL,
  "approverName" TEXT,
  "approverEmail" TEXT,
  "signatureText" TEXT,
  "decidedAt" TIMESTAMP(3),
  "invoiceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ScopeChangeRequest_projectId_createdAt_idx" ON "ScopeChangeRequest" ("projectId", "createdAt");

CREATE INDEX IF NOT EXISTS "Scope_projectId_version_idx" ON "Scope" ("projectId", "version");
CREATE INDEX IF NOT EXISTS "Deliverable_projectId_version_idx" ON "Deliverable" ("projectId", "version");
CREATE INDEX IF NOT EXISTS "ApprovalAuditLog_deliverableId_createdAt_idx" ON "ApprovalAuditLog" ("deliverableId", "createdAt");
CREATE INDEX IF NOT EXISTS "Invoice_projectId_status_idx" ON "Invoice" ("projectId", "status");
CREATE INDEX IF NOT EXISTS "Payment_invoiceId_transactionId_idx" ON "Payment" ("invoiceId", "transactionId");
