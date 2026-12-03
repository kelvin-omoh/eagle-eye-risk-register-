import { STAFF_TYPES, RISK_CATEGORIES, calculateRiskLevel } from './mockData';

export const BRANCHES = [
  { branch: 'Head Office, Victoria Island', area: 'Lagos Island', region: 'South West' },
  { branch: 'Ikeja Commercial Branch', area: 'Ikeja District', region: 'South West' },
  { branch: 'Yaba Tech Branch', area: 'Lagos Mainland', region: 'South West' },
  { branch: 'Lekki Phase 1 Branch', area: 'Lagos Island', region: 'South West' },
  { branch: 'Abuja CBD Branch', area: 'Central Business District', region: 'North Central' },
  { branch: 'Wuse II Branch, Abuja', area: 'Abuja Municipal', region: 'North Central' },
  { branch: 'Port Harcourt Hub, Trans-Amadi', area: 'Rivers Industrial', region: 'South South' },
  { branch: 'Kano Bompai Branch', area: 'Kano Commercial', region: 'North West' },
  { branch: 'Ibadan Dugbe Branch', area: 'Oyo Central', region: 'South West' },
  { branch: 'Enugu Independence Layout', area: 'Enugu Urban', region: 'South East' },
  { branch: 'Benin City Ring Road Branch', area: 'Edo Central', region: 'South South' },
  { branch: 'Calabar Marina Branch', area: 'Cross River Coast', region: 'South South' },
];

const FIRST_NAMES = [
  'Adebayo', 'Chioma', 'Ibrahim', 'Fatima', 'Emeka', 'Ngozi', 'Babajide', 'Amina',
  'Oluwaseun', 'Chinedu', 'Zainab', 'Oladipo', 'Blessing', 'Yakubu', 'Halima', 'Kelechi',
  'Folake', 'Tunde', 'Efe', 'Maryam', 'Uche', 'Suleiman', 'Yetunde', 'Damilola',
  'Osas', 'Nkechi', 'Abubakar', 'Gbenga', 'Joy', 'Femi', 'Titilayo', 'Kingsley',
  'Khadijah', 'Segun', 'Grace', 'Olamide', 'Chiamaka', 'Aliyu', 'Bolanle', 'Sunday',
  'Bukola', 'Obinna', 'Aisha', 'Kayode', 'Patience', 'Mustapha', 'Bunmi', 'Jide',
  'Victor', 'Patricia', 'Marcus', 'Samuel'
];

const LAST_NAMES = [
  'Adeyemi', 'Okafor', 'Bello', 'Eze', 'Balogun', 'Danjuma', 'Okoro', 'Nwosu',
  'Momoh', 'Kalu', 'Sanni', 'Aliyu', 'Lawal', 'Abiola', 'Okonkwo', 'Garba',
  'Akintola', 'Ojo', 'Babatunde', 'Usman', 'Chukwu', 'Ajayi', 'Ogundele', 'Nnamdi',
  'Bassey', 'Aigbe', 'Gana', 'Onyeka', 'Fasola', 'Alabi', 'Vance', 'Obi', 'Bakare'
];

