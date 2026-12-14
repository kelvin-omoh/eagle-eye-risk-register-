import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { INITIAL_USERS, INITIAL_RISKS, INITIAL_FRAUD_RECORDS, INITIAL_KRIS, STAFF_TYPES, calculateRiskLevel } from '../data/mockData';
import { INITIAL_CHANNELS, INITIAL_MESSAGES } from '../data/mockMessages';
import { generate50Users, generate300Risks, generateExpandedFraudRecords } from '../data/simulationGenerator';
import { db, DB_TABLES } from '../services/db';
import { canReviewRisks } from '../utils/accessControl';

const AppContext = createContext();
const DEFAULT_COMPANY_CODE = '2020';
const LEGACY_SEEDED_CODE = 'EAGLE-EYE-2026';
const AUTH_LOCKOUT_KEY = 'eagle_eye_auth_lockout';
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;
const HISTORICAL_SEED_CUTOFF_MS = new Date('2026-12-01T00:00:00Z').getTime();

export function getUserIdentifierSet(user) {
  if (!user) return [];
  return [...new Set([user.id, user.firebaseUid, user.uid].filter(Boolean).map(String))];
}

export function getUserNotificationCutoffMs(user) {
  if (!user) return HISTORICAL_SEED_CUTOFF_MS;
  const createdMs = user.createdAt ? new Date(user.createdAt).getTime() : NaN;
  if (!Number.isNaN(createdMs) && createdMs > HISTORICAL_SEED_CUTOFF_MS) {
    return createdMs;
  }
  return HISTORICAL_SEED_CUTOFF_MS;
}

export function isMessageUnreadForUser(msg, user) {
  if (!user || !msg) return false;
  const myIds = getUserIdentifierSet(user);
  if (myIds.length === 0) return false;

  // Never treat a user's own sent message as unread for them
  if (myIds.includes(String(msg.senderId))) return false;

  const isDirectToMe = !msg.channelId && Boolean(msg.recipientId) && myIds.includes(String(msg.recipientId));
  const isChannelMsg = Boolean(msg.channelId);
  if (!isDirectToMe && !isChannelMsg) return false;

  // Ignore messages before this user joined (and static historical seed messages)
  const cutoffMs = getUserNotificationCutoffMs(user);
  const msgMs = msg.timestamp ? new Date(msg.timestamp).getTime() : 0;
  if (!msgMs || msgMs < cutoffMs) return false;

  const readBy = Array.isArray(msg.readBy) ? msg.readBy.map(String) : [];
  return !readBy.some((id) => myIds.includes(id));
}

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
    query: firestore.query,
    serverTimestamp: firestore.serverTimestamp,
    setDoc: firestore.setDoc,
    where: firestore.where,
  };
}

