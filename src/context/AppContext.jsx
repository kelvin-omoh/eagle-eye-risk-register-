import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { INITIAL_USERS, INITIAL_RISKS, INITIAL_FRAUD_RECORDS, INITIAL_KRIS, STAFF_TYPES, calculateRiskLevel } from '../data/mockData';
import { INITIAL_CHANNELS, INITIAL_MESSAGES } from '../data/mockMessages';
import { generate50Users, generate300Risks, generateExpandedFraudRecords } from '../data/simulationGenerator';
import { db, DB_TABLES } from '../services/db';

const AppContext = createContext();
const DEFAULT_COMPANY_CODE = '2020';
const LEGACY_SEEDED_CODE = 'EAGLE-EYE-2026';
const AUTH_LOCKOUT_KEY = 'eagle_eye_auth_lockout';
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;

function readAuthLockoutState() {
  try {
    const raw = sessionStorage.getItem(AUTH_LOCKOUT_KEY);
    if (!raw) return { attempts: 0, lockoutUntil: null };
    const parsed = JSON.parse(raw);
    const lockoutUntil = parsed?.lockoutUntil && parsed.lockoutUntil > Date.now() ? parsed.lockoutUntil : null;
    const attempts = lockoutUntil ? parsed.attempts || LOCKOUT_MAX_ATTEMPTS : (parsed?.lockoutUntil ? 0 : parsed?.attempts || 0);
    return { attempts, lockoutUntil };
  } catch {
    return { attempts: 0, lockoutUntil: null };
  }
}

