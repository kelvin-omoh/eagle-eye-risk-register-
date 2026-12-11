# eagle-eye-risk-register-

## Firebase access setup

New Firebase registrations are created as general staff with no reviewer, administrator, or fraud-register permissions. Staff roles and permissions must be assigned by an administrator; they cannot be elevated through the registration form or by editing their own profile.

Before deploying the rules to an existing project, audit every `/users/{uid}` document. Earlier rules allowed unrestricted profile updates, so reset all permission flags and verify each role before granting access; do not trust existing privilege values without review.

For a new Firebase project:

1. Deploy the rules with `firebase deploy --only firestore:rules`.
2. Register the first staff account through the app. If `/settings/security` does not exist yet, the app uses the default onboarding code. In Firebase Console, open `/users/{uid}` for that account and set its approved `role`, `canReviewAndPublish`, `canManagePermissions`, and `canAccessFraudRegister` values. For the initial administrator, set `canManagePermissions` and `canReviewAndPublish` to `true`; grant them only to designated heads.
3. Assign `canAccessFraudRegister: true` only to approved Audit, Compliance, Enforcement, or HR staff. Set `canReviewAndPublish: true` only for reviewers. The app delegates reviewer access to existing staff profiles; administrator-only changes to these profile permissions are enforced by the rules.

The security document's `companyCode` is readable before authentication because the registration flow verifies it before creating an account; it is an onboarding check, not a substitute for Firebase Authentication or Firestore authorization. An administrator can create or change the code after the first account is provisioned.

The app no longer seeds Firestore collections from unauthenticated clients. Existing records remain in place; for a new project, import only approved baseline records through a trusted administrator process. Normal staff risk queries are limited to published reports and their own submissions.

Published risk documents remain readable by all staff for the Central Register. Since reporter details and mitigation data are currently stored in those same documents, Firestore rules cannot hide only those fields; move them to separate protected documents before treating that information as private from other staff.
