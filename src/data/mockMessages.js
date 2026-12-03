// Enterprise Internal Messaging Dataset for Eagle Eye ERRMS
// Supports organization-wide channels, cross-branch discussions, direct 1-on-1 staff chats, 
// and risk reference attachments.

export const INITIAL_CHANNELS = [
  {
    id: 'channel-all-staff',
    name: 'all-staff-bulletin',
    displayName: 'All-Staff Enterprise Bulletin',
    description: 'Company-wide notices, risk governance advisories & organizational updates across all 12 commercial branches.',
    isChannel: true,
    category: 'General',
    icon: 'Megaphone',
  },
  {
    id: 'channel-risk-escalations',
    name: 'risk-escalations',
    displayName: 'Critical Risk Escalations',
    description: 'Real-time hazard alerting, urgent exposure reporting & emergency control measures (Section 4.4 Framework).',
    isChannel: true,
    category: 'Risk & Audit',
    icon: 'AlertTriangle',
  },
  {
    id: 'channel-branch-ops',
    name: 'branch-operations-hub',
    displayName: 'Branch Operations & Internal Controls',
    description: 'Operational coordination, vault controls, cash logistics, and daily branch incident management.',
    isChannel: true,
    category: 'Operations',
    icon: 'Building2',
  },
  {
    id: 'channel-compliance-desk',
    name: 'compliance-advisory',
    displayName: 'Compliance & Regulatory Desk',
    description: 'Statutory compliance inquiries, Section 4.5 whistleblower policy clarifications & audit guidance.',
    isChannel: true,
    category: 'Compliance',
    icon: 'ShieldCheck',
  },
];

export const INITIAL_MESSAGES = [
  // --- All-Staff Bulletin ---
  {
    id: 'msg-001',
    channelId: 'channel-all-staff',
    recipientId: null,
    senderId: 'user-001',
    senderName: 'Dr. Marcus Vance',
    senderRole: 'Auditor Head',
    senderAvatar: 'MV',
    senderBranch: 'Head Office, Victoria Island',
    content: 'Welcome to the Eagle Eye Enterprise Risk Management platform. All staff across our 12 branch locations are encouraged to actively report operational hazards. Whistleblower identity protection is strictly enforced under Section 4.5.',
    timestamp: '2026-11-26T09:00:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-001', 'user-002', 'user-003', 'user-004', 'user-005', 'user-006', 'user-007', 'user-008', 'user-009', 'user-010'],
  },
  {
    id: 'msg-002',
    channelId: 'channel-all-staff',
    recipientId: null,
    senderId: 'user-002',
    senderName: 'Patricia Alabi',
    senderRole: 'Compliance Head',
    senderAvatar: 'PA',
    senderBranch: 'Head Office, Victoria Island',
    content: 'Reminder to all Branch Managers and Operations Officers: The Q4 Regulatory Compliance and Anti-Fraud Certification deadline is approaching. Please verify your branches have resolved all high-priority audit queries.',
    timestamp: '2026-11-26T11:30:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-001', 'user-002'],
  },
  {
    id: 'msg-003',
    channelId: 'channel-all-staff',
    recipientId: null,
    senderId: 'user-007',
    senderName: 'Oluwaseun Balogun',
    senderRole: 'Regional Manager (RM)',
    senderAvatar: 'OB',
    senderBranch: 'Ibadan Dugbe Branch',
    content: 'South West branches have completed their quarterly physical security risk assessment. Full logs uploaded into the Central Register.',
    timestamp: '2026-11-27T08:15:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-001'],
  },

  // --- Critical Risk Escalations ---
  {
    id: 'msg-101',
    channelId: 'channel-risk-escalations',
    recipientId: null,
    senderId: 'user-003',
    senderName: 'David Kalu',
    senderRole: 'Auditor',
    senderAvatar: 'DK',
    senderBranch: 'Mainland Regional Office',
    content: 'Urgent attention required: Increased transaction latency identified during morning batch settlements. Risk report ERRMS-2026-003 has been flagged for audit review.',
    timestamp: '2026-11-27T08:45:00Z',
    riskRefId: 'ERRMS-2026-003',
    riskSnippet: {
      id: 'ERRMS-2026-003',
      title: 'Core Banking Latency During Settlement Window',
      category: 'Technological & Cyber Risk',
      riskLevel: 'High',
      score: 16,
    },
    readBy: ['user-001', 'user-003'],
  },
  {
    id: 'msg-102',
    channelId: 'channel-risk-escalations',
    recipientId: null,
    senderId: 'user-001',
    senderName: 'Dr. Marcus Vance',
    senderRole: 'Auditor Head',
    senderAvatar: 'MV',
    senderBranch: 'Head Office, Victoria Island',
    content: 'I have assigned the Infrastructure & IT Security team to review the failover logs. Mitigation tracker task has been updated to high priority.',
    timestamp: '2026-11-27T09:10:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-001'],
  },

  // --- Branch Operations Hub ---
  {
    id: 'msg-201',
    channelId: 'channel-branch-ops',
    recipientId: null,
    senderId: 'user-005',
    senderName: 'Ibrahim Bello',
    senderRole: 'Branch Manager (BM)',
    senderAvatar: 'IB',
    senderBranch: 'Abuja CBD Branch',
    content: 'Cash-in-Transit (CIT) armored vehicle arrived 45 minutes delayed today due to highway transit diversion. Vault threshold limits were temporarily stretched but kept within insured coverage.',
    timestamp: '2026-11-27T10:05:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-001', 'user-005'],
  },
  {
    id: 'msg-202',
    channelId: 'channel-branch-ops',
    recipientId: null,
    senderId: 'user-004',
    senderName: 'Folake Ade',
    senderRole: 'Compliance Officer',
    senderAvatar: 'FA',
    senderBranch: 'Head Office, Victoria Island',
    content: 'Understood Ibrahim. Please submit a supplemental Form 4.4 incident log so Compliance can verify with the logistics vendor and insurer.',
    timestamp: '2026-11-27T10:20:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-001', 'user-004'],
  },

  // --- Compliance Desk ---
  {
    id: 'msg-301',
    channelId: 'channel-compliance-desk',
    recipientId: null,
    senderId: 'user-002',
    senderName: 'Patricia Alabi',
    senderRole: 'Compliance Head',
    senderAvatar: 'PA',
    senderBranch: 'Head Office, Victoria Island',
    content: 'Guidance notice on Section 4.5: When any staff member submits a risk report, their personal identity remains visible ONLY to myself and Dr. Marcus Vance during initial vetting. Upon publication, it is permanently anonymized to "Anonymous Staff". No branch supervisor can see the reporter’s name.',
    timestamp: '2026-11-26T14:00:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-001', 'user-002'],
  },

  // --- Direct 1-on-1 Messages (DMs) ---
  // DM between Dr. Marcus Vance (user-001) and Patricia Alabi (user-002)
  {
    id: 'msg-401',
    channelId: null,
    recipientId: 'user-001',
    senderId: 'user-002',
    senderName: 'Patricia Alabi',
    senderRole: 'Compliance Head',
    senderAvatar: 'PA',
    senderBranch: 'Head Office, Victoria Island',
    content: 'Marcus, I have reviewed the credit risk concentration report from the Kano branch. We should calibrate the severity rating before the audit committee sits tomorrow.',
    timestamp: '2026-11-27T08:00:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-002'],
  },
  {
    id: 'msg-402',
    channelId: null,
    recipientId: 'user-002',
    senderId: 'user-001',
    senderName: 'Dr. Marcus Vance',
    senderRole: 'Auditor Head',
    senderAvatar: 'MV',
    senderBranch: 'Head Office, Victoria Island',
    content: 'Agreed Patricia. I reviewed the likelihood matrix; increasing the score to 20 (Critical) is warranted given the sector exposure.',
    timestamp: '2026-11-27T08:12:00Z',
    riskRefId: 'ERRMS-2026-001',
    riskSnippet: {
      id: 'ERRMS-2026-001',
      title: 'Credit Portfolio Concentration in Commercial Real Estate',
      category: 'Credit Risk',
      riskLevel: 'Critical',
      score: 20,
    },
    readBy: ['user-001', 'user-002'],
  },

  // DM between Folake Ade (user-004) and Dr. Marcus Vance (user-001)
  {
    id: 'msg-501',
    channelId: null,
    recipientId: 'user-001',
    senderId: 'user-004',
    senderName: 'Folake Ade',
    senderRole: 'Compliance Officer',
    senderAvatar: 'FA',
    senderBranch: 'Head Office, Victoria Island',
    content: 'Good morning Dr. Vance, I submitted the updated regulatory inspection checklist for the Victoria Island main vault. Ready for your review when you have a moment.',
    timestamp: '2026-11-27T09:30:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-004'],
  },

  // DM between David Kalu (user-003) and Ibrahim Bello (user-005)
  {
    id: 'msg-601',
    channelId: null,
    recipientId: 'user-005',
    senderId: 'user-003',
    senderName: 'David Kalu',
    senderRole: 'Auditor',
    senderAvatar: 'DK',
    senderBranch: 'Mainland Regional Office',
    content: 'Hi Ibrahim, we are scheduling the surprise branch cash count for Abuja next Tuesday. Please ensure the dual-custody logbooks are up to date.',
    timestamp: '2026-11-27T10:15:00Z',
    riskRefId: null,
    riskSnippet: null,
    readBy: ['user-003', 'user-005'],
  },
];