// Helper to safely persist any document to Cloud Firestore in the background
async function syncDocToFirestore(collectionName, docId, data, onError) {
  if (!collectionName || !docId) return false;
  try {
    const firebase = await loadFirebaseServices();
    if (!firebase.firebaseAuth.currentUser) {
      const error = new Error('No active Firebase account is signed in.');
      error.code = 'auth/no-current-user';
      if (onError) onError(error);
      return false;
    }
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
    'auth/invalid-credential': 'Incorrect email or password. Please check your details and try again.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/no-current-user': 'No active Firebase account is signed in. Sign in with your staff account and try again.',
    'auth/operation-not-allowed': 'Sign-in is currently unavailable. Please contact your administrator.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/user-disabled': 'This account has been disabled. Please contact your administrator.',
    'auth/user-not-found': 'No account was found with this email address.',
    'auth/weak-password': 'Password must be at least 6 characters long.',
    'auth/wrong-password': 'Incorrect email or password. Please check your details and try again.',
    'auth/network-request-failed': 'Network connection interrupted. Please check your internet connection and try again.',
    'permission-denied': 'You do not have access to complete this action. Please contact your administrator.',
    'unavailable': 'Service is temporarily unavailable. Please check your connection and try again.',
  };

  return messages[error?.code] || 'Unable to complete your request right now. Please try again.';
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
  const [headAllowlist, setHeadAllowlist] = useState({
    emails: [],
    uids: [],
    updatedBy: null,
    updatedAt: null,
  });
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
    let authSessionUnsubscribes = [];
    let authSessionVersion = 0;
    let authPermissionSignature = null;
    let hasAuthenticatedSession = false;
    let riskListenerRetries = 0;
    let cancelled = false;

    const stopAuthSessionListeners = () => {
      authSessionVersion += 1;
      authSessionUnsubscribes.forEach((unsubscribe) => unsubscribe());
      authSessionUnsubscribes = [];
    };

    async function initFirestoreSync() {
      try {
        const firebase = await loadFirebaseServices();
        if (cancelled) return;
        setFirebaseStatus('connected');
        setFirebaseError(null);

        const applyCloudUsersSnapshot = (snapshot, activeAuthUser = null) => {
          const cloudUsers = snapshot.docs.map((docSnapshot) => {
            const data = docSnapshot.data() || {};
            const resolvedEmail = (data.email || '').trim().toLowerCase();
            const resolvedName =
              data.name ||
              data.displayName ||
              data.fullName ||
              (resolvedEmail ? resolvedEmail.split('@')[0] : 'Staff Member');
            const resolvedCreatedAt =
              data.createdAt?.toDate?.()?.toISOString?.() ||
              (typeof data.createdAt === 'string' ? data.createdAt : null);
            const resolvedUpdatedAt =
              data.updatedAt?.toDate?.()?.toISOString?.() ||
              (typeof data.updatedAt === 'string' ? data.updatedAt : null);

            return {
              ...data,
              id: data.id || docSnapshot.id,
              uid: data.uid || docSnapshot.id,
              firebaseUid: docSnapshot.id,
              name: resolvedName,
              email: resolvedEmail || data.email || '',
              role: data.role || STAFF_TYPES.GENERAL_STAFF,
              department: data.department || 'Branch Operations',
              branch: data.branch || 'Head Office, Victoria Island',
              area: data.area || '',
              region: data.region || '',
              phone: data.phone || '',
              extension: data.extension || '',
              bio: data.bio || '',
              canReviewAndPublish: Boolean(data.canReviewAndPublish),
              canManagePermissions: Boolean(data.canManagePermissions),
              canAccessFraudRegister: Boolean(data.canAccessFraudRegister),
              delegatedBy: data.delegatedBy || null,
              dismissedNotifs: Array.isArray(data.dismissedNotifs) ? data.dismissedNotifs : [],
              notifications: Array.isArray(data.notifications) ? data.notifications : [],
              staffId: data.staffId || `EE-STF-${docSnapshot.id.slice(-6).toUpperCase()}`,
              avatar: data.avatar || resolvedName.slice(0, 2).toUpperCase(),
              profileImage: data.profileImage || null,
              createdAt: resolvedCreatedAt,
              updatedAt: resolvedUpdatedAt,
            };
          });

          setUsers((prev) => {
            const byKey = new Map();
            const getUserKey = (u) => {
              const emailKey = (u?.email || '').trim().toLowerCase();
              if (emailKey) return `email:${emailKey}`;
              const uidKey = String(u?.firebaseUid || u?.uid || u?.id || '').trim();
              return uidKey ? `id:${uidKey}` : '';
            };

            prev.forEach((user) => {
              const key = getUserKey(user);
              if (key) {
                byKey.set(key, user);
              }
            });

            cloudUsers.forEach((cloudUser) => {
              const emailKey = (cloudUser.email || '').trim().toLowerCase();
              const uidKey = String(cloudUser.firebaseUid || cloudUser.uid || cloudUser.id || '').trim();
              const existingByEmail = emailKey ? byKey.get(`email:${emailKey}`) : null;
              const existingById = uidKey ? byKey.get(`id:${uidKey}`) : null;
              const existing = existingByEmail || existingById || {};

              if (emailKey && uidKey && byKey.has(`id:${uidKey}`) && `email:${emailKey}` !== `id:${uidKey}`) {
                byKey.delete(`id:${uidKey}`);
              }

              const mergedUser = {
                ...existing,
                ...cloudUser,
                id: existing.firebaseUid || cloudUser.firebaseUid || cloudUser.id || existing.id,
                firebaseUid: cloudUser.firebaseUid || existing.firebaseUid || null,
              };

              const targetKey = emailKey ? `email:${emailKey}` : `id:${uidKey}`;
              if (targetKey) {
                byKey.set(targetKey, mergedUser);
              }
            });

            return Array.from(byKey.values());
          });

          if (activeAuthUser) {
            const match = cloudUsers.find(
              (cloudUser) =>
                cloudUser.firebaseUid === activeAuthUser.uid ||
                (activeAuthUser.email &&
                  (cloudUser.email || '').toLowerCase() === activeAuthUser.email.toLowerCase())
            );
            if (match) {
              const nextPermissionSignature = [
                match.role,
                Boolean(match.canReviewAndPublish),
                Boolean(match.canManagePermissions),
                Boolean(match.canAccessFraudRegister),
              ].join(':');
              if (nextPermissionSignature !== authPermissionSignature) {
                void syncAuthenticatedUser(activeAuthUser);
              }
              setCurrentUser((current) =>
                current
                  ? {
                      ...current,
                      ...match,
                      id: current.firebaseUid || match.firebaseUid || match.id,
                      firebaseUid: match.firebaseUid || current.firebaseUid || activeAuthUser.uid,
                    }
                  : current
              );
            }
          }
        };

        const syncAuthenticatedUser = async (authUser) => {
          stopAuthSessionListeners();
          if (!authUser || cancelled) {
            if (hasAuthenticatedSession) {
              setRisks([]);
              setFraudRecords([]);
              setMessages([]);
              setChannels([]);
            }
            hasAuthenticatedSession = false;
            authPermissionSignature = null;
            return;
          }
          const sessionVersion = authSessionVersion;

          try {
            const snap = await firebase.getDoc(firebase.doc(firebase.firestore, 'users', authUser.uid));
            if (cancelled || sessionVersion !== authSessionVersion) return;
            if (!snap.exists()) {
              const profileRef = firebase.doc(firebase.firestore, 'users', authUser.uid);
              let unsubscribeProfile = () => {};
              unsubscribeProfile = firebase.onSnapshot(
                profileRef,
                (profileSnapshot) => {
                  if (!profileSnapshot.exists()) return;
                  unsubscribeProfile();
                  if (sessionVersion === authSessionVersion) {
                    void syncAuthenticatedUser(authUser);
                  }
                },
                (err) => {
                  console.warn('[Firebase Auth Restore]:', err?.message || err);
                  setFirebaseStatus('error');
                  setFirebaseError(getFirebaseErrorMessage(err));
                }
              );
              authSessionUnsubscribes.push(unsubscribeProfile);
              return;
            }

            const profile = snap.data();
            const restored = {
              ...profile,
              id: authUser.uid,
              firebaseUid: authUser.uid,
              email: profile.email || authUser.email,
              role: profile.role || STAFF_TYPES.GENERAL_STAFF,
              canReviewAndPublish: Boolean(profile.canReviewAndPublish),
              canManagePermissions: Boolean(profile.canManagePermissions),
              canAccessFraudRegister: Boolean(profile.canAccessFraudRegister),
              delegatedBy: profile.delegatedBy || null,
              dismissedNotifs: Array.isArray(profile.dismissedNotifs) ? profile.dismissedNotifs : [],
              notifications: Array.isArray(profile.notifications) ? profile.notifications : [],
            };
            authPermissionSignature = [
              restored.role,
              restored.canReviewAndPublish,
              restored.canManagePermissions,
              restored.canAccessFraudRegister,
            ].join(':');
            hasAuthenticatedSession = true;
            setCurrentUser(restored);
            setRisks([]);
            setFraudRecords([]);
            setFirebaseStatus('connected');
            setFirebaseError(null);

            const sessionUnsubscribes = [];
            const risksCol = firebase.collection(firebase.firestore, 'risks');
            const riskSnapshots = new Map();
            const updateRisks = (key, snapshot) => {
              riskSnapshots.set(
                key,
                snapshot.docs.map((docSnapshot) => ({
                  ...docSnapshot.data(),
                  id: docSnapshot.data().id || docSnapshot.id,
                }))
              );
              const byId = new Map();
              riskSnapshots.forEach((records) => records.forEach((risk) => byId.set(risk.id, risk)));
              const cloudRisks = Array.from(byId.values()).sort((a, b) =>
                (b.dateIdentified || '').localeCompare(a.dateIdentified || '')
              );
              setRisks(cloudRisks);
              riskListenerRetries = 0;
              setFirebaseStatus('connected');
              setFirebaseError(null);
            };
            // Right after a head unlock, the new listeners can race the permission write and get
            // denied once. Retry the whole session sync a couple of times before showing an error.
            const handleRiskListenerError = (label) => (err) => {
              console.warn(`[Firestore] risks listener (${label}):`, err?.code, err?.message);
              if (
                err?.code === 'permission-denied' &&
                riskListenerRetries < 2 &&
                !cancelled &&
                sessionVersion === authSessionVersion
              ) {
                riskListenerRetries += 1;
                const retryDelayMs = 1500 * riskListenerRetries;
                setTimeout(() => {
                  if (!cancelled && sessionVersion === authSessionVersion) {
                    void syncAuthenticatedUser(authUser);
                  }
                }, retryDelayMs);
                return;
              }
              setFirebaseStatus('error');
              setFirebaseError(
                `${getFirebaseErrorMessage(err)} [risks:${label}${err?.code ? ` · ${err.code}` : ''}]`
              );
            };

            if (canReviewRisks(profile)) {
              sessionUnsubscribes.push(
                firebase.onSnapshot(
                  risksCol,
                  (snapshot) => updateRisks('all', snapshot),
                  handleRiskListenerError('all')
                )
              );
            } else {
              const publishedRisksQuery = firebase.query(
                risksCol,
                firebase.where('status', '==', 'published')
              );
              const ownRisksQuery = firebase.query(
                risksCol,
                firebase.where('reportedBy.id', '==', authUser.uid)
              );
              const assignedRisksQuery = firebase.query(
                risksCol,
                firebase.where('assignedOwnerId', '==', authUser.uid),
                firebase.where('status', '==', 'published')
              );
              sessionUnsubscribes.push(
                firebase.onSnapshot(
                  publishedRisksQuery,
                  (snapshot) => updateRisks('published', snapshot),
                  handleRiskListenerError('published')
                ),
                firebase.onSnapshot(
                  ownRisksQuery,
                  (snapshot) => updateRisks('own', snapshot),
                  handleRiskListenerError('own')
                ),
                firebase.onSnapshot(
                  assignedRisksQuery,
                  (snapshot) => updateRisks('assigned', snapshot),
                  handleRiskListenerError('assigned')
                )
              );
            }

            const msgsCol = firebase.collection(firebase.firestore, 'messages');
            sessionUnsubscribes.push(
              firebase.onSnapshot(
                msgsCol,
                (snapshot) => {
                  const cloudMessages = snapshot.docs
                    .map((docSnapshot) => ({
                      ...docSnapshot.data(),
                      id: docSnapshot.data().id || docSnapshot.id,
                    }))
                    .sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
                  setMessages(cloudMessages);
                },
                (err) => console.warn('[Firestore] messages listener:', err?.message)
              )
            );

            const channelsCol = firebase.collection(firebase.firestore, 'channels');
            sessionUnsubscribes.push(
              firebase.onSnapshot(
                channelsCol,
                (snapshot) => {
                  setChannels(
                    snapshot.docs.map((docSnapshot) => ({
                      ...docSnapshot.data(),
                      id: docSnapshot.data().id || docSnapshot.id,
                    }))
                  );
                },
                (err) => console.warn('[Firestore] channels listener:', err?.message)
              )
            );

            if (profile.canAccessFraudRegister || profile.canManagePermissions) {
              const fraudCol = firebase.collection(firebase.firestore, 'fraud');
              sessionUnsubscribes.push(
                firebase.onSnapshot(
                  fraudCol,
                  (snapshot) => {
                    setFraudRecords(
                      snapshot.docs.map((docSnapshot) => ({
                        ...docSnapshot.data(),
                        id: docSnapshot.data().id || docSnapshot.id,
                      }))
                    );
                  },
                  (err) => console.warn('[Firestore] fraud listener:', err?.message)
                )
              );
            }

            const usersCol = firebase.collection(firebase.firestore, 'users');
            sessionUnsubscribes.push(
              firebase.onSnapshot(
                usersCol,
                (snapshot) => {
                  applyCloudUsersSnapshot(snapshot, authUser);
                },
                (err) => {
                  console.warn('[Firestore] users listener:', err?.code, err?.message);
                  setFirebaseStatus('error');
                  setFirebaseError(
                    `${getFirebaseErrorMessage(err)} [users${err?.code ? ` · ${err.code}` : ''}]`
                  );
                }
              )
            );

            const securityDocRef = firebase.doc(firebase.firestore, 'settings', 'security');
            sessionUnsubscribes.push(
              firebase.onSnapshot(
                securityDocRef,
                (securitySnapshot) => {
                  const existingData = securitySnapshot.exists() ? securitySnapshot.data() || {} : null;
                  if (!existingData) {
                    setCompanyCode(DEFAULT_COMPANY_CODE);
                    setCompanyCodeMeta({ updatedBy: null, updatedAt: null });
                    return;
                  }
                  const resolvedCode = String(existingData.companyCode || DEFAULT_COMPANY_CODE).trim().toUpperCase();
                  setCompanyCode(resolvedCode);
                  setCompanyCodeMeta({
                    updatedBy: existingData.updatedBy || 'Security Admin',
                    updatedAt: existingData.updatedAt?.toDate?.()?.toISOString?.() || null,
                  });
                },
                (err) => console.warn('[Firestore] settings/security listener:', err?.message)
              )
            );

            const allowlistDocRef = firebase.doc(firebase.firestore, 'settings', 'headAllowlist');
            sessionUnsubscribes.push(
              firebase.onSnapshot(
                allowlistDocRef,
                (allowlistSnapshot) => {
                  const data = allowlistSnapshot.exists() ? allowlistSnapshot.data() || {} : {};
                  const emails = Array.isArray(data.emails)
                    ? [...new Set(data.emails.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean))]
                    : [];
                  const uids = Array.isArray(data.uids)
                    ? [...new Set(data.uids.map((u) => String(u || '').trim()).filter(Boolean))]
                    : [];
                  setHeadAllowlist({
                    emails,
                    uids,
                    updatedBy: data.updatedBy || null,
                    updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || null,
                  });
                },
                (err) => console.warn('[Firestore] settings/headAllowlist listener:', err?.message)
              )
            );

            if (cancelled || sessionVersion !== authSessionVersion) {
              sessionUnsubscribes.forEach((unsubscribe) => unsubscribe());
              return;
            }
            authSessionUnsubscribes = sessionUnsubscribes;
          } catch (err) {
            if (sessionVersion !== authSessionVersion || cancelled) return;
            console.warn('[Firebase Auth Restore]:', err?.message || err);
            setFirebaseStatus('error');
            setFirebaseError(getFirebaseErrorMessage(err));
          }
        };

        const unsubAuth = firebase.onAuthStateChanged(firebase.firebaseAuth, (authUser) => {
          void syncAuthenticatedUser(authUser);
        });
        unsubscribes.push(unsubAuth);
      } catch (err) {
        console.warn('[Firestore Sync] Running in local fallback mode:', err?.message || err);
        setFirebaseStatus('unconfigured');
        setFirebaseError('Live synchronization is temporarily unavailable.');
      }
    }

    initFirestoreSync();

    return () => {
      cancelled = true;
      stopAuthSessionListeners();
      unsubscribes.forEach((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
    };
  }, []);

  // Computed unread messages count strictly scoped to the current logged-in user
  const unreadMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return messages.filter((m) => isMessageUnreadForUser(m, currentUser)).length;
  }, [messages, currentUser]);

  // Helper to deliver targeted notifications strictly to specific recipient users
  const pushNotificationsToUsers = (recipientPredicate, buildNotification) => {
    const nowIso = new Date().toISOString();
    setUsers((prevUsers) =>
      prevUsers.map((u) => {
        if (!recipientPredicate(u)) return u;
        const payload = typeof buildNotification === 'function' ? buildNotification(u) : buildNotification;
        if (!payload) return u;

        const newItem = {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowIso,
          read: false,
          ...payload,
        };
        const existing = Array.isArray(u.notifications) ? u.notifications : [];
        const nextNotifs = [newItem, ...existing].slice(0, 35);
        const updatedUser = { ...u, notifications: nextNotifs };

        syncDocToFirestore('users', u.firebaseUid || u.id, {
          notifications: nextNotifs,
        });

        setCurrentUser((curr) => {
          if (!curr) return curr;
          const currIds = getUserIdentifierSet(curr);
          const uIds = getUserIdentifierSet(u);
          if (currIds.some((id) => uIds.includes(id))) {
            return { ...curr, notifications: nextNotifs };
          }
          return curr;
        });

        return updatedUser;
      })
    );
  };

  // Mark a single personal notification as read for the current user only
  const markUserNotificationRead = (notifId) => {
    if (!currentUser || !notifId) return;
    const existing = Array.isArray(currentUser.notifications) ? currentUser.notifications : [];
    const nextNotifs = existing.map((n) => (n.id === notifId ? { ...n, read: true } : n));
    const myIds = getUserIdentifierSet(currentUser);
    const nextUser = { ...currentUser, notifications: nextNotifs };
    setCurrentUser(nextUser);
    setUsers((prev) =>
      prev.map((u) => (getUserIdentifierSet(u).some((id) => myIds.includes(id)) ? { ...u, notifications: nextNotifs } : u))
    );
    syncDocToFirestore('users', currentUser.firebaseUid || currentUser.id, {
      notifications: nextNotifs,
    });
  };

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
      readBy: getUserIdentifierSet(currentUser),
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

  // Mark all messages in a conversation as read strictly for the current user
  const markConversationAsRead = (conversationKey) => {
    if (!currentUser) return;
    const myIds = getUserIdentifierSet(currentUser);
    setMessages((prev) => {
      let changed = false;
      const next = prev.map((m) => {
        const isMatch =
          m.channelId === conversationKey ||
          (myIds.includes(String(m.recipientId)) && m.senderId === conversationKey) ||
          (myIds.includes(String(m.senderId)) && m.recipientId === conversationKey);

        if (isMatch) {
          const readBy = Array.isArray(m.readBy) ? m.readBy : [];
          if (!myIds.every((id) => readBy.includes(id))) {
            changed = true;
            const nextReadBy = [...new Set([...readBy, ...myIds])];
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

      if (snap.exists() && !isLegacySeed) {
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
        error: 'Unable to verify the Company Login Code right now. Please check your connection or contact your administrator.',
      };
    }
  };

  // Update the organization Company Code stored in Cloud Firestore (Admin only)
  const updateCompanyCode = async (newCode) => {
    if (!isAdminPanelAccount) {
      const msg = 'Unauthorized: Only the Admin account can change the Company Code.';
      showToast(msg, 'error');
      return { success: false, error: msg };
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
      showToast('Company Login Code updated successfully.', 'success');
      return { success: true, companyCode: cleaned };
    } catch (err) {
      const msg = getFirebaseErrorMessage(err);
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  // Verify Company Code to unlock Executive Head permissions for Auditor Head / Compliance Head accounts
  const verifyHeadAccessWithCompanyCode = async (inputCode) => {
    if (!currentUser) {
      return { success: false, error: 'Please sign in first.' };
    }

    const isEligibleHeadRole =
      currentUser.role === STAFF_TYPES.AUDITOR_HEAD ||
      currentUser.role === STAFF_TYPES.COMPLIANCE_HEAD;

    if (!isEligibleHeadRole) {
      const msg = 'Head verification is only available for Auditor Head and Compliance Head accounts.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const codeCheck = await verifyCompanyCodeWithFirebase(inputCode);
    if (!codeCheck.valid) {
      showToast(codeCheck.error, 'error');
      return { success: false, error: codeCheck.error };
    }

    const targetDocId = currentUser.firebaseUid || currentUser.uid || currentUser.id;
    try {
      const firebase = await loadFirebaseServices();
      const allowlistSnap = await firebase.getDoc(
        firebase.doc(firebase.firestore, 'settings', 'headAllowlist')
      );
      const allowlistData = allowlistSnap.exists() ? allowlistSnap.data() || {} : {};
      const allowedUids = Array.isArray(allowlistData.uids) ? allowlistData.uids : [];
      const allowedEmails = Array.isArray(allowlistData.emails)
        ? allowlistData.emails.map((e) => String(e || '').trim().toLowerCase())
        : [];
      const normalizedEmail = String(currentUser.email || '').trim().toLowerCase();

      // Accounts created before the allowlist requirement (2026-12-13T17:56:07Z)
      // can verify with the Company Code alone. Mirrors isLegacyHeadAccount() in firestore.rules.
      const ownProfileSnap = await firebase.getDoc(
        firebase.doc(firebase.firestore, 'users', targetDocId)
      );
      const rawCreatedAt = ownProfileSnap.exists() ? ownProfileSnap.data()?.createdAt : null;
      const createdAtMs =
        typeof rawCreatedAt?.toMillis === 'function'
          ? rawCreatedAt.toMillis()
          : typeof rawCreatedAt === 'string'
            ? Date.parse(rawCreatedAt)
            : NaN;
      const isLegacyHead =
        Number.isFinite(createdAtMs) && createdAtMs < Date.parse('2026-12-13T17:56:07.000Z');

      if (!isLegacyHead && !allowedUids.includes(targetDocId) && !allowedEmails.includes(normalizedEmail)) {
        const msg =
          'Your account is not on the pre-approved Executive Head allowlist. Contact an existing administrator to approve your head permissions.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }

      await firebase.setDoc(
        firebase.doc(firebase.firestore, 'users', targetDocId),
        {
          canReviewAndPublish: true,
          canManagePermissions: true,
          canAccessFraudRegister: true,
          updatedAt: firebase.serverTimestamp(),
        },
        { merge: true }
      );

      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              canReviewAndPublish: true,
              canManagePermissions: true,
              canAccessFraudRegister: true,
            }
          : prev
      );

      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id || u.firebaseUid === targetDocId
            ? {
                ...u,
                canReviewAndPublish: true,
                canManagePermissions: true,
                canAccessFraudRegister: true,
              }
            : u
        )
      );

      showToast('Executive Head authority verified and unlocked.', 'success');
      return { success: true };
    } catch (error) {
      console.error('[Head Verification Error]:', error);
      const msg = getFirebaseErrorMessage(error);
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const isAdminPanelAccount =
    String(currentUser?.email || '').trim().toLowerCase() === 'admin@gmail.com';

  const addHeadAllowlistEntry = async (rawEntry) => {
    if (!currentUser?.canManagePermissions && !isAdminPanelAccount) {
      const msg = 'Unauthorized: Only an administrator can update the head allowlist.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const trimmed = String(rawEntry || '').trim();
    if (!trimmed) {
      return { success: false, error: 'Enter an email address or Firebase UID.' };
    }

    const isEmail = trimmed.includes('@');
    const kind = isEmail ? 'email' : 'uid';
    const value = isEmail ? trimmed.toLowerCase() : trimmed;
    const nextEmails = isEmail
      ? [...new Set([...(headAllowlist.emails || []), value])]
      : headAllowlist.emails || [];
    const nextUids = !isEmail
      ? [...new Set([...(headAllowlist.uids || []), value])]
      : headAllowlist.uids || [];

    try {
      const firebase = await loadFirebaseServices();
      await firebase.setDoc(
        firebase.doc(firebase.firestore, 'settings', 'headAllowlist'),
        {
          emails: nextEmails,
          uids: nextUids,
          updatedBy: currentUser.name || currentUser.email,
          updatedAt: firebase.serverTimestamp(),
        },
        { merge: true }
      );
      setHeadAllowlist((prev) => ({
        ...prev,
        emails: nextEmails,
        uids: nextUids,
        updatedBy: currentUser.name || currentUser.email,
        updatedAt: new Date().toISOString(),
      }));
      showToast(`Added ${value} to Executive Head allowlist.`, 'success');
      return { success: true, kind, value };
    } catch (err) {
      const msg = getFirebaseErrorMessage(err);
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const removeHeadAllowlistEntry = async (kind, targetValue) => {
    if (!currentUser?.canManagePermissions && !isAdminPanelAccount) {
      const msg = 'Unauthorized: Only an administrator can update the head allowlist.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const nextEmails =
      kind === 'email'
        ? (headAllowlist.emails || []).filter((e) => e !== targetValue)
        : headAllowlist.emails || [];
    const nextUids =
      kind === 'uid'
        ? (headAllowlist.uids || []).filter((u) => u !== targetValue)
        : headAllowlist.uids || [];

    try {
      const firebase = await loadFirebaseServices();
      await firebase.setDoc(
        firebase.doc(firebase.firestore, 'settings', 'headAllowlist'),
        {
          emails: nextEmails,
          uids: nextUids,
          updatedBy: currentUser.name || currentUser.email,
          updatedAt: firebase.serverTimestamp(),
        },
        { merge: true }
      );
      setHeadAllowlist((prev) => ({
        ...prev,
        emails: nextEmails,
        uids: nextUids,
        updatedBy: currentUser.name || currentUser.email,
        updatedAt: new Date().toISOString(),
      }));

      const normalizedTarget =
        kind === 'email' ? String(targetValue || '').trim().toLowerCase() : String(targetValue || '').trim();
      const matchingUsers = (Array.isArray(users) ? users : []).filter((u) => {
        if (kind === 'email') {
          return String(u?.email || '').trim().toLowerCase() === normalizedTarget;
        }
        const ids = [u?.id, u?.uid, u?.firebaseUid].filter(Boolean).map(String);
        return ids.includes(normalizedTarget);
      });

      const targetDocIds = [
        ...new Set(
          matchingUsers
            .map((u) => u?.firebaseUid || u?.uid || u?.id)
            .filter(Boolean)
            .map(String)
            .concat(kind === 'uid' && normalizedTarget ? [normalizedTarget] : [])
        ),
      ];

      for (const docId of targetDocIds) {
        try {
          await firebase.setDoc(
            firebase.doc(firebase.firestore, 'users', docId),
            {
              canReviewAndPublish: false,
              canManagePermissions: false,
              canAccessFraudRegister: false,
              delegatedBy: null,
              updatedAt: firebase.serverTimestamp(),
            },
            { merge: true }
          );
        } catch (profileErr) {
          console.warn(`[Head Allowlist Revoke] Failed to clear head flags for users/${docId}:`, profileErr?.message || profileErr);
        }
      }

      const matchesRemovedEntry = (u) => {
        if (!u) return false;
        if (kind === 'email') {
          return String(u.email || '').trim().toLowerCase() === normalizedTarget;
        }
        const ids = [u.id, u.uid, u.firebaseUid].filter(Boolean).map(String);
        return ids.includes(normalizedTarget) || targetDocIds.includes(String(u.firebaseUid || u.uid || u.id || ''));
      };

      setUsers((prev) =>
        prev.map((u) =>
          matchesRemovedEntry(u)
            ? {
                ...u,
                canReviewAndPublish: false,
                canManagePermissions: false,
                canAccessFraudRegister: false,
                delegatedBy: null,
              }
            : u
        )
      );

      setCurrentUser((prev) =>
        prev && matchesRemovedEntry(prev)
          ? {
              ...prev,
              canReviewAndPublish: false,
              canManagePermissions: false,
              canAccessFraudRegister: false,
              delegatedBy: null,
            }
          : prev
      );

      showToast(`Removed ${targetValue} and revoked Executive Head permissions.`, 'success');
      return { success: true };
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

    if (! profileSnapshot.exists()) {
      const message = 'No staff profile was found for this account. Please contact your administrator.';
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
      canAccessFraudRegister: Boolean(profile.canAccessFraudRegister),
      delegatedBy: profile.delegatedBy || null,
      dismissedNotifs: Array.isArray(profile.dismissedNotifs) ? profile.dismissedNotifs : [],
      notifications: Array.isArray(profile.notifications) ? profile.notifications : [],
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

    const safeRole = Object.values(STAFF_TYPES).includes(role) ? role : STAFF_TYPES.GENERAL_STAFF;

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
      canAccessFraudRegister: false,
      delegatedBy: null,
      dismissedNotifs: [],
      notifications: [],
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
        canAccessFraudRegister: false,
        delegatedBy: null,
        dismissedNotifs: [],
        notifications: [],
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
        console.error('Failed to remove auth account after profile creation failed:', rollbackError);
        return {
          success: false,
          error: 'We could not finish creating your staff profile. Please contact your administrator for assistance.',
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
    showToast('You have signed out. Please sign in to continue.', 'info');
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
      region: updates.region !== undefined ? updates.region.trim() : currentUser.region || '',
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
              region: updatedUser.region,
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
          console.error('Failed to sync staff profile:', error);
          showToast('Your profile changes were saved, but could not be synced right now. Please try again.', 'error');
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

    const targetUser = users.find(
      (u) =>
        u.id === targetUserId ||
        u.firebaseUid === targetUserId ||
        u.uid === targetUserId
    );
    if (!targetUser) return false;
    const resolvedTargetId = targetUser.id;

    // Check authority rules
    const isAuditorHead = currentUser.role === 'Auditor Head';
    const isComplianceHead = currentUser.role === 'Compliance Head';

    if (isAuditorHead && targetUser.role !== STAFF_TYPES.AUDITOR) {
      showToast('Auditor Head can only delegate publishing rights to members of the Audit team.', 'error');
      return false;
    }

    if (
      isComplianceHead &&
      ![STAFF_TYPES.COMPLIANCE_OFFICER, STAFF_TYPES.AUDITOR].includes(targetUser.role)
    ) {
      showToast('Compliance Head can only delegate to Compliance or Audit personnel.', 'error');
      return false;
    }

    const delegatedByVal = grantPermission
      ? `${currentUser.name} (${currentUser.role}) on ${new Date().toLocaleDateString()}`
      : null;

    const updatedUsers = users.map((u) => {
      if (u.id === resolvedTargetId) {
        const updatedTarget = {
          ...u,
          canReviewAndPublish: grantPermission,
          delegatedBy: delegatedByVal,
        };
        void (async () => {
          try {
            const firebase = await loadFirebaseServices();
            const docId = u.firebaseUid || u.uid || u.id;
            await firebase.setDoc(
              firebase.doc(firebase.firestore, 'users', docId),
              {
                canReviewAndPublish: grantPermission,
                delegatedBy: delegatedByVal,
                updatedAt: firebase.serverTimestamp(),
              },
              { merge: true }
            );
          } catch (error) {
            console.error('[Delegation Firestore Sync Error]:', error);
            showToast(getFirebaseErrorMessage(error), 'error');
          }
        })();
        return updatedTarget;
      }
      return u;
    });

    setUsers(updatedUsers);

    // If current logged in user happens to be the updated user, update currentUser state too
    if (currentUser.id === resolvedTargetId || currentUser.firebaseUid === targetUser.firebaseUid) {
      setCurrentUser({
        ...currentUser,
        canReviewAndPublish: grantPermission,
        delegatedBy: grantPermission ? `${currentUser.name} on ${new Date().toLocaleDateString()}` : null,
      });
    }

    pushNotificationsToUsers(
      (u) => u.id === resolvedTargetId || (targetUser.firebaseUid && u.firebaseUid === targetUser.firebaseUid),
      {
        type: 'delegation',
        title: grantPermission ? 'Review & Publishing Authority Granted' : 'Review & Publishing Authority Updated',
        body: grantPermission
          ? `Authorized by ${currentUser.name} to review, edit, and publish risk submissions.`
          : 'Your delegated review and publishing access has been revoked.',
        targetTab: grantPermission ? 'review-queue' : 'dashboard',
      }
    );

    showToast(
      grantPermission
        ? `Review & Publishing authority granted to ${targetUser.name}.`
        : `Publishing authority revoked from ${targetUser.name}.`,
      'success'
    );
    return true;
  };

  // Submit a new risk report (by staff)
  const submitNewRisk = async (riskData) => {
    const newRefId = riskData.id || `ERRMS-${new Date().getFullYear()}-${globalThis.crypto.randomUUID().toUpperCase()}`;
    const calculated = calculateRiskLevel(riskData.likelihood || 1, riskData.impact || 1);

    const newRisk = {
      id: newRefId,
      title: riskData.title,
      category: riskData.category,
      categoryId: riskData.categoryId,
      dateIdentified: riskData.dateIdentified || new Date().toISOString().split('T')[0],
      reportedBy: {
        id: currentUser.firebaseUid || currentUser.uid || currentUser.id,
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

    const submitterIds = getUserIdentifierSet(currentUser);
    let writeError = null;
    const savedToCloud = await syncDocToFirestore('risks', newRisk.id, newRisk, (error) => {
      writeError = error;
    });
    if (!savedToCloud) {
      const reason = writeError
        ? getFirebaseErrorMessage(writeError)
        : 'Check your connection and Firebase permissions, then try again.';
      const error = `Report ${newRefId} was not saved to Firebase. ${reason}`;
      showToast(error, 'error');
      return { success: false, error };
    }

    setRisks((currentRisks) => [newRisk, ...currentRisks.filter((risk) => risk.id !== newRisk.id)]);

    // Notify ONLY authorized Reviewers / Auditors / Compliance (excluding the submitter)
    pushNotificationsToUsers(
      (u) => canReviewRisks(u) && !getUserIdentifierSet(u).some((id) => submitterIds.includes(id)),
      {
        type: 'review_required',
        title: 'New Risk Pending Review',
        body: `${newRefId}: ${newRisk.title}`,
        targetTab: 'review-queue',
        riskId: newRefId,
      }
    );

    showToast(`Risk report ${newRefId} saved to Firebase and submitted for review!`, 'success');
    return { success: true, risk: newRisk };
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
    if (!canReviewRisks(currentUser)) {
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
    if (!canReviewRisks(currentUser)) {
      showToast('Access Denied: Only Auditor Head, Compliance Head, or an authorized delegate can review and publish.', 'error');
      return false;
    }

    const target = risks.find((r) => r.id === riskId);
    if (!target) return false;

    const likelihood = reviewUpdates.likelihood !== undefined ? reviewUpdates.likelihood : target.likelihood;
    const impact = reviewUpdates.impact !== undefined ? reviewUpdates.impact : target.impact;
    const calculated = calculateRiskLevel(likelihood, impact);
    const assignedOwnerName = String(reviewUpdates.assignedOwner || target.assignedOwner || '')
      .split(' (')[0]
      .trim()
      .toLowerCase();
    const assignedOwnerUser = users.find(
      (user) => user.name && assignedOwnerName === user.name.toLowerCase()
    );

    const updatedRisks = risks.map((r) => {
      if (r.id === riskId) {
        const published = {
          ...r,
          ...reviewUpdates,
          assignedOwnerId: assignedOwnerUser?.firebaseUid || assignedOwnerUser?.id || null,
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

    // Deliver personalized notifications per user role/relationship to this published risk
    const publisherIds = getUserIdentifierSet(currentUser);
    const reporterId = target.reportedBy?.id ? String(target.reportedBy.id) : null;
    const reporterStaffId = target.reportedBy?.staffId ? String(target.reportedBy.staffId) : null;
    const isSelfReportedByPublisher =
      (reporterId && publisherIds.includes(reporterId)) ||
      (reporterStaffId && currentUser.staffId && String(currentUser.staffId) === reporterStaffId);

    pushNotificationsToUsers(
      (u) => {
        const uIds = getUserIdentifierSet(u);
        if (uIds.some((id) => publisherIds.includes(id))) return false;
        const isReporter =
          (reporterId && uIds.includes(reporterId)) ||
          (reporterStaffId && u.staffId && String(u.staffId) === reporterStaffId);
        if (isReporter && !isSelfReportedByPublisher) return false;
        return true;
      },
      (u) => {
        const isAssignedOwner =
          Boolean(u.name) && Boolean(assignedOwnerName) && assignedOwnerName.includes(u.name.toLowerCase());

        if (isAssignedOwner) {
          return {
            type: 'owner_assigned',
            title: 'Mitigation Ownership Assigned',
            body: `${riskId}: You were assigned operational mitigation action for "${target.title}".`,
            targetTab: 'mitigation',
            riskId,
          };
        }

        return {
          type: 'risk_published',
          title: 'New Published Risk',
          body: `${riskId}: ${target.title} • Severity: ${calculated.level}`,
          targetTab: 'register',
          riskId,
        };
      }
    );

    showToast(
      `Risk ${riskId} is now officially PUBLISHED! It is now visible on the organization-wide dashboard anonymously, and staff editing is locked.`,
      'success'
    );
    return true;
  };

  // Update mitigation plan (restricted to assigned owner or Review Team)
  const updateMitigationPlan = (riskId, mitigationData) => {
    const targetRisk = risks.find((r) => r.id === riskId);
    if (!targetRisk || !currentUser) return false;

    const isReviewTeam = canReviewRisks(currentUser);
    const isAssignedOwner = Boolean(
      (currentUser.firebaseUid && targetRisk.assignedOwnerId === currentUser.firebaseUid) ||
        (currentUser.name &&
          targetRisk.assignedOwner &&
          targetRisk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase()))
    );

    if (!isReviewTeam && !isAssignedOwner) {
      showToast('Access Denied: Only the assigned owner or Review Team can update this mitigation plan.', 'error');
      return false;
    }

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
    if (targetRisk?.assignedOwner && currentUser) {
      const actorIds = getUserIdentifierSet(currentUser);
      const ownerStr = String(targetRisk.assignedOwner).toLowerCase();
      pushNotificationsToUsers(
        (u) =>
          !getUserIdentifierSet(u).some((id) => actorIds.includes(id)) &&
          Boolean(u.name) &&
          ownerStr.includes(u.name.toLowerCase()),
        {
          type: 'mitigation_update',
          title: 'Mitigation Plan Updated',
          body: `${riskId}: Status updated to "${mitigationData.status || 'Updated'}".`,
          targetTab: 'mitigation',
          riskId,
        }
      );
    }
    showToast(`Mitigation plan updated for ${riskId}.`, 'success');
  };

  // Persist dismissed notification IDs & mark all personal notifications read for the current user ONLY
  const dismissNotifications = (riskIds = [], markPersonalAllRead = false) => {
    if (!currentUser) return;
    const myIds = getUserIdentifierSet(currentUser);
    const mergedDismissed = [...new Set([...(currentUser.dismissedNotifs || []), ...riskIds])];
    const existingPersonal = Array.isArray(currentUser.notifications) ? currentUser.notifications : [];
    const nextPersonal = markPersonalAllRead
      ? existingPersonal.map((n) => ({ ...n, read: true }))
      : existingPersonal;

    const nextUser = {
      ...currentUser,
      dismissedNotifs: mergedDismissed,
      notifications: nextPersonal,
    };
    setCurrentUser(nextUser);
    setUsers((prev) =>
      prev.map((u) =>
        getUserIdentifierSet(u).some((id) => myIds.includes(id))
          ? { ...u, dismissedNotifs: mergedDismissed, notifications: nextPersonal }
          : u
      )
    );
    syncDocToFirestore('users', currentUser.firebaseUid || currentUser.id, {
      dismissedNotifs: mergedDismissed,
      notifications: nextPersonal,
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
        markUserNotificationRead,
        toast,
        showToast,
        resetAllData,
        isSimulationActive,
        toggleSimulation,
        firebaseStatus,
        firebaseError,
        companyCode,
        companyCodeMeta,
        headAllowlist,
        addHeadAllowlistEntry,
        removeHeadAllowlistEntry,
        verifyCompanyCodeWithFirebase,
        updateCompanyCode,
        isAdminPanelAccount,
        verifyHeadAccessWithCompanyCode,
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
