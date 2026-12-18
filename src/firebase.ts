import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  GithubAuthProvider,
  OAuthProvider,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { StudioProject } from '../types';
import {
  StudioWorkspaceSnapshot,
  sanitizeStudioSnapshot,
} from './services/studioPersistence';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

export const githubProvider = new GithubAuthProvider();
githubProvider.addScope('read:user');
githubProvider.addScope('user:email');

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

const inFlightProfileSyncs = new Map<string, Promise<void>>();

export async function syncFirebaseUserProfile(user: User): Promise<void> {
  // Per hardened firestore.rules, writes require a verified email token
  if (!user.uid || !user.emailVerified) return;

  const existingInFlight = inFlightProfileSyncs.get(user.uid);
  if (existingInFlight) {
    return existingInFlight;
  }

  const task = (async () => {
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    const safeDisplayName =
      (user.displayName || user.email?.split('@')[0] || 'BayanFrames User')
        .trim()
        .slice(0, 120) || 'BayanFrames User';
    const safeProviderId = (user.providerData?.[0]?.providerId || 'password').slice(0, 64);

    const mutablePayload: Record<string, unknown> = {
      uid: user.uid,
      displayName: safeDisplayName,
      providerId: safeProviderId,
      updatedAt: serverTimestamp(),
    };

    if (user.email) {
      mutablePayload.email = user.email.trim().slice(0, 254);
    }
    if (user.photoURL) {
      mutablePayload.photoURL = user.photoURL.trim().slice(0, 1024);
    }

    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    try {
      if (existingSnap.exists()) {
        await setDoc(userRef, mutablePayload, { merge: true });
      } else {
        await setDoc(userRef, {
          ...mutablePayload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
        userPath
      );
    }
  })().finally(() => {
    inFlightProfileSyncs.delete(user.uid);
  });

  inFlightProfileSyncs.set(user.uid, task);
  return task;
}

export async function deleteFirebaseUserProfileDoc(uid: string): Promise<void> {
  if (!uid) return;
  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'drafts', 'active')).catch(() => {});
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

function buildFirestoreSlideMap(
  slide: StudioProject['slides'][number]
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: slide.id,
    arabicText: slide.arabicText,
    translationText: slide.translationText,
    referenceLabel: slide.referenceLabel,
    durationSec: slide.durationSec,
  };
  if (typeof slide.surahNumber === 'number') out.surahNumber = slide.surahNumber;
  if (typeof slide.surahNameArabic === 'string') out.surahNameArabic = slide.surahNameArabic;
  if (typeof slide.surahNameEnglish === 'string') out.surahNameEnglish = slide.surahNameEnglish;
  if (typeof slide.ayahNumber === 'number') out.ayahNumber = slide.ayahNumber;
  if (typeof slide.audioUrl === 'string') out.audioUrl = slide.audioUrl;
  if (typeof slide.audioStartSec === 'number' && slide.audioStartSec >= 0 && slide.audioStartSec <= 3600) {
    out.audioStartSec = slide.audioStartSec;
  }
  if (typeof slide.audioEndSec === 'number' && slide.audioEndSec >= 0 && slide.audioEndSec <= 3600) {
    out.audioEndSec = slide.audioEndSec;
  }
  return out;
}

export async function loadCloudStudioDraft(
  uid: string,
  fallbackProject: StudioProject
): Promise<StudioWorkspaceSnapshot | null> {
  if (!uid) return null;
  const userRef = doc(db, 'users', uid);
  const draftPath = `users/${uid}/drafts/active`;
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return null;

    const draftSnap = await getDoc(doc(db, 'users', uid, 'drafts', 'active'));
    if (!draftSnap.exists()) return null;

    return sanitizeStudioSnapshot(draftSnap.data(), fallbackProject);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, draftPath);
  }
}