// Helper to generate simulated intelligent replies when chatting with colleagues in demo mode
export function getSimulatedColleagueReply(recipient, userMessageContent, riskSnippet) {
  const role = recipient.role || '';
  const name = recipient.name.split(' ')[0];

  const lower = (userMessageContent || '').toLowerCase();

  // If message references a risk report
  if (riskSnippet || lower.includes('risk') || lower.includes('errms')) {
    if (role.includes('Auditor')) {
      return `Thank you for sharing this risk reference. I am cross-referencing this against our audit working papers for ${recipient.branch}. We will verify the mitigation milestones.`;
    }
    if (role.includes('Compliance')) {
      return `Noted. Compliance is tracking this exposure under our statutory governance register. Please ensure any supporting evidentiary files are attached to the risk record.`;
    }
    if (role.includes('Branch Manager') || role.includes('Operations')) {
      return `Received. Our operational team at ${recipient.branch} will review the control measures immediately to prevent recurrence.`;
    }
    return `Thank you for bringing this risk to my attention. I will review the report details and follow up with the responsible team.`;
  }

  // If asking for status or review
  if (lower.includes('status') || lower.includes('update') || lower.includes('review') || lower.includes('urgent')) {
    return `Hello! Thanks for reaching out. I'm currently reviewing our branch reports. I'll evaluate this and get back to you shortly.`;
  }

  // Greetings
  if (lower.includes('hello') || lower.includes('hi') || lower.includes('good morning') || lower.includes('good afternoon')) {
    return `Hello! How can I assist you with operational risk tracking or compliance reporting today at ${recipient.branch}?`;
  }

  // Default professional colleague response
  return `Acknowledged. I've noted your message regarding operations at ${recipient.branch}. Let me know if you need any additional documentation from my end.`;
}
