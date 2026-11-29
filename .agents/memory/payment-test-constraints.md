---
name: Payment test environment and index verification
description: Non-obvious limits discovered when validating the sandbox payment ledger
---

Verify the actual database identity before running payment fixtures. The workspace's runtime environment label may say production while its database is the isolated development database.

**Why:** An environment-label guard disagreed with independently verified development/production database identities.

**How to apply:** Fail closed unless the test target is positively identified as development. Do not change a runtime label to bypass a guard.

Inspect the actual PostgreSQL index predicate after changing a partial unique index; a successful Drizzle push alone may leave an old predicate when its name is unchanged.

**Why:** A stale active-quote predicate continued to include cancelled quotes despite a successful schema push, blocking the next purchase.

**How to apply:** Verify the database predicate as well as the schema source and test cancel-then-buy. A renamed index lets the managed development schema flow replace a changed predicate.