export async function saveCloudStudioDraft(
  user: User,
  snapshot: StudioWorkspaceSnapshot,
  fallbackProject: StudioProject
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const clean = sanitizeStudioSnapshot(snapshot, fallbackProject);
  if (!clean) return;

  const userRef = doc(db, 'users', user.uid);
  const draftPath = `users/${user.uid}/drafts/active`;
  const draftRef = doc(db, 'users', user.uid, 'drafts', 'active');

  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }
  if (!userSnap.exists()) {
    await syncFirebaseUserProfile(user);
  }

  const bg = clean.project.background;
  const backgroundMap: Record<string, unknown> = {
    kind: bg.kind,
    photoId: bg.photoId,
    designId: bg.designId,
    scrimOpacity: bg.scrimOpacity,
    blurPx: bg.blurPx,
    vignette: bg.vignette,
    motion: bg.motion,
  };
  if (bg.videoId) {
    backgroundMap.videoId = bg.videoId;
  }

  const typo = clean.project.typography;
  const typographyMap: Record<string, unknown> = {
    arabicFont: typo.arabicFont,
    translationFont: typo.translationFont,
    arabicScale: typo.arabicScale,
    translationScale: typo.translationScale,
    textColor: typo.textColor,
    accentColor: typo.accentColor,
    showTranslation: typo.showTranslation,
    showReference: typo.showReference,
    referenceFormat: typo.referenceFormat || 'english',
    referenceStyle: typo.referenceStyle || 'minimal',
    referencePosition: typo.referencePosition || 'below-verse',
    referenceScale: typo.referenceScale ?? 1,
    showBismillah: typo.showBismillah,
    showAyahNumber: typo.showAyahNumber ?? true,
  };

  const orn = clean.project.ornaments;
  const ornamentsMap: Record<string, unknown> = {
    layout: orn.layout,
    animation: orn.animation,
    showFrame: orn.showFrame,
    showProgressBar: orn.showProgressBar,
    watermark: orn.watermark,
    showBayanBadge: Boolean(orn.showBayanBadge),
    bayanBadgeCorner: orn.bayanBadgeCorner || 'bottom-left',
    bayanBadgeMode: orn.bayanBadgeMode || 'both',
    bayanBadgeVariant: orn.bayanBadgeVariant || 'dark',
    bayanBadgeScale: orn.bayanBadgeScale ?? 1,
    bayanBadgeOpacity: orn.bayanBadgeOpacity ?? 0.5,
  };

  const aud = clean.project.audio;
  const audioMap: Record<string, unknown> = {
    mode: aud.mode,
    reciterId: aud.reciterId,
    volume: aud.volume,
    autoFitDuration: aud.autoFitDuration,
    ambientSound: aud.ambientSound,
    ambientVolume: aud.ambientVolume,
  };

  const uiMap: Record<string, unknown> = {
    activeSection: clean.activeSection,
    inspectorTab: clean.inspectorTab,
    activeSlideIndex: clean.activeSlideIndex,
    selectedExportFormats: clean.selectedExportFormats,
    exportQualityScale: clean.exportQualityScale,
    exportCodecPref: clean.exportCodecPref,
  };

  const mutableFields: Record<string, unknown> = {
    title: clean.project.title,
    formatId: clean.project.formatId,
    customWidth: Math.round(clean.project.customWidth),
    customHeight: Math.round(clean.project.customHeight),
    background: backgroundMap,
    typography: typographyMap,
    ornaments: ornamentsMap,
    audio: audioMap,
    slides: clean.project.slides.map(buildFirestoreSlideMap),
    ui: uiMap,
    updatedAtClientMs: clean.savedAtMs,
    updatedAt: serverTimestamp(),
  };

  let existingDraftSnap;
  try {
    existingDraftSnap = await getDoc(draftRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, draftPath);
  }

  try {
    if (existingDraftSnap.exists()) {
      await updateDoc(draftRef, mutableFields);
    } else {
      await setDoc(draftRef, {
        uid: user.uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingDraftSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      draftPath
    );
  }
}

