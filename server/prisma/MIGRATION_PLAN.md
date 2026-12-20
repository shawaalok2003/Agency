# ScopeSync — Backward-Compatible Database Migration & Rollback Plan

> **Important:** Do **not** run destructive migrations directly on the production database. Test every step on an isolated staging database / Neon branch first, with a verified backup.

## 1. Current State (No breaking changes applied yet)

All Wave 1 security and tenant-isolation fixes work **without requiring a schema migration** against the existing PostgreSQL schema:
- `OtpVerification` is reused with prefixed keys (`verify:<email>`, `reset:<email>`) and HMAC-SHA256 hashed codes.
- `User.loginPassword` and `TeamMember.loginPassword` are no longer written or returned by the API (still nullable columns in DB).
- Client portal link revocation rotates `Project.clientAccessParam` via `POST /projects/:id/client-token/rotate`.
- Partial invoice payments aggregate `Payment` rows where `status = 'COMPLETED'`.

---

## 2. Recommended Additive Migration: Performance Indexes

Run `CONCURRENTLY` (outside a transaction) on production Postgres to eliminate lock contention:

```sql
-- Forward (additive, zero downtime)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_project_user_id ON "Project" ("userId");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_scope_project_version ON "Scope" ("projectId", "version" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_deliverable_project_version ON "Deliverable" ("projectId", "version" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_approval_deliverable ON "ApprovalAuditLog" ("deliverableId", "createdAt" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoice_project_status ON "Invoice" ("projectId", "status");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payment_invoice_tx ON "Payment" ("invoiceId", "transactionId");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_task_project_status ON "Task" ("projectId", "status");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subtask_task ON "Subtask" ("taskId");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_lead_owner_status ON "Lead" ("ownerId", "status");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_contact_user ON "Contact" ("userId");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_daily_report_user_created ON "DailyReport" ("userId", "createdAt" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_team_message_company_channel ON "TeamMessage" ("companyName", "channel", "createdAt" ASC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_team_member_company ON "TeamMember" ("companyName");
```

### Rollback
```sql
DROP INDEX IF EXISTS idx_project_user_id;
DROP INDEX IF EXISTS idx_scope_project_version;
DROP INDEX IF EXISTS idx_deliverable_project_version;
DROP INDEX IF EXISTS idx_approval_deliverable;
DROP INDEX IF EXISTS idx_invoice_project_status;
DROP INDEX IF EXISTS idx_payment_invoice_tx;
DROP INDEX IF EXISTS idx_task_project_status;
DROP INDEX IF EXISTS idx_subtask_task;
DROP INDEX IF EXISTS idx_lead_owner_status;
DROP INDEX IF EXISTS idx_contact_user;
DROP INDEX IF EXISTS idx_daily_report_user_created;
DROP INDEX IF EXISTS idx_team_message_company_channel;
DROP INDEX IF EXISTS idx_team_member_company;
```

---

## 3. Recommended Phase 2 Additive Schema: Scope v2 & Change Requests

Add when ready to roll out structured deliverables, exclusions, client scope sign-offs, and change requests:

```sql
CREATE TABLE IF NOT EXISTS "ScopeChangeRequest" (
  "id" TEXT PRIMARY KEY,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE,
  "baseScopeId" TEXT REFERENCES "Scope"("id") ON DELETE SET NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "costImpact" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "scheduleImpactDays" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | APPROVED | REJECTED
  "requestedBy" TEXT NOT NULL,
  "decidedBy" TEXT,
  "decidedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_change_request_project ON "ScopeChangeRequest" ("projectId", "createdAt" DESC);

ALTER TABLE "Project"
  ADD COLUMN IF NOT EXISTS "clientTokenExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "clientTokenRevokedAt" TIMESTAMP(3);

ALTER TABLE "Invoice"
  ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS "invoiceNumber" TEXT,
  ADD COLUMN IF NOT EXISTS "taxRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "discountAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;
```

### Rollback
```sql
DROP TABLE IF EXISTS "ScopeChangeRequest";
ALTER TABLE "Project"
  DROP COLUMN IF EXISTS "clientTokenExpiresAt",
  DROP COLUMN IF EXISTS "clientTokenRevokedAt";
ALTER TABLE "Invoice"
  DROP COLUMN IF EXISTS "currency",
  DROP COLUMN IF EXISTS "invoiceNumber",
  DROP COLUMN IF EXISTS "taxRate",
  DROP COLUMN IF EXISTS "discountAmount";
```

---

## 4. Cleanup of Legacy Plaintext Passwords (Run Only After Verification)

After confirming zero application code reads or writes `loginPassword` and taking a backup:

```sql
UPDATE "User" SET "loginPassword" = NULL WHERE "loginPassword" IS NOT NULL;
UPDATE "TeamMember" SET "loginPassword" = NULL WHERE "loginPassword" IS NOT NULL;
-- Optional later release once deployed code no longer references the columns:
-- ALTER TABLE "User" DROP COLUMN IF EXISTS "loginPassword";
-- ALTER TABLE "TeamMember" DROP COLUMN IF EXISTS "loginPassword";
```