export function generate50Users() {
  const users = [];

  // Statutory Oversight Heads
  users.push({
    id: 'user-001',
    name: 'Dr. Marcus Vance',
    email: 'marcus.vance@eagleeye.org',
    role: STAFF_TYPES.AUDITOR_HEAD,
    staffId: 'EE-AUD-001',
    department: 'Internal Audit & Inspection',
    branch: 'Head Office, Victoria Island',
    area: 'Lagos Island',
    canReviewAndPublish: true,
    canManagePermissions: true,
    delegatedBy: null,
    avatar: 'MV',
  });

  users.push({
    id: 'user-002',
    name: 'Patricia Alabi',
    email: 'patricia.alabi@eagleeye.org',
    role: STAFF_TYPES.COMPLIANCE_HEAD,
    staffId: 'EE-CMP-001',
    department: 'Compliance and Risk Management',
    branch: 'Head Office, Victoria Island',
    area: 'Lagos Island',
    canReviewAndPublish: true,
    canManagePermissions: true,
    delegatedBy: null,
    avatar: 'PA',
  });

  // Staff Auditors (5)
  for (let i = 1; i <= 5; i++) {
    const fn = FIRST_NAMES[i + 2];
    const ln = LAST_NAMES[i];
    users.push({
      id: `sim-aud-${i}`,
      name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.AUDITOR,
      staffId: `EE-AUD-${String(10 + i).padStart(3, '0')}`,
      department: 'Internal Audit Division',
      branch: BRANCHES[i % BRANCHES.length].branch,
      area: BRANCHES[i % BRANCHES.length].area,
      canReviewAndPublish: i <= 2,
      canManagePermissions: false,
      delegatedBy: i <= 2 ? 'Dr. Marcus Vance (Auditor Head) on 2026-11-20' : null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  }

  // Compliance Officers (5)
  for (let i = 1; i <= 5; i++) {
    const fn = FIRST_NAMES[i + 7];
    const ln = LAST_NAMES[i + 5];
    users.push({
      id: `sim-cmp-${i}`,
      name: `${fn} ${ln}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.COMPLIANCE_OFFICER,
      staffId: `EE-CMP-${String(10 + i).padStart(3, '0')}`,
      department: 'Compliance & Regulatory Affairs',
      branch: BRANCHES[(i + 2) % BRANCHES.length].branch,
      area: BRANCHES[(i + 2) % BRANCHES.length].area,
      canReviewAndPublish: i === 1,
      canManagePermissions: false,
      delegatedBy: i === 1 ? 'Patricia Alabi (Compliance Head) on 2026-11-21' : null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  }

  // Branch Managers (12 across branches)
  BRANCHES.forEach((b, idx) => {
    const fn = FIRST_NAMES[(idx + 13) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(idx + 8) % LAST_NAMES.length];
    users.push({
      id: `sim-bm-${idx + 1}`,
      name: `${fn} ${ln}`,
      email: `bm.${b.area.split(' ')[0].toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.BRANCH_MANAGER,
      staffId: `EE-BM-${String(100 + idx).padStart(3, '0')}`,
      department: 'Branch Operations',
      branch: b.branch,
      area: b.area,
      canReviewAndPublish: false,
      canManagePermissions: false,
      delegatedBy: null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  });

  // Area Managers (6)
  const areas = ['Lagos Central', 'Lagos Mainland', 'Abuja Municipal', 'Niger Delta', 'Kano Commercial', 'Western Heartland'];
  areas.forEach((areaName, idx) => {
    const fn = FIRST_NAMES[(idx + 25) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(idx + 12) % LAST_NAMES.length];
    users.push({
      id: `sim-am-${idx + 1}`,
      name: `${fn} ${ln}`,
      email: `am.${areaName.split(' ')[0].toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.AREA_MANAGER,
      staffId: `EE-AM-${String(200 + idx).padStart(3, '0')}`,
      department: 'Area Operations & Surveillance',
      branch: `${areaName} Area Office`,
      area: areaName,
      canReviewAndPublish: false,
      canManagePermissions: false,
      delegatedBy: null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  });

  // Regional Managers (4)
  const regions = ['South West Directorate', 'North Central Directorate', 'South South Directorate', 'North West Directorate'];
  regions.forEach((reg, idx) => {
    const fn = FIRST_NAMES[(idx + 31) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(idx + 16) % LAST_NAMES.length];
    users.push({
      id: `sim-rm-${idx + 1}`,
      name: `${fn} ${ln}`,
      email: `rm.${reg.split(' ')[0].toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.REGIONAL_MANAGER,
      staffId: `EE-RM-${String(300 + idx).padStart(3, '0')}`,
      department: 'Executive Regional Governance',
      branch: `${reg} HQ`,
      area: reg,
      canReviewAndPublish: false,
      canManagePermissions: false,
      delegatedBy: null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  });

  // Enforcement Team (5)
  for (let i = 1; i <= 5; i++) {
    const fn = FIRST_NAMES[(i + 35) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i + 20) % LAST_NAMES.length];
    users.push({
      id: `sim-enf-${i}`,
      name: `${fn} ${ln}`,
      email: `enforcement.${fn.toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.ENFORCEMENT_TEAM,
      staffId: `EE-ENF-${String(400 + i).padStart(3, '0')}`,
      department: 'Security & Loan Enforcement',
      branch: 'Head Office, Victoria Island',
      area: 'National Operations',
      canReviewAndPublish: false,
      canManagePermissions: false,
      delegatedBy: null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  }

  // HR Team (5)
  for (let i = 1; i <= 5; i++) {
    const fn = FIRST_NAMES[(i + 40) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i + 23) % LAST_NAMES.length];
    users.push({
      id: `sim-hr-${i}`,
      name: `${fn} ${ln}`,
      email: `hr.${fn.toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.HR_TEAM,
      staffId: `EE-HR-${String(500 + i).padStart(3, '0')}`,
      department: 'Human Capital Management',
      branch: 'Head Office, Victoria Island',
      area: 'Corporate Services',
      canReviewAndPublish: false,
      canManagePermissions: false,
      delegatedBy: null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  }

  // General Field Operations Staff (8)
  for (let i = 1; i <= 8; i++) {
    const fn = FIRST_NAMES[(i + 44) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i + 25) % LAST_NAMES.length];
    users.push({
      id: `sim-staff-${i}`,
      name: `${fn} ${ln}`,
      email: `staff.${fn.toLowerCase()}@eagleeye.org`,
      role: STAFF_TYPES.GENERAL_STAFF,
      staffId: `EE-OPS-${String(600 + i).padStart(3, '0')}`,
      department: 'Branch Credit Operations',
      branch: BRANCHES[i % BRANCHES.length].branch,
      area: BRANCHES[i % BRANCHES.length].area,
      canReviewAndPublish: false,
      canManagePermissions: false,
      delegatedBy: null,
      avatar: `${fn[0]}${ln[0]}`,
    });
  }

  return users;
}

// Major High & Critical Risk High-Exposure Templates
const CRITICAL_HIGH_SCENARIOS = [
  {
    title: 'Syndicate Loan Default & Fake Collateral Certificate Ring',
    category: 'Fraud Risk',
    categoryId: 'fraud',
    exposure: '₦85,000,000',
    likelihood: 5,
    impact: 5, // Score 25 - Critical
    circumstances: 'Cross-branch syndicate forged statutory certificates of occupancy and obtained multi-tranche credit across 4 branches.',
    consequences: 'Catastrophic bad debt write-off, legal recovery litigation, and central bank inquiry.',
    action: 'Frozen linked accounts, deployed Enforcement Team to impound physical assets, interdicted 2 loan officers.',
  },
  {
    title: 'Core Banking Instafin Unauthorized Ledger Overdraft Override',
    category: 'Financial Risk',
    categoryId: 'financial',
    exposure: '₦42,500,000',
    likelihood: 4,
    impact: 5, // Score 20 - Critical
    circumstances: 'Senior teller bypass protocol exploited delayed end-of-day clearing batch to force unauthorized ledger payouts.',
    consequences: 'Immediate cash deficit, balance sheet imbalance, and external auditor sanction.',
    action: 'Revoked administrative override privileges across all terminals; mandated real-time biometric authorization.',
  },
  {
    title: 'Ransomware Malware Injection on Regional Treasury Settlement Node',
    category: 'Technology & Information Security Risk',
    categoryId: 'tech',
    exposure: '$120,000 / ₦180,000,000 potential downtime',
    likelihood: 4,
    impact: 5, // Score 20 - Critical
    circumstances: 'Staff opened phishing attachment masquerading as vendor payment receipt; malicious script lateral movement detected.',
    consequences: 'Complete settlement infrastructure freeze, customer fund transfer outages, regulatory shutdown.',
    action: 'Air-gapped treasury subnet immediately; restored immutable off-site backup snapshots.',
  },
  {
    title: 'Unhedged FX Counterparty Default on Foreign Currency Loan Book',
    category: 'Credit Risk',
    categoryId: 'credit',
    exposure: '₦64,000,000',
    likelihood: 4,
    impact: 4, // Score 16 - High
    circumstances: 'Sharp currency depreciation rendered 6 commercial import traders incapable of servicing USD-denominated lines.',
    consequences: 'Rapid portfolio deterioration (PAR > 30 escalated past 8.5%), loan-loss provision spike.',
    action: 'Initiated emergency restructuring and conversion to local currency collateralized facilities.',
  },
  {
    title: 'Severe Breach of Maximum Single Obligor Lending Limit to Director Group',
    category: 'Compliance & Regulatory Risk',
    categoryId: 'compliance',
    exposure: '₦110,000,000 (Penalty: ₦25,000,000)',
    likelihood: 4,
    impact: 4, // Score 16 - High
    circumstances: 'Inter-related borrowing corporate entities bypassed group exposure aggregation in underwriting approval.',
    consequences: 'Severe regulatory censure, mandatory executive fines, and portfolio concentration risk.',
    action: 'Halted all further disbursements; accelerated amortization schedule to bring exposure within limits.',
  },
  {
    title: 'Total Inverter & Fire Suppression Failure in Regional Document Archive',
    category: 'Business Continuity Risk',
    categoryId: 'continuity',
    exposure: '₦95,000,000',
    likelihood: 3,
    impact: 5, // Score 15 - High
    circumstances: 'Dual UPS inverters suffered electrical surge during power changeover; halogen fire suppression sensor offline.',
    consequences: 'Irreversible physical loss of promissory notes, land titles, and regulatory audit archives.',
    action: 'Emergency procurement of replacement high-capacity industrial inverter; continuous manual fire patrol posted.',
  },
  {
    title: 'Massive Coordinated Field Cash Diversion Across 6 Microfinance Centers',
    category: 'Fraud Risk',
    categoryId: 'fraud',
    exposure: '₦28,000,000',
    likelihood: 4,
    impact: 4, // Score 16 - High
    circumstances: 'Field credit collection officers issued obsolete paper receipt booklets and delayed daily branch bankings.',
    consequences: 'Direct unrecorded cash loss, customer balance disputes, loss of institutional trust.',
    action: 'Suspended offline paper receipting permanently; migrated all group center payments to live USSD/POS.',
  },
  {
    title: 'Loss of Customer BVN and Sensitive Financial Data Due to Stolen Laptop',
    category: 'Technology & Information Security Risk',
    categoryId: 'tech',
    exposure: '₦35,000,000 legal & regulatory exposure',
    likelihood: 3,
    impact: 5, // Score 15 - High
    circumstances: 'Branch Operations Officer laptop containing unencrypted customer loan documentation stolen from vehicle.',
    consequences: 'Data privacy breach sanction by Data Protection Commission, customer identity theft risk.',
    action: 'Triggered remote device wipe; notified compliance data protection officer and initiated audit of affected accounts.',
  },
  {
    title: 'Systematic Failure to File Suspicious Transaction Reports (STRs)',
    category: 'Compliance & Regulatory Risk',
    categoryId: 'compliance',
    exposure: '₦50,000,000 statutory regulatory fine',
    likelihood: 4,
    impact: 4, // Score 16 - High
    circumstances: 'Automated AML rule engine experienced buffer overrun, failing to flag 18 multi-million cash deposits.',
    consequences: 'Regulatory inspection query, potential suspension of operating license.',
    action: 'Patched AML detection database; retroactively filed emergency disclosures with financial intelligence unit.',
  },
  {
    title: 'Widespread Staff Collusion on Guaranteed Loan Kickbacks in Urban Markets',
    category: 'Human Resource Risk',
    categoryId: 'hr',
    exposure: '₦18,500,000',
    likelihood: 4,
    impact: 3, // Score 12 - High
    circumstances: 'Frontline loan appraisal team demanded 10% informal fee from market traders to expedite loan approvals.',
    consequences: 'Systemic credit quality degradation, adverse public whistleblower allegations, toxic workplace culture.',
    action: 'Disciplinary tribunal convened; 4 officers dismissed and referred to law enforcement.',
  }
];

const STANDARD_TEMPLATES = [
  {
    category: 'Credit Risk',
    categoryId: 'credit',
    titles: [
      'Discrepancy in Borrower Collateral Title Search Documentation',
      'Spike in 30-Day Loan Delinquencies Following Group Meeting Cancellations',
      'Delayed Loan Restructuring Documentation for SME Borrowers',
      'Unverified Business Premises for Credit Facilities Exceeding ₦5M',
      'Agricultural Loan Repayment Postponement Due to Seasonal Flood Disruption',
    ],
    exposures: ['₦2,500,000', '₦7,800,000', '₦4,100,000', '₦6,200,000'],
  },
  {
    category: 'Operational Risk',
    categoryId: 'operational',
    titles: [
      'Dual Authorization Bypass on Field POS Mobile Terminals',
      'Delayed Daily End-of-Day Ledger Reconciliation in Branch Clearing',
      'Incomplete Documentation in Physical Loan Files Stored in Archive',
      'Failure to Follow Established Mandate Verification on High-Value Drafts',
      'Cash Shortage in Counter Teller Till Number 3',
      'Delayed Remittance of Third-Party Utility Bill Collections',
      'Excessive Turnaround Time on Account Reactivation Mandate Updates',
    ],
    exposures: ['₦450,000', '₦890,000', '₦1,200,000', '₦350,000'],
  },
  {
    category: 'Financial Risk',
    categoryId: 'financial',
    titles: [
      'Unreconciled General Ledger Inter-Branch Clearing Balances',
      'Cash Vault Physical Discrepancy Against System End-of-Day Ledger',
      'Delayed Posting of Bank Service Charges and Withholding Tax',
      'Unapproved Capital Expenditure on Branch Facilities Overhaul',
      'Revenue Leakage on Loan Processing Fee Stamp Duty Remittances',
    ],
    exposures: ['₦3,200,000', '₦850,000', '₦1,100,000'],
  },
  {
    category: 'Governance and Management Risk',
    categoryId: 'governance',
    titles: [
      'Delayed Implementation of Prior Quarter Internal Audit Recommendations',
      'Absence of Documented Exception Approval for Over-Limit Cash Withdrawals',
      'Weak Oversight Over Third-Party Security Guard Personnel Conduct',
      'Delay in Board Approval for Updated Credit Risk Policy Manual',
    ],
    exposures: ['Governance Sanction', 'N/A'],
  },
  {
    category: 'Reputational Risk',
    categoryId: 'reputational',
    titles: [
      'Social Media Complaints Regarding Delayed Loan Disbursement Reversals',
      'Customer Dispute Involving Alleged Rude Conduct by Frontline Cashier',
      'Unresolved Complaints Exceeding 14-Day Mandatory Resolution SLA',
    ],
    exposures: ['Brand Goodwill Impairment', '₦500,000 compensation claim', 'N/A'],
  },
];

// Generate 500+ Realistic Enterprise Risks with Heavy High & Critical Weighting
export function generate300Risks(users) {
  const risks = [];
  const staffUsers = users.filter((u) => u.role === STAFF_TYPES.GENERAL_STAFF || u.role === STAFF_TYPES.BRANCH_MANAGER || u.role === STAFF_TYPES.ENFORCEMENT_TEAM);

  const owners = [
    'Emeka Obi (Branch Manager)',
    'Zainab Bello (Area Manager)',
    'Tunde Bakare (Regional Manager)',
    'Victor Musa (Enforcement Team)',
    'Grace Danjuma (HR Team)',
    'Head of Credit & Lending',
    'Head of Information Technology',
  ];

  const TOTAL_RECORDS = 500;

  for (let i = 1; i <= TOTAL_RECORDS; i++) {
    let title, category, categoryId, exposure, likelihood, impact, circumstances, consequences, immediateAction;

    // First ~150 items are explicitly injected High & Critical risk scenarios
    if (i <= 150) {
      const scenario = CRITICAL_HIGH_SCENARIOS[(i - 1) % CRITICAL_HIGH_SCENARIOS.length];
      title = `${scenario.title} (Regional Cluster #${Math.floor(i / 10) + 1})`;
      category = scenario.category;
      categoryId = scenario.categoryId;
      exposure = scenario.exposure;
      // High (10-16) or Critical (17-25)
      likelihood = i % 2 === 0 ? scenario.likelihood : Math.max(3, scenario.likelihood - 1);
      impact = scenario.impact;
      circumstances = scenario.circumstances;
      consequences = scenario.consequences;
      immediateAction = scenario.action;
    } else {
      const template = STANDARD_TEMPLATES[(i - 1) % STANDARD_TEMPLATES.length];
      title = template.titles[(i - 1) % template.titles.length] + ` (Sector Ref #${Math.floor(i / 15) + 1})`;
      category = template.category;
      categoryId = template.categoryId;
      exposure = template.exposures[(i - 1) % template.exposures.length];
      
      // Distributed severity
      likelihood = ((i * 7) % 5) + 1;
      impact = ((i * 3 + 1) % 5) + 1;
      circumstances = 'Routine branch surveillance and transactional sampling identified operational deficiencies.';
      consequences = 'Operational disruption or cumulative financial reconciliation leakage.';
      immediateAction = 'Containment protocol deployed; branch supervisor instructed to rectify.';
    }

    const calc = calculateRiskLevel(likelihood, impact);

    // Realistic workflow status distribution:
    // ~72% Published (Anonymous to public, locked editing)
    // ~20% Pending Review (Awaiting Auditor/Compliance review, editable by author)
    // ~8% Mitigated / Closed
    let status = 'published';
    if (i % 5 === 0) {
      status = 'pending_review';
    } else if (i % 14 === 0) {
      status = 'mitigation_in_progress';
    }

    const reporter = staffUsers[(i - 1) % staffUsers.length] || users[0];
    const month = String(((i % 11) + 1)).padStart(2, '0');
    const day = String(((i * 3) % 27) + 1).padStart(2, '0');
    const dateIdentified = `2026-${month}-${day}`;
    const isPublished = status === 'published' || status === 'mitigation_in_progress';

    risks.push({
      id: `ERRMS-2026-${String(i).padStart(3, '0')}`,
      title,
      category,
      categoryId,
      dateIdentified,
      reportedBy: {
        id: reporter.id,
        name: reporter.name,
        staffId: reporter.staffId,
        designation: reporter.role,
        branch: reporter.branch,
        department: reporter.department,
        area: reporter.area,
      },
      status: status === 'mitigation_in_progress' ? 'published' : status,
      isAnonymousToPublic: true,
      publishedAt: isPublished ? `2026-${month}-${day}T11:30:00Z` : null,
      publishedBy: isPublished ? 'Dr. Marcus Vance (Auditor Head)' : null,
      description: `Surveillance report logged at ${reporter.branch}: ${title}. Requires structured risk treatment under ERRMS guidelines.`,
      circumstances,
      potentialConsequences: consequences,
      estimatedFinancialExposure: exposure,
      immediateActionTaken: immediateAction,
      recommendedPreventiveMeasures: `Implement strict dual custody, mandate biometric login tokens, update automated exception monitors, and schedule monthly audit sampling.`,
      likelihood,
      impact,
      riskScore: calc.score,
      riskLevel: calc.level,
      assignedOwner: owners[i % owners.length],
      ownerRole: STAFF_TYPES.BRANCH_MANAGER,
      escalationPath: calc.action,
      mitigationPlan: isPublished ? {
        action: `Execute mandatory remediation checklist and submit signed verification evidence to Compliance within SLA.`,
        responsiblePerson: owners[i % owners.length].split(' (')[0],
        targetDate: '2026-12-18',
        status: i % 2 === 0 ? 'In Progress' : 'Completed',
        evidenceAttached: true,
      } : null,
      evidence: i % 4 === 0 ? [{ name: `audit_dossier_annexure_${i}.pdf`, size: '2.1 MB', date: dateIdentified }] : [],
      auditLogs: [
        {
          timestamp: `${dateIdentified} 08:45`,
          user: `${reporter.name} (${reporter.role})`,
          action: `Risk report submitted with reference ERRMS-2026-${String(i).padStart(3, '0')}.`,
        },
        ...(isPublished ? [{
          timestamp: `${dateIdentified} 13:15`,
          user: 'Dr. Marcus Vance (Auditor Head)',
          action: `Assessed severity as ${calc.level} (Score ${calc.score}). Officially PUBLISHED anonymously to Central Register. Staff editing permanently locked.`,
        }] : []),
      ],
    });
  }

  return risks;
}

// Generate Realistic Fraud Register Records for Simulation
export function generateExpandedFraudRecords() {
  return [
    {
      id: 'FRD-2026-001',
      dateReported: '2026-11-18',
      branch: 'Ikeja Commercial Branch',
      natureOfAllegation: 'Diversion of Cash Repayments via Personal Bank Account',
      staffInvolved: 'Restricted / Interdicted Loan Officer',
      customersInvolved: '3 Microfinance Traders',
      estimatedFinancialExposure: '₦1,850,000',
      amountRecovered: '₦1,200,000',
      outstandingExposure: '₦650,000',
      investigationOfficer: 'Victor Musa (Enforcement Team)',
      status: 'Active Investigation',
      findings: 'Field collection officer issued unofficial manual receipts and directed customers to transfer into a third-party account.',
      recommendations: 'Immediate interdiction, recovery from terminal benefits, and criminal report to authorities.',
      disciplinaryAction: 'Suspension pending tribunal verdict.',
    },
    {
      id: 'FRD-2026-002',
      dateReported: '2026-11-20',
      branch: 'Head Office, Victoria Island',
      natureOfAllegation: 'Syndicate Loan Forgery & Fabricated C-of-O Land Titles',
      staffInvolved: '2 Senior Credit Underwriters (Under Interdiction)',
      customersInvolved: '8 Corporate SME Applicants',
      estimatedFinancialExposure: '₦85,000,000',
      amountRecovered: '₦32,000,000',
      outstandingExposure: '₦53,000,000',
      investigationOfficer: 'Victor Musa (Enforcement Team)',
      status: 'Special Enforcement Prosecution',
      findings: 'Underwriters coordinated with external syndicates using forged corporate seals and cloned government land titles.',
      recommendations: 'Asset forfeiture proceedings initiated; complete review of underwriting delegated authorities.',
      disciplinaryAction: 'Dismissal and referral to Law Enforcement & Anti-Fraud Unit.',
    },
    {
      id: 'FRD-2026-003',
      dateReported: '2026-11-22',
      branch: 'Kano Bompai Branch',
      natureOfAllegation: 'Ghost Borrower Setup During Seasonal Bulk Agricultural Disbursement',
      staffInvolved: 'Branch Operations Officer',
      customersInvolved: '14 Fictitious Farmers',
      estimatedFinancialExposure: '₦14,200,000',
      amountRecovered: '₦9,800,000',
      outstandingExposure: '₦4,400,000',
      investigationOfficer: 'Ibrahim Bello (Enforcement Team)',
      status: 'Disciplinary Tribunal',
      findings: 'BVN duplication bypassed by altering single digit; cash was withdrawn through local POS agents.',
      recommendations: 'Enforce real-time biometric fingerprint verification on all future agricultural disbursements.',
      disciplinaryAction: 'Arrested by security agencies; asset recovery in progress.',
    },
    {
      id: 'FRD-2026-004',
      dateReported: '2026-11-23',
      branch: 'Port Harcourt Trans-Amadi Hub',
      natureOfAllegation: 'Unauthorized Core Banking Ledger Debit Overdraft Manipulation',
      staffInvolved: 'Head of Branch Cash / Chief Teller',
      customersInvolved: 'Internal Collusion Only',
      estimatedFinancialExposure: '₦18,500,000',
      amountRecovered: '₦18,500,000',
      outstandingExposure: '₦0 (Fully Recovered)',
      investigationOfficer: 'Victor Musa (Enforcement Team)',
      status: 'Closed & Remediated',
      findings: 'Teller utilized dormant ledger account to balance cash till float; funds intercepted before outward clearing.',
      recommendations: 'Automated daily ledger balance validation alert sent directly to Compliance Head.',
      disciplinaryAction: 'Summary dismissal and loss of fidelity bond coverage.',
    }
  ];
}
