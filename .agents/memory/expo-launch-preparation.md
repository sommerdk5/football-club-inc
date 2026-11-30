---
name: Expo Launch managed preparation failures
description: Distinguish managed Launch tooling resolution from application dependency and native compilation failures.
---

When Expo Launch fails resolving its own launching package during Prepare Launch,
before the application's Install dependencies step, inspect whether the package
is actually declared in the project before attempting dependency repairs.

**Why:** A Launch attempt selected an unavailable dated tooling version absent
from the project's manifests and lockfile. The public registry returned 404 for
that exact version, and all application installation, native compilation,
signing and submission steps were skipped. Changing game dependencies would not
address the demonstrated failure.

**How to apply:** Obtain current Launch logs and check the exact package version
against the registry. Do not add managed launching packages, relax package
security, downgrade the SDK, or prescribe Republish as a fix for unavailable
managed tooling. Report the blocked phase and preserve the workflow identifier
in the current user-facing diagnostic, not in this memory. A platform-side
resolution is not proof that later native build stages will pass.
