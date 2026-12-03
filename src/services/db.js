// Enterprise Client Database Engine (Powered by HTML5 LocalStorage)
// Provides SQL/NoSQL style persistence, schema initialization, table CRUD, 
// transactional updates, and database backup/restore capabilities for Eagle Eye ERRMS.

import { INITIAL_USERS, INITIAL_RISKS, INITIAL_FRAUD_RECORDS } from '../data/mockData';
import { INITIAL_MESSAGES, INITIAL_CHANNELS } from '../data/mockMessages';
import { generate50Users, generate300Risks, generateExpandedFraudRecords } from '../data/simulationGenerator';

export const DB_TABLES = {
  USERS: 'eagle_eye_db_users_v1',
  CURRENT_USER: 'eagle_eye_db_session_v1',
  RISKS: 'eagle_eye_db_risks_v1',
  FRAUD: 'eagle_eye_db_fraud_v1',
  MESSAGES: 'eagle_eye_db_messages_v1',
  CHANNELS: 'eagle_eye_db_channels_v1',
  SIMULATION: 'eagle_eye_db_simulation_v1',
  METADATA: 'eagle_eye_db_meta_v1',
};

// Safe JSON parser
function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    if (raw === 'null') return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[LocalStorage DB] Failed to parse table "${key}":`, err);
    return fallback;
  }
}

// Safe JSON writer
function safeWrite(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error(`[LocalStorage DB] Failed to write to table "${key}":`, err);
    return false;
  }
}

export const db = {
  // ==================== USERS TABLE ====================
  users: {
    getAll: () => safeParse(DB_TABLES.USERS, INITIAL_USERS),
    getById: (id) => {
      const all = db.users.getAll();
      return all.find((u) => u.id === id) || null;
    },
    getByEmailOrStaffId: (identifier) => {
      if (!identifier) return null;
      const clean = identifier.trim().toLowerCase();
      const all = db.users.getAll();
      return (
        all.find((u) => {
          const email = (u.email || '').toLowerCase();
          const staffId = (u.staffId || '').toLowerCase();
          const username = email.split('@')[0];
          return email === clean || staffId === clean || username === clean;
        }) || null
      );
    },
    saveAll: (usersList) => safeWrite(DB_TABLES.USERS, usersList),
    insert: (newUser) => {
      const all = db.users.getAll();
      const next = [...all, newUser];
      safeWrite(DB_TABLES.USERS, next);
      return newUser;
    },
    update: (id, updates) => {
      const all = db.users.getAll();
      const next = all.map((u) => (u.id === id ? { ...u, ...updates } : u));
      safeWrite(DB_TABLES.USERS, next);
      return next.find((u) => u.id === id) || null;
    },
  },

  // ==================== SESSION / AUTH ====================
  session: {
    getCurrentUser: () => {
      const saved = localStorage.getItem(DB_TABLES.CURRENT_USER);
      if (saved === null || saved === 'null') return null;
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    },
    setCurrentUser: (user) => {
      if (!user) {
        localStorage.setItem(DB_TABLES.CURRENT_USER, 'null');
      } else {
        safeWrite(DB_TABLES.CURRENT_USER, user);
      }
    },
    clear: () => {
      localStorage.setItem(DB_TABLES.CURRENT_USER, 'null');
    },
  },

  // ==================== RISKS TABLE ====================
  risks: {
    getAll: () => safeParse(DB_TABLES.RISKS, INITIAL_RISKS),
    getById: (id) => {
      const all = db.risks.getAll();
      return all.find((r) => r.id === id) || null;
    },
    saveAll: (risksList) => safeWrite(DB_TABLES.RISKS, risksList),
    insert: (newRisk) => {
      const all = db.risks.getAll();
      const next = [newRisk, ...all];
      safeWrite(DB_TABLES.RISKS, next);
      return newRisk;
    },
    update: (id, updates) => {
      const all = db.risks.getAll();
      const next = all.map((r) => (r.id === id ? { ...r, ...updates } : r));
      safeWrite(DB_TABLES.RISKS, next);
      return next.find((r) => r.id === id) || null;
    },
    delete: (id) => {
      const all = db.risks.getAll();
      const next = all.filter((r) => r.id !== id);
      safeWrite(DB_TABLES.RISKS, next);
      return true;
    },
  },

  // ==================== FRAUD REGISTER TABLE ====================
  fraud: {
    getAll: () => safeParse(DB_TABLES.FRAUD, INITIAL_FRAUD_RECORDS),
    getById: (id) => {
      const all = db.fraud.getAll();
      return all.find((f) => f.id === id) || null;
    },
    saveAll: (fraudList) => safeWrite(DB_TABLES.FRAUD, fraudList),
    insert: (newRecord) => {
      const all = db.fraud.getAll();
      const next = [newRecord, ...all];
      safeWrite(DB_TABLES.FRAUD, next);
      return newRecord;
    },
    update: (id, updates) => {
      const all = db.fraud.getAll();
      const next = all.map((f) => (f.id === id ? { ...f, ...updates } : f));
      safeWrite(DB_TABLES.FRAUD, next);
      return next.find((f) => f.id === id) || null;
    },
  },

  // ==================== MESSAGES / INTERNAL COMMS TABLE ====================
  messages: {
    getAll: () => safeParse(DB_TABLES.MESSAGES, INITIAL_MESSAGES),
    saveAll: (messagesList) => safeWrite(DB_TABLES.MESSAGES, messagesList),
    insert: (newMessage) => {
      const all = db.messages.getAll();
      const next = [...all, newMessage];
      safeWrite(DB_TABLES.MESSAGES, next);
      return newMessage;
    },
    markAsRead: (conversationKey, currentUserId) => {
      if (!currentUserId) return;
      const all = db.messages.getAll();
      let changed = false;
      const next = all.map((m) => {
        const isMatch = m.channelId === conversationKey || 
          (m.recipientId === currentUserId && m.senderId === conversationKey) ||
          (m.senderId === currentUserId && m.recipientId === conversationKey);
        
        if (isMatch) {
          const readBy = m.readBy || [];
          if (!readBy.includes(currentUserId)) {
            changed = true;
            return { ...m, readBy: [...readBy, currentUserId] };
          }
        }
        return m;
      });
      if (changed) {
        safeWrite(DB_TABLES.MESSAGES, next);
      }
      return next;
    },
  },

  // ==================== CHANNELS TABLE ====================
  channels: {
    getAll: () => safeParse(DB_TABLES.CHANNELS, INITIAL_CHANNELS),
    saveAll: (channelsList) => safeWrite(DB_TABLES.CHANNELS, channelsList),
    insert: (newChannel) => {
      const all = db.channels.getAll();
      const next = [...all, newChannel];
      safeWrite(DB_TABLES.CHANNELS, next);
      return newChannel;
    },
  },

  // ==================== SIMULATION STATE ====================
  simulation: {
    isActive: () => localStorage.getItem(DB_TABLES.SIMULATION) === 'true',
    setActive: (isActive) => localStorage.setItem(DB_TABLES.SIMULATION, String(isActive)),
  },

  // ==================== DATABASE METRICS & DIAGNOSTICS ====================
  getStats: () => {
    const risks = db.risks.getAll();
    const users = db.users.getAll();
    const fraud = db.fraud.getAll();
    const messages = db.messages.getAll();
    const isSim = db.simulation.isActive();

    // Approximate storage footprint in bytes
    let totalBytes = 0;
    Object.values(DB_TABLES).forEach((k) => {
      const item = localStorage.getItem(k);
      if (item) totalBytes += item.length * 2; // UTF-16 approx
    });

    const sizeKB = (totalBytes / 1024).toFixed(1);

    return {
      totalRisks: risks.length,
      publishedRisks: risks.filter((r) => r.status === 'published').length,
      pendingRisks: risks.filter((r) => r.status === 'pending_review' || r.status === 'under_review').length,
      totalUsers: users.length,
      totalFraudRecords: fraud.length,
      totalMessages: messages.length,
      isSimulationActive: isSim,
      storageSizeKB: `${sizeKB} KB`,
      storageEngine: 'HTML5 Web Storage (localStorage)',
      lastBackupDate: new Date().toLocaleDateString(),
    };
  },

  // ==================== EXPORT FULL DB DUMP ====================
  exportBackupJSON: () => {
    const dump = {
      _meta: {
        database: 'EagleEyeERRMS_LocalStorageDB',
        version: '1.0',
        exportedAt: new Date().toISOString(),
      },
      users: db.users.getAll(),
      risks: db.risks.getAll(),
      fraud: db.fraud.getAll(),
      messages: db.messages.getAll(),
      channels: db.channels.getAll(),
      simulationActive: db.simulation.isActive(),
    };
    return JSON.stringify(dump, null, 2);
  },

  // ==================== IMPORT / RESTORE DB DUMP ====================
  importBackupJSON: (jsonString) => {
    try {
      const data = JSON.parse(jsonString);
      if (!data.users || !data.risks) {
        throw new Error('Invalid database format. Missing users or risks tables.');
      }
      db.users.saveAll(data.users);
      db.risks.saveAll(data.risks);
      if (data.fraud) db.fraud.saveAll(data.fraud);
      if (data.messages) db.messages.saveAll(data.messages);
      if (data.channels) db.channels.saveAll(data.channels);
      if (data.simulationActive !== undefined) db.simulation.setActive(data.simulationActive);
      return { success: true, count: data.risks.length };
    } catch (e) {
      console.error('Failed to import database dump:', e);
      return { success: false, error: e.message };
    }
  },

  // ==================== RESET DATABASE ====================
  resetToDefault: () => {
    db.users.saveAll(INITIAL_USERS);
    db.risks.saveAll(INITIAL_RISKS);
    db.fraud.saveAll(INITIAL_FRAUD_RECORDS);
    db.messages.saveAll(INITIAL_MESSAGES);
    db.channels.saveAll(INITIAL_CHANNELS);
    db.simulation.setActive(false);
    db.session.setCurrentUser(INITIAL_USERS[0]); // Dr. Marcus Vance
    return true;
  },

  // ==================== LOAD 500 SIMULATED RISKS DATABASE ====================
  loadSimulationDatabase: () => {
    const simUsers = generate50Users();
    const simRisks = generate300Risks(simUsers);
    const simFraud = generateExpandedFraudRecords();

    db.users.saveAll(simUsers);
    db.risks.saveAll(simRisks);
    db.fraud.saveAll(simFraud);
    db.simulation.setActive(true);
    return { users: simUsers, risks: simRisks, fraud: simFraud };
  },
};