function writeAuthLockoutState(state) {
  try {
    sessionStorage.setItem(AUTH_LOCKOUT_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

async function loadFirebaseServices() {
  const [firebase, auth, firestore] = await Promise.all([
    import('../services/firebase'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);

  return {
    firebaseAuth: firebase.firebaseAuth,
    firestore: firebase.firestore,
    createUserWithEmailAndPassword: auth.createUserWithEmailAndPassword,
    deleteUser: auth.deleteUser,
    onAuthStateChanged: auth.onAuthStateChanged,
    signInWithEmailAndPassword: auth.signInWithEmailAndPassword,
    signOut: auth.signOut,
    collection: firestore.collection,
    doc: firestore.doc,
    getDoc: firestore.getDoc,
    getDocs: firestore.getDocs,
    onSnapshot: firestore.onSnapshot,
    serverTimestamp: firestore.serverTimestamp,
    setDoc: firestore.setDoc,
  };
}

// Helper to safely persist any document to Cloud Firestore in the background
async function syncDocToFirestore(collectionName, docId, data, onError) {
  if (!collectionName || !docId) return false;
  try {
    const firebase = await loadFirebaseServices();
    await firebase.setDoc(
      firebase.doc(firebase.firestore, collectionName, String(docId)),
      { ...data, updatedAt: firebase.serverTimestamp() },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn(`[Firestore Sync] ${collectionName}/${docId}:`, err?.message || err);
    if (onError) onError(err);
    return false;
  }
}

function getFirebaseErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'An account with this email address already exists.',
    'auth/invalid-credential': 'The email or password is incorrect.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/operation-not-allowed': 'Email and password sign-in is disabled in Firebase Authentication.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/user-disabled': 'This account has been disabled. Contact your administrator.',
    'auth/user-not-found': 'No Firebase account was found with this email address.',
    'auth/weak-password': 'Password must be at least 6 characters long.',
    'auth/wrong-password': 'The email or password is incorrect.',
    'permission-denied': 'Firebase rejected the profile request. Check the Cloud Firestore security rules.',
    'unavailable': 'Firebase is temporarily unavailable. Check your connection and try again.',
  };

  return messages[error?.code] || error?.message || 'Firebase request failed. Please try again.';
}

export function AppProvider({ children }) {
  // Load or initialize users table from LocalStorage DB
  const [users, setUsers] = useState(() => db.users.getAll());

  // Current logged in user session (persists in LocalStorage DB)
  const [currentUser, setCurrentUser] = useState(() => db.session.getCurrentUser());

  // Risks table from LocalStorage DB
  const [risks, setRisks] = useState(() => db.risks.getAll());

  // Fraud register table from LocalStorage DB
  const [fraudRecords, setFraudRecords] = useState(() => db.fraud.getAll());

  // Messages & Internal Comms table from LocalStorage DB
  const [messages, setMessages] = useState(() => db.messages.getAll());
  const [channels, setChannels] = useState(() => db.channels.getAll());

  // Enterprise Simulation Mode state from LocalStorage UI cache
  const [isSimulationActive, setIsSimulationActive] = useState(() => db.simulation.isActive());

  // Live Firebase connection status
  const [firebaseStatus, setFirebaseStatus] = useState('connecting'); // 'connecting' | 'connected' | 'unconfigured' | 'error'
  const [firebaseError, setFirebaseError] = useState(null);

  // Organization Company Code (synced from Firestore settings/security) & Auth Lockout State
  const [companyCode, setCompanyCode] = useState(null);
  const [companyCodeMeta, setCompanyCodeMeta] = useState({ updatedBy: null, updatedAt: null });
  const initialLockout = useMemo(() => readAuthLockoutState(), []);
  const [failedLoginAttempts, setFailedLoginAttempts] = useState(initialLockout.attempts);
  const [loginLockoutUntil, setLoginLockoutUntil] = useState(initialLockout.lockoutUntil);
  const persistSessionRef = useRef(true);

  const [toast, setToast] = useState(null);

  // Sync state mutations to LocalStorage DB tables
  useEffect(() => {
    db.users.saveAll(users);
  }, [users]);

  useEffect(() => {
    if (!currentUser || persistSessionRef.current) {
      db.session.setCurrentUser(currentUser);
    } else {
      db.session.clear();
    }
  }, [currentUser]);

  useEffect(() => {
    db.risks.saveAll(risks);
  }, [risks]);

  useEffect(() => {
    db.fraud.saveAll(fraudRecords);
  }, [fraudRecords]);

  useEffect(() => {
    db.messages.saveAll(messages);
  }, [messages]);

  useEffect(() => {
    db.channels.saveAll(channels);
  }, [channels]);

  useEffect(() => {
    db.simulation.setActive(isSimulationActive);
  }, [isSimulationActive]);

  // Real-time Cloud Firestore synchronization for all enterprise collections
  useEffect(() => {
    let unsubscribes = [];
    let cancelled = false;

    async function initFirestoreSync() {
      try {
        const firebase = await loadFirebaseServices();
        if (cancelled) return;

        setFirebaseStatus('connected');
        setFirebaseError(null);

        // Restore active Firebase Auth session if signed in
        const unsubAuth = firebase.onAuthStateChanged(firebase.firebaseAuth, async (authUser) => {
          if (!authUser || cancelled) return;
          try {
            const snap = await firebase.getDoc(firebase.doc(firebase.firestore, 'users', authUser.uid));
            if (snap.exists() && !cancelled) {
              const profile = snap.data();
              const restored = {
                ...profile,
                id: profile.id || authUser.uid,
                firebaseUid: authUser.uid,
                email: profile.email || authUser.email,
                role: profile.role || STAFF_TYPES.GENERAL_STAFF,
                canReviewAndPublish: Boolean(profile.canReviewAndPublish),
                canManagePermissions: Boolean(profile.canManagePermissions),
                delegatedBy: profile.delegatedBy || null,
                dismissedNotifs: profile.dismissedNotifs || [],
              };
              setCurrentUser(restored);
            }
          } catch (err) {
            console.warn('[Firebase Auth Restore]:', err?.message || err);
          }
        });
        unsubscribes.push(unsubAuth);

        // 1. Sync Risks collection
        const risksCol = firebase.collection(firebase.firestore, 'risks');
        const unsubRisks = firebase.onSnapshot(risksCol, (snapshot) => {
          if (snapshot.empty) {
            // Seed baseline risks into Firestore if empty
            INITIAL_RISKS.forEach((r) => syncDocToFirestore('risks', r.id, r));
            return;
          }
          const cloudRisks = snapshot.docs
            .map((d) => ({ ...d.data(), id: d.data().id || d.id }))
            .sort((a, b) => (b.dateIdentified || '').localeCompare(a.dateIdentified || ''));
          setRisks(cloudRisks);
        }, (err) => {
          console.warn('[Firestore] risks listener:', err?.message);
          setFirebaseStatus('error');
          setFirebaseError(getFirebaseErrorMessage(err));
        });
        unsubscribes.push(unsubRisks);

        // 2. Sync Messages collection
        const msgsCol = firebase.collection(firebase.firestore, 'messages');
        const unsubMsgs = firebase.onSnapshot(msgsCol, (snapshot) => {
          if (snapshot.empty) {
            INITIAL_MESSAGES.forEach((m) => syncDocToFirestore('messages', m.id, m));
            return;
          }
          const cloudMsgs = snapshot.docs
            .map((d) => ({ ...d.data(), id: d.data().id || d.id }))
            .sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
          setMessages(cloudMsgs);
        }, (err) => console.warn('[Firestore] messages listener:', err?.message));
        unsubscribes.push(unsubMsgs);

        // 3. Sync Channels collection
        const channelsCol = firebase.collection(firebase.firestore, 'channels');
        const unsubChannels = firebase.onSnapshot(channelsCol, (snapshot) => {
          if (snapshot.empty) {
            INITIAL_CHANNELS.forEach((c) => syncDocToFirestore('channels', c.id, c));
            return;
          }
          const cloudChannels = snapshot.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id }));
          setChannels(cloudChannels);
        }, (err) => console.warn('[Firestore] channels listener:', err?.message));
        unsubscribes.push(unsubChannels);

        // 4. Sync Fraud Register collection
        const fraudCol = firebase.collection(firebase.firestore, 'fraud');
        const unsubFraud = firebase.onSnapshot(fraudCol, (snapshot) => {
          if (snapshot.empty) {
            INITIAL_FRAUD_RECORDS.forEach((f) => syncDocToFirestore('fraud', f.id, f));
            return;
          }
          const cloudFraud = snapshot.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id }));
          setFraudRecords(cloudFraud);
        }, (err) => console.warn('[Firestore] fraud listener:', err?.message));
        unsubscribes.push(unsubFraud);

        // 5. Sync Users collection (seed baseline directory if empty & merge all registered users)
        const usersCol = firebase.collection(firebase.firestore, 'users');
        const unsubUsers = firebase.onSnapshot(usersCol, (snapshot) => {
          if (snapshot.empty) {
            INITIAL_USERS.forEach((u) => syncDocToFirestore('users', u.id, u));
            return;
          }
          const cloudUsers = snapshot.docs.map((d) => {
            const data = d.data() || {};
            const resolvedName =
              data.name ||
              data.displayName ||
              data.fullName ||
              (data.email ? data.email.split('@')[0] : 'Staff Member');
            return {
              ...data,
              id: data.id || data.uid || d.id,
              firebaseUid: data.firebaseUid || data.uid || d.id,
              name: resolvedName,
              role: data.role || STAFF_TYPES.GENERAL_STAFF,
              staffId: data.staffId || `EE-STF-${d.id.slice(-6).toUpperCase()}`,
              avatar: data.avatar || resolvedName.slice(0, 2).toUpperCase(),
            };
          });

          setUsers((prev) => {
            const byEmail = new Map();
            prev.forEach((u) => byEmail.set((u.email || u.id).toLowerCase(), u));
            cloudUsers.forEach((cu) => {
              const key = (cu.email || cu.id).toLowerCase();
              const existing = byEmail.get(key) || {};
              byEmail.set(key, { ...existing, ...cu });
            });
            return Array.from(byEmail.values());
          });

          // Keep active session synchronized if cloud profile updated (e.g. delegation or profile photo)
          setCurrentUser((curr) => {
            if (!curr) return curr;
            const match = cloudUsers.find(
              (cu) =>
                (curr.firebaseUid && cu.firebaseUid === curr.firebaseUid) ||
                cu.id === curr.id ||
                (curr.email && cu.email && cu.email.toLowerCase() === curr.email.toLowerCase())
            );
            return match ? { ...curr, ...match } : curr;
          });
        }, (err) => {
          console.warn('[Firestore] users listener:', err?.message);
          setFirebaseStatus('error');
          setFirebaseError(getFirebaseErrorMessage(err));
        });
        unsubscribes.push(unsubUsers);

        // 6. Sync Organization Security Settings (Company Code)
        const securityDocRef = firebase.doc(firebase.firestore, 'settings', 'security');
        const unsubSecurity = firebase.onSnapshot(securityDocRef, (snap) => {
          const existingData = snap.exists() ? snap.data() || {} : null;
          const isLegacySeed =
            existingData &&
            existingData.companyCode === LEGACY_SEEDED_CODE &&
            existingData.updatedBy === 'System Initialization';

          if (!snap.exists() || isLegacySeed) {
            firebase.setDoc(
              securityDocRef,
              {
                companyCode: DEFAULT_COMPANY_CODE,
                updatedBy: 'System Initialization',
                updatedAt: firebase.serverTimestamp(),
              },
              { merge: true }
            ).catch((seedErr) => {
              console.warn('[Firestore] security seed error:', seedErr?.message);
            });
            setCompanyCode(DEFAULT_COMPANY_CODE);
            setCompanyCodeMeta({ updatedBy: 'System Initialization', updatedAt: null });
            return;
          }
          const resolvedCode = String(existingData.companyCode || DEFAULT_COMPANY_CODE).trim().toUpperCase();
          setCompanyCode(resolvedCode);
          setCompanyCodeMeta({
            updatedBy: existingData.updatedBy || 'Security Admin',
            updatedAt: existingData.updatedAt?.toDate?.()?.toISOString?.() || null,
          });
        }, (err) => {
          console.warn('[Firestore] settings/security listener:', err?.message);
        });
        unsubscribes.push(unsubSecurity);
      } catch (err) {
        console.warn('[Firestore Sync] Running in local fallback mode:', err?.message || err);
        setFirebaseStatus('unconfigured');
        setFirebaseError(err?.message || 'Firebase configuration missing.');
      }
    }

    initFirestoreSync();

    return () => {
      cancelled = true;
      unsubscribes.forEach((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
    };
  }, []);

  // Computed unread messages count for current logged-in user
  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return messages.filter((m) => {
      if (m.senderId === currentUser.id) return false;
      const isRecipient = m.recipientId === currentUser.id;
      const isChannel = Boolean(m.channelId);
      if (!isRecipient && !isChannel) return false;
      return !m.readBy?.includes(currentUser.id);
    }).length;
  }, [messages, currentUser]);

  // Send a new message (Channel or Direct 1-on-1 Message)
  const sendMessage = ({ channelId = null, recipientId = null, content, riskRefId = null, riskSnippet = null }) => {
    if (!currentUser || !content?.trim()) return null;

    const newMsg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      channelId: channelId || null,
      recipientId: recipientId || null,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      senderAvatar: currentUser.avatar || currentUser.name.slice(0, 2).toUpperCase(),
      senderBranch: currentUser.branch || 'Head Office',
      content: content.trim(),
      timestamp: new Date().toISOString(),
      riskRefId: riskRefId || null,
      riskSnippet: riskSnippet || null,
      readBy: [currentUser.id],
    };

    setMessages((prev) => [...prev, newMsg]);
    syncDocToFirestore('messages', newMsg.id, newMsg);
    return newMsg;
  };

  // Create a new organization channel (Strictly restricted to Audit/Compliance Heads & delegated staff)
  const createChannel = ({ displayName, description, category = 'General', icon = 'Hash' }) => {
    if (!currentUser?.canReviewAndPublish) {
      showToast(
        'Access Denied: Only authorized Audit/Compliance personnel or delegated staff can create channels.',
        'error'
      );
      return null;
    }

    const cleanName = (displayName || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!cleanName) {
      showToast('Please enter a valid channel name.', 'error');
      return null;
    }

    if (channels.some((c) => c.name === cleanName)) {
      showToast(`Channel #${cleanName} already exists.`, 'error');
      return null;
    }

    const newChannel = {
      id: `channel-${cleanName}-${Date.now().toString(36)}`,
      name: cleanName,
      displayName: displayName.trim(),
      description: description?.trim() || `Enterprise collaboration channel created by ${currentUser.name}.`,
      isChannel: true,
      category,
      icon,
      createdBy: currentUser.name,
      createdById: currentUser.id,
      createdAt: new Date().toISOString(),
    };

    setChannels((prev) => [...prev, newChannel]);
    syncDocToFirestore('channels', newChannel.id, newChannel);
    showToast(`Channel #${cleanName} created and opened to all staff.`, 'success');
    return newChannel;
  };

  // Mark all messages in a conversation as read by the current user
  const markConversationAsRead = (conversationKey) => {
    if (!currentUser) return;
    setMessages((prev) => {
      let changed = false;
      const next = prev.map((m) => {
        const isMatch = m.channelId === conversationKey ||
          (m.recipientId === currentUser.id && m.senderId === conversationKey) ||
          (m.senderId === currentUser.id && m.recipientId === conversationKey);

        if (isMatch) {
          const readBy = m.readBy || [];
          if (!readBy.includes(currentUser.id)) {
            changed = true;
            const nextReadBy = [...readBy, currentUser.id];
            syncDocToFirestore('messages', m.id, { readBy: nextReadBy });
            return { ...m, readBy: nextReadBy };
          }
        }
        return m;
      });
      return changed ? next : prev;
    });
  };

  // Toast notification helper
  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Toggle Simulation on / off in LocalStorage DB
  const toggleSimulation = (forceState) => {
    const targetState = forceState !== undefined ? forceState : !isSimulationActive;

    if (targetState) {
      const data = db.loadSimulationDatabase();
      setUsers(data.users);
      setRisks(data.risks);
      setFraudRecords(data.fraud);
      setIsSimulationActive(true);

      // Keep current user or set to Lead Auditor
      const currentExists = data.users.find((u) => u.id === currentUser?.id);
      if (!currentExists && currentUser) {
        setCurrentUser(data.users[0]); // Dr. Marcus Vance
      }

      showToast('Demo data loaded successfully.', 'info');
    } else {
      db.resetToDefault();
      setUsers(INITIAL_USERS);
      setRisks(INITIAL_RISKS);
      setFraudRecords(INITIAL_FRAUD_RECORDS);
      setIsSimulationActive(false);
      showToast('Demo data removed.', 'info');
    }
  };

  // Switch / login user
  const loginUser = (userId) => {
    const target = users.find((u) => u.id === userId);
    if (target) {
      setCurrentUser(target);
      showToast(`Logged in as ${target.name} (${target.role})`, 'info');
    }
  };

  const recordFailedLoginAttempt = () => {
    const activeExpired = loginLockoutUntil && Date.now() >= loginLockoutUntil;
    const baseAttempts = activeExpired ? 0 : failedLoginAttempts;
    const nextAttempts = baseAttempts + 1;
    if (nextAttempts >= LOCKOUT_MAX_ATTEMPTS) {
      const until = Date.now() + LOCKOUT_DURATION_MS;
      setFailedLoginAttempts(nextAttempts);
      setLoginLockoutUntil(until);
      writeAuthLockoutState({ attempts: nextAttempts, lockoutUntil: until });
      return until;
    }
    setFailedLoginAttempts(nextAttempts);
    setLoginLockoutUntil(null);
    writeAuthLockoutState({ attempts: nextAttempts, lockoutUntil: null });
    return null;
  };

  const clearFailedLoginAttempts = () => {
    setFailedLoginAttempts(0);
    setLoginLockoutUntil(null);
    writeAuthLockoutState({ attempts: 0, lockoutUntil: null });
  };

  // Verify the entered Company Code live against Cloud Firestore settings/security
  const verifyCompanyCodeWithFirebase = async (inputCode) => {
    const normalizedInput = String(inputCode || '').trim().toUpperCase();
    if (!normalizedInput) {
      return { valid: false, error: 'Company Code is required to access Eagle Eye.' };
    }

    try {
      const firebase = await loadFirebaseServices();
      const securityRef = firebase.doc(firebase.firestore, 'settings', 'security');
      const snap = await firebase.getDoc(securityRef);

      let activeCode = DEFAULT_COMPANY_CODE;
      const existingData = snap.exists() ? snap.data() || {} : null;
      const isLegacySeed =
        existingData &&
        existingData.companyCode === LEGACY_SEEDED_CODE &&
        existingData.updatedBy === 'System Initialization';

      if (!snap.exists() || isLegacySeed) {
        await firebase.setDoc(
          securityRef,
          {
            companyCode: DEFAULT_COMPANY_CODE,
            updatedBy: 'System Initialization',
            updatedAt: firebase.serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        activeCode = String(existingData.companyCode || DEFAULT_COMPANY_CODE).trim().toUpperCase();
      }

      setCompanyCode(activeCode);
      if (normalizedInput !== activeCode) {
        return { valid: false, error: 'Invalid Company Code. Access denied.' };
      }

      return { valid: true, companyCode: activeCode };
    } catch (err) {
      console.warn('[Company Code Verification]:', err?.message || err);
      return {
        valid: false,
        error: 'Could not verify Company Code with Firebase. Ensure Firestore rules include settings/security and try again.',
      };
    }
  };

  // Update the organization Company Code stored in Cloud Firestore (Heads only)
  const updateCompanyCode = async (newCode) => {
    if (!currentUser?.canManagePermissions) {
      showToast('Unauthorized: Only Executive Audit or Compliance Heads can change the Company Code.', 'error');
      return { success: false, error: 'Unauthorized.' };
    }

    const cleaned = String(newCode || '').trim().toUpperCase();
    if (cleaned.length < 4 || !/^[A-Z0-9_-]+$/.test(cleaned)) {
      const msg = 'Company Code must be at least 4 characters (letters, numbers, hyphens, or underscores only).';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    try {
      const firebase = await loadFirebaseServices();
      await firebase.setDoc(
        firebase.doc(firebase.firestore, 'settings', 'security'),
        {
          companyCode: cleaned,
          updatedBy: currentUser.name,
          updatedAt: firebase.serverTimestamp(),
        },
        { merge: true }
      );
      setCompanyCode(cleaned);
      setCompanyCodeMeta({
        updatedBy: currentUser.name,
        updatedAt: new Date().toISOString(),
      });
      showToast(`Company Code updated to ${cleaned} in Cloud Firestore.`, 'success');
      return { success: true, companyCode: cleaned };
    } catch (err) {
      const msg = getFirebaseErrorMessage(err);
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  // Authenticate with Company Code, Email / Username / Staff ID, and Password
  const loginWithCredentials = async (identifier, password, inputCompanyCode, rememberMe = true) => {
    if (loginLockoutUntil && Date.now() < loginLockoutUntil) {
      const remaining = Math.ceil((loginLockoutUntil - Date.now()) / 1000);
      const msg = `Too many failed attempts. Please wait ${remaining}s before trying again.`;
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const codeCheck = await verifyCompanyCodeWithFirebase(inputCompanyCode);
    if (!codeCheck.valid) {
      recordFailedLoginAttempt();
      showToast(codeCheck.error, 'error');
      return { success: false, codeError: true, error: codeCheck.error };
    }

    if (!identifier || !identifier.trim()) {
      showToast('Please enter your work email, username, or staff ID.', 'error');
      return { success: false, error: 'Identifier is required.' };
    }

    if (!password || password.trim().length < 6) {
      showToast('Password must be at least 6 characters long.', 'error');
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }

    persistSessionRef.current = Boolean(rememberMe);
    const cleanId = identifier.trim().toLowerCase();

    // Match by email, staffId, username (prefix of email), or full name
    const matched = users.find((u) => {
      const email = (u.email || '').toLowerCase();
      const staffId = (u.staffId || '').toLowerCase();
      const name = (u.name || '').toLowerCase();
      const username = email.split('@')[0];

      return email === cleanId || 
             staffId === cleanId || 
             username === cleanId ||
             name === cleanId;
    });

    if (matched && !matched.firebaseUid) {
      const expectedPassword = matched.password || 'password123';
      if (password !== expectedPassword) {
        recordFailedLoginAttempt();
        const msg = 'Invalid credentials. Please verify your email/ID, password, and Company Code.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }

      clearFailedLoginAttempts();
      setCurrentUser(matched);
      showToast(`Welcome back, ${matched.name}! Authenticated as ${matched.role}.`, 'success');
      return { success: true, user: matched };
    }

    const email = matched?.email || (cleanId.includes('@') ? cleanId : '');
    if (!email) {
      recordFailedLoginAttempt();
      const msg = 'Invalid credentials. Please verify your email/ID, password, and Company Code.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    let credential;
    let firebase;
    try {
      firebase = await loadFirebaseServices();
      credential = await firebase.signInWithEmailAndPassword(firebase.firebaseAuth, email, password);
    } catch (error) {
      recordFailedLoginAttempt();
      const message = getFirebaseErrorMessage(error);
      showToast(message, 'error');
      return { success: false, error: message };
    }

    let profileSnapshot;
    try {
      profileSnapshot = await firebase.getDoc(firebase.doc(firebase.firestore, 'users', credential.user.uid));
    } catch (error) {
      const message = getFirebaseErrorMessage(error);
      try {
        await firebase.signOut(firebase.firebaseAuth);
      } catch (signOutError) {
        console.error('Failed to clear Firebase session after profile lookup failed:', signOutError);
      }
      showToast(message, 'error');
      return { success: false, error: message };
    }

    if (!profileSnapshot.exists()) {
      const message = 'Your Firebase account has no staff profile. Contact your administrator.';
      try {
        await firebase.signOut(firebase.firebaseAuth);
      } catch (error) {
        const signOutMessage = getFirebaseErrorMessage(error);
        showToast(`${message} ${signOutMessage}`, 'error');
        return { success: false, error: `${message} ${signOutMessage}` };
      }
      showToast(message, 'error');
      return { success: false, error: message };
    }

    const profile = profileSnapshot.data();
    const firebaseUser = {
      id: credential.user.uid,
      firebaseUid: credential.user.uid,
      name: profile.name || credential.user.displayName || 'Staff Member',
      email: credential.user.email || email,
      role: profile.role || STAFF_TYPES.GENERAL_STAFF,
      staffId: profile.staffId || `EE-STF-${credential.user.uid.slice(-6).toUpperCase()}`,
      department: profile.department || 'Branch Operations',
      branch: profile.branch || 'Head Office, Victoria Island',
      area: profile.area || 'Commercial Hub',
      canReviewAndPublish: Boolean(profile.canReviewAndPublish),
      canManagePermissions: Boolean(profile.canManagePermissions),
      delegatedBy: profile.delegatedBy || null,
      dismissedNotifs: profile.dismissedNotifs || [],
      avatar: profile.avatar || (profile.name || 'EE').slice(0, 2).toUpperCase(),
      profileImage: profile.profileImage || null,
      phone: profile.phone || '',
      extension: profile.extension || '',
      bio: profile.bio || '',
      createdAt: profile.createdAt?.toDate?.().toISOString() || null,
    };

    clearFailedLoginAttempts();
    setUsers((prev) => [
      ...prev.filter((user) => user.firebaseUid !== firebaseUser.firebaseUid),
      firebaseUser,
    ]);
    setCurrentUser(firebaseUser);
    showToast(`Welcome back, ${firebaseUser.name}!`, 'success');
    return { success: true, user: firebaseUser };
  };

  // Register a Firebase account and store its staff profile in Cloud Firestore (requires Firebase Company Code)
  const registerUser = async ({ name, email, password, role, department, branch, area, companyCode: inputCompanyCode }) => {
    const codeCheck = await verifyCompanyCodeWithFirebase(inputCompanyCode);
    if (!codeCheck.valid) {
      showToast(codeCheck.error, 'error');
      return { success: false, codeError: true, error: codeCheck.error };
    }

    const cleanName = (name || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      return { success: false, error: 'Full name, corporate email, and password are required.' };
    }

    if (password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters long.' };
    }

    const emailExists = users.some((u) => (u.email || '').toLowerCase() === cleanEmail);
    if (emailExists) {
      return { success: false, error: 'An account with this email address already exists.' };
    }

    const nameParts = cleanName.split(' ').filter(Boolean);
    const avatar =
      nameParts.length >= 2
        ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
        : cleanName.slice(0, 2).toUpperCase();

    const safeRole =
      role && role !== STAFF_TYPES.AUDITOR_HEAD && role !== STAFF_TYPES.COMPLIANCE_HEAD
        ? role
        : STAFF_TYPES.GENERAL_STAFF;

    let credential;
    let firebase;
    try {
      firebase = await loadFirebaseServices();
      credential = await firebase.createUserWithEmailAndPassword(firebase.firebaseAuth, cleanEmail, password);
    } catch (error) {
      return { success: false, error: getFirebaseErrorMessage(error) };
    }

    const staffId = `EE-STF-${credential.user.uid.slice(-6).toUpperCase()}`;
    const newUser = {
      id: credential.user.uid,
      uid: credential.user.uid,
      firebaseUid: credential.user.uid,
      name: cleanName,
      email: cleanEmail,
      role: safeRole,
      staffId,
      department: (department || 'Branch Operations').trim(),
      branch: (branch || 'Head Office, Victoria Island').trim(),
      area: (area || 'Commercial Hub').trim(),
      canReviewAndPublish: false,
      canManagePermissions: false,
      delegatedBy: null,
      dismissedNotifs: [],
      avatar,
      profileImage: null,
      createdAt: new Date().toISOString(),
    };

    try {
      await firebase.setDoc(firebase.doc(firebase.firestore, 'users', credential.user.uid), {
        id: credential.user.uid,
        uid: credential.user.uid,
        firebaseUid: credential.user.uid,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        staffId: newUser.staffId,
        department: newUser.department,
        branch: newUser.branch,
        area: newUser.area,
        canReviewAndPublish: false,
        canManagePermissions: false,
        delegatedBy: null,
        dismissedNotifs: [],
        avatar: newUser.avatar,
        profileImage: null,
        createdAt: firebase.serverTimestamp(),
        updatedAt: firebase.serverTimestamp(),
      });
    } catch (error) {
      const profileErrorMessage = getFirebaseErrorMessage(error);
      try {
        await firebase.deleteUser(credential.user);
      } catch (rollbackError) {
        console.error('Failed to remove Firebase auth account after profile creation failed:', rollbackError);
        return {
          success: false,
          error: `${profileErrorMessage} The authentication account was created but could not be rolled back; remove it from Firebase Authentication before retrying.`,
        };
      }
      return { success: false, error: profileErrorMessage };
    }

    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    showToast(`Account created! Welcome to Eagle Eye, ${newUser.name} (${newUser.staffId}).`, 'success');
    return { success: true, user: newUser };
  };

  const logout = async () => {
    if (currentUser?.firebaseUid) {
      try {
        const firebase = await loadFirebaseServices();
        await firebase.signOut(firebase.firebaseAuth);
      } catch (error) {
        const message = getFirebaseErrorMessage(error);
        showToast(message, 'error');
        return;
      }
    }

    setCurrentUser(null);
    db.session.clear();
    showToast('Signed out of ERRMS session. Please log in to continue.', 'info');
  };

  // Update logged-in user's personal profile details and uploaded photo
  const updateUserProfile = (updates) => {
    if (!currentUser) return false;

    const safeUpdates = {
      name: updates.name !== undefined ? updates.name.trim() || currentUser.name : currentUser.name,
      phone: updates.phone !== undefined ? updates.phone.trim() : currentUser.phone || '',
      bio: updates.bio !== undefined ? updates.bio.trim() : currentUser.bio || '',
      department: updates.department !== undefined ? updates.department.trim() || currentUser.department : currentUser.department,
      branch: updates.branch !== undefined ? updates.branch.trim() || currentUser.branch : currentUser.branch,
      area: updates.area !== undefined ? updates.area.trim() : currentUser.area || '',
      extension: updates.extension !== undefined ? updates.extension.trim() : currentUser.extension || '',
      profileImage: updates.profileImage !== undefined ? updates.profileImage : currentUser.profileImage || null,
    };

    const parts = safeUpdates.name.split(' ').filter(Boolean);
    safeUpdates.avatar =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : safeUpdates.name.slice(0, 2).toUpperCase();

    const updatedUser = { ...currentUser, ...safeUpdates };

    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updatedUser : u)));
    setCurrentUser(updatedUser);

    if (currentUser.firebaseUid) {
      loadFirebaseServices()
        .then((firebase) =>
          firebase.setDoc(
            firebase.doc(firebase.firestore, 'users', currentUser.firebaseUid),
            {
              name: updatedUser.name,
              department: updatedUser.department,
              branch: updatedUser.branch,
              area: updatedUser.area,
              phone: updatedUser.phone,
              extension: updatedUser.extension,
              bio: updatedUser.bio,
              avatar: updatedUser.avatar,
              profileImage: updatedUser.profileImage,
              updatedAt: firebase.serverTimestamp(),
            },
            { merge: true }
          )
        )
        .then(() => showToast('Profile details and photo saved.', 'success'))
        .catch((error) => {
          console.error('Failed to sync staff profile to Cloud Firestore:', error);
          showToast(
            `Profile saved locally, but Firebase sync failed: ${getFirebaseErrorMessage(error)}`,
            'error'
          );
        });
    } else {
      showToast('Profile details and photo saved.', 'success');
    }

    return true;
  };

  // Permission delegation:
  // Auditor Head can delegate review/publish rights to another Auditor
  // Compliance Head can delegate review/publish rights to another Compliance officer or Auditor
  const delegatePermission = (targetUserId, grantPermission) => {
    if (!currentUser?.canManagePermissions) {
      showToast('Permission denied. Only Auditor Head or Compliance Head can manage delegation.', 'error');
      return false;
    }

    const targetUser = users.find((u) => u.id === targetUserId);
    if (!targetUser) return false;

    // Check authority rules
    const isAuditorHead = currentUser.role === 'Auditor Head';
    const isComplianceHead = currentUser.role === 'Compliance Head';

    if (isAuditorHead && !targetUser.role.includes('Auditor')) {
      showToast('Auditor Head can only delegate publishing rights to members of the Audit team.', 'error');
      return false;
    }

    if (isComplianceHead && !targetUser.role.includes('Compliance') && !targetUser.role.includes('Auditor')) {
      showToast('Compliance Head can only delegate to Compliance or Audit personnel.', 'error');
      return false;
    }

    const delegatedByVal = grantPermission
      ? `${currentUser.name} (${currentUser.role}) on ${new Date().toLocaleDateString()}`
      : null;

    const updatedUsers = users.map((u) => {
      if (u.id === targetUserId) {
        const updatedTarget = {
          ...u,
          canReviewAndPublish: grantPermission,
          delegatedBy: delegatedByVal,
        };
        syncDocToFirestore('users', u.firebaseUid || u.id, {
          canReviewAndPublish: grantPermission,
          delegatedBy: delegatedByVal,
        });
        return updatedTarget;
      }
      return u;
    });

    setUsers(updatedUsers);

    // If current logged in user happens to be the updated user, update currentUser state too
    if (currentUser.id === targetUserId) {
      setCurrentUser({
        ...currentUser,
        canReviewAndPublish: grantPermission,
        delegatedBy: grantPermission ? `${currentUser.name} on ${new Date().toLocaleDateString()}` : null,
      });
    }

    showToast(
      grantPermission
        ? `Review & Publishing authority granted to ${targetUser.name}.`
        : `Publishing authority revoked from ${targetUser.name}.`,
      'success'
    );
    return true;
  };

  // Submit a new risk report (by staff)
  const submitNewRisk = (riskData) => {
    const maxNumericId = risks.reduce((max, r) => {
      const m = String(r.id || '').match(/(\d+)$/);
      const num = m ? parseInt(m[1], 10) : 0;
      return num > max ? num : max;
    }, 0);
    const newRefId = `ERRMS-2026-${String(maxNumericId + 1).padStart(3, '0')}`;
    const calculated = calculateRiskLevel(riskData.likelihood || 1, riskData.impact || 1);

    const newRisk = {
      id: newRefId,
      title: riskData.title,
      category: riskData.category,
      categoryId: riskData.categoryId,
      dateIdentified: riskData.dateIdentified || new Date().toISOString().split('T')[0],
      reportedBy: {
        id: currentUser.id,
        name: currentUser.name,
        staffId: currentUser.staffId,
        designation: currentUser.role,
        branch: currentUser.branch,
        department: currentUser.department,
        area: currentUser.area,
      },
      status: 'pending_review', // ALWAYS starts pending review
      isAnonymousToPublic: true,
      publishedAt: null,
      publishedBy: null,
      description: riskData.description,
      circumstances: riskData.circumstances,
      potentialConsequences: riskData.potentialConsequences,
      estimatedFinancialExposure: riskData.estimatedFinancialExposure || 'N/A',
      immediateActionTaken: riskData.immediateActionTaken,
      recommendedPreventiveMeasures: riskData.recommendedPreventiveMeasures,
      likelihood: riskData.likelihood || 1,
      impact: riskData.impact || 1,
      riskScore: calculated.score,
      riskLevel: calculated.level,
      assignedOwner: riskData.assignedOwner || 'Pending Review Assignment',
      ownerRole: riskData.ownerRole || null,
      escalationPath: calculated.action,
      mitigationPlan: null,
      evidence: riskData.evidence || [],
      auditLogs: [
        {
          timestamp: new Date().toLocaleString(),
          user: `${currentUser.name} (${currentUser.role})`,
          action: `Risk report submitted with reference ${newRefId}. Status: Pending Review.`,
        },
      ],
    };

    setRisks([newRisk, ...risks]);
    syncDocToFirestore('risks', newRisk.id, newRisk, (err) => {
      showToast(`Risk saved locally, but Firebase sync failed: ${getFirebaseErrorMessage(err)}`, 'error');
    });
    showToast(`Risk report ${newRefId} submitted successfully! Pending audit & compliance review.`, 'success');
    return newRisk;
  };

  // Edit an existing risk report:
  // Reporters have NO rights to edit submitted risks once confirmed.
  // ONLY authorized Auditors and Compliance Officers can view and edit.
  const updateRiskReport = (riskId, updatedData) => {
    const target = risks.find((r) => r.id === riskId);
    if (!target) {
      showToast('Risk record not found.', 'error');
      return false;
    }

    // STRICT CHECK: Reporters cannot edit submitted risks!
    if (!currentUser?.canReviewAndPublish) {
      showToast('Access Denied: Reporters cannot edit submitted risks. Once confirmed, only authorized Auditors and Compliance Officers can edit reports.', 'error');
      return false;
    }

    const calculated = calculateRiskLevel(
      updatedData.likelihood !== undefined ? updatedData.likelihood : target.likelihood,
      updatedData.impact !== undefined ? updatedData.impact : target.impact
    );

    const updatedRisks = risks.map((r) => {
      if (r.id === riskId) {
        const nextRisk = {
          ...r,
          ...updatedData,
          likelihood: updatedData.likelihood !== undefined ? updatedData.likelihood : r.likelihood,
          impact: updatedData.impact !== undefined ? updatedData.impact : r.impact,
          riskScore: calculated.score,
          riskLevel: calculated.level,
          auditLogs: [
            ...r.auditLogs,
            {
              timestamp: new Date().toLocaleString(),
              user: `${currentUser.name} (${currentUser.role})`,
              action: `Report updated. Modifications saved.`,
            },
          ],
        };
        syncDocToFirestore('risks', riskId, nextRisk);
        return nextRisk;
      }
      return r;
    });

    setRisks(updatedRisks);
    showToast(`Report ${riskId} updated successfully.`, 'success');
    return true;
  };

  // Publish a risk (Auditor Head, Compliance Head, or designated reviewer only)
  const publishRisk = (riskId, reviewUpdates = {}) => {
    if (!currentUser?.canReviewAndPublish) {
      showToast('Access Denied: Only Auditor Head, Compliance Head, or an authorized delegate can review and publish.', 'error');
      return false;
    }

    const target = risks.find((r) => r.id === riskId);
    if (!target) return false;

    const likelihood = reviewUpdates.likelihood !== undefined ? reviewUpdates.likelihood : target.likelihood;
    const impact = reviewUpdates.impact !== undefined ? reviewUpdates.impact : target.impact;
    const calculated = calculateRiskLevel(likelihood, impact);

    const updatedRisks = risks.map((r) => {
      if (r.id === riskId) {
        const published = {
          ...r,
          ...reviewUpdates,
          likelihood,
          impact,
          riskScore: calculated.score,
          riskLevel: calculated.level,
          status: 'published',
          isAnonymousToPublic: true,
          publishedAt: new Date().toISOString(),
          publishedBy: `${currentUser.name} (${currentUser.role})`,
          auditLogs: [
            ...(r.auditLogs || []),
            {
              timestamp: new Date().toLocaleString(),
              user: `${currentUser.name} (${currentUser.role})`,
              action: `Risk reviewed, assessed as ${calculated.level} (Score ${calculated.score}), and officially PUBLISHED to company-wide register. Submitter identity is masked anonymously to general staff and author editing is permanently locked.`,
            },
          ],
        };
        syncDocToFirestore('risks', riskId, published);
        return published;
      }
      return r;
    });

    setRisks(updatedRisks);
    showToast(
      `Risk ${riskId} is now officially PUBLISHED! It is now visible on the organization-wide dashboard anonymously, and staff editing is locked.`,
      'success'
    );
    return true;
  };

  // Add mitigation plan
  const updateMitigationPlan = (riskId, mitigationData) => {
    const updatedRisks = risks.map((r) => {
      if (r.id === riskId) {
        const nextRisk = {
          ...r,
          mitigationPlan: {
            ...r.mitigationPlan,
            ...mitigationData,
            updatedAt: new Date().toLocaleString(),
          },
          auditLogs: [
            ...r.auditLogs,
            {
              timestamp: new Date().toLocaleString(),
              user: `${currentUser.name} (${currentUser.role})`,
              action: `Mitigation action updated: "${mitigationData.action || 'Progress note added'}" - Status: ${mitigationData.status || 'Updated'}.`,
            },
          ],
        };
        syncDocToFirestore('risks', riskId, nextRisk);
        return nextRisk;
      }
      return r;
    });

    setRisks(updatedRisks);
    showToast(`Mitigation plan updated for ${riskId}.`, 'success');
  };

  // Persist dismissed notification risk IDs on the user profile & Firestore
  const dismissNotifications = (riskIds = []) => {
    if (!currentUser || !riskIds.length) return;
    const merged = [...new Set([...(currentUser.dismissedNotifs || []), ...riskIds])];
    const nextUser = { ...currentUser, dismissedNotifs: merged };
    setCurrentUser(nextUser);
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? nextUser : u)));
    syncDocToFirestore('users', currentUser.firebaseUid || currentUser.id, {
      dismissedNotifs: merged,
    });
  };

  // Reset to initial seed data helper
  const resetAllData = () => {
    db.resetToDefault();
    setUsers(INITIAL_USERS);
    setCurrentUser(INITIAL_USERS[0]);
    setRisks(INITIAL_RISKS);
    setFraudRecords(INITIAL_FRAUD_RECORDS);
    setMessages(INITIAL_MESSAGES);
    setChannels(INITIAL_CHANNELS);
    setIsSimulationActive(false);
    showToast('Data reset to the baseline dataset.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        db,
        users,
        currentUser,
        loginUser,
        loginWithCredentials,
        registerUser,
        logout,
        updateUserProfile,
        delegatePermission,
        risks,
        submitNewRisk,
        updateRiskReport,
        publishRisk,
        updateMitigationPlan,
        fraudRecords,
        messages,
        channels,
        createChannel,
        unreadMessagesCount,
        sendMessage,
        markConversationAsRead,
        dismissNotifications,
        toast,
        showToast,
        resetAllData,
        isSimulationActive,
        toggleSimulation,
        firebaseStatus,
        firebaseError,
        companyCode,
        companyCodeMeta,
        updateCompanyCode,
        loginLockoutUntil,
        failedLoginAttempts,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
