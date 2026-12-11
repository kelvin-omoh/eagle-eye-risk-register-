import { STAFF_TYPES } from '../data/mockData';

const MITIGATION_ROLES = [
  STAFF_TYPES.AUDITOR_HEAD,
  STAFF_TYPES.COMPLIANCE_HEAD,
  STAFF_TYPES.BRANCH_MANAGER,
  STAFF_TYPES.AREA_MANAGER,
  STAFF_TYPES.REGIONAL_MANAGER,
  STAFF_TYPES.ENFORCEMENT_TEAM,
  STAFF_TYPES.HR_TEAM,
];

const FRAUD_REGISTER_ROLES = [
  STAFF_TYPES.AUDITOR_HEAD,
  STAFF_TYPES.AUDITOR,
  STAFF_TYPES.COMPLIANCE_HEAD,
  STAFF_TYPES.COMPLIANCE_OFFICER,
  STAFF_TYPES.ENFORCEMENT_TEAM,
  STAFF_TYPES.HR_TEAM,
];

export function canReviewRisks(user) {
  return Boolean(user?.canReviewAndPublish || user?.canManagePermissions);
}

export function canAccessMitigationTracker(user, risks = []) {
  if (user?.firebaseUid) {
    return Boolean(
      user.canReviewAndPublish ||
        user.canManagePermissions ||
        risks.some(
          (risk) => risk.status === 'published' && risk.assignedOwnerId === user.firebaseUid
        )
    );
  }

  if (
    user?.canReviewAndPublish ||
    MITIGATION_ROLES.includes(user?.role)
  ) {
    return true;
  }

  const userName = user?.name?.toLowerCase();
  return Boolean(
    userName &&
      risks.some(
        (risk) =>
          risk.status === 'published' &&
          typeof risk.assignedOwner === 'string' &&
          risk.assignedOwner.toLowerCase().includes(userName)
      )
  );
}

export function canAccessFraudRegister(user) {
  if (user?.firebaseUid) {
    return Boolean(user.canAccessFraudRegister || user.canManagePermissions);
  }

  return Boolean(
    user?.canReviewAndPublish || FRAUD_REGISTER_ROLES.includes(user?.role)
  );
}

export function canAccessWorkspaceTab(tab, user, risks = []) {
  switch (tab) {
    case 'review-queue':
      return canReviewRisks(user);
    case 'mitigation':
      return canAccessMitigationTracker(user, risks);
    case 'fraud':
      return canAccessFraudRegister(user);
    case 'dashboard':
    case 'register':
    case 'report':
    case 'my-reports':
    case 'messages':
    case 'profile':
      return true;
    default:
      return false;
  }
}
