import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  appleProvider,
  auth,
  githubProvider,
  googleProvider,
  syncFirebaseUserProfile,
} from '../firebase';
import { AuthUser, logoutSession } from '../services/authClient';

export type AuthModalMode = 'login' | 'signup' | 'forgot';

interface AuthContextValue {
  firebaseUser: User | null;
  currentUser: AuthUser | null;
  isGuestMode: boolean;
  authLoading: boolean;
  isLoginModalOpen: boolean;
  loginModalMode: AuthModalMode;
  openLoginModal: (mode?: AuthModalMode) => void;
  closeLoginModal: () => void;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  signInWithGoogle: () => Promise<AuthUser>;
  signInWithApple: () => Promise<AuthUser>;
  signInWithGithub: () => Promise<AuthUser>;
  signInWithEmail: (email: string, password: string) => Promise<AuthUser>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<AuthUser>;
  resetPasswordWithEmail: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseUser(user: User): AuthUser {
  const providerId = user.providerData?.[0]?.providerId || 'password';
  const fallbackName = user.email ? user.email.split('@')[0] : 'User';
  return {
    id: user.uid,
    email: user.email || '',
    name: user.displayName?.trim() || fallbackName,
    photoURL: user.photoURL || null,
    providerId,
    emailVerified: user.emailVerified,
  };
}

const GUEST_MODE_STORAGE_KEY = 'bayan_guest_mode_v1';

function readStoredGuestMode(): boolean {
  try {
    return localStorage.getItem(GUEST_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStoredGuestMode(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(GUEST_MODE_STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(GUEST_MODE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => readStoredGuestMode());
  const [authLoading, setAuthLoading] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalMode, setLoginModalMode] = useState<AuthModalMode>('login');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthLoading(false);
      if (user) {
        setIsGuestMode(false);
        writeStoredGuestMode(false);
        void syncFirebaseUserProfile(user).catch((err) => {
          console.error('[Firebase] Profile sync notice:', err);
        });
      }
    });
    return () => unsubscribe();
  }, []);

  const currentUser = useMemo(
    () => (firebaseUser ? mapFirebaseUser(firebaseUser) : null),
    [firebaseUser]
  );

  const openLoginModal = (mode: AuthModalMode = 'login') => {
    setLoginModalMode(mode);
    setIsLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setIsLoginModalOpen(false);
  };

  const enterGuestMode = () => {
    setIsGuestMode(true);
    writeStoredGuestMode(true);
  };

  const exitGuestMode = () => {
    setIsGuestMode(false);
    writeStoredGuestMode(false);
  };

  const handleSignInWithGoogle = async (): Promise<AuthUser> => {
    const cred = await signInWithPopup(auth, googleProvider);
    void syncFirebaseUserProfile(cred.user).catch(() => {});
    return mapFirebaseUser(cred.user);
  };

  const handleSignInWithApple = async (): Promise<AuthUser> => {
    const cred = await signInWithPopup(auth, appleProvider);
    void syncFirebaseUserProfile(cred.user).catch(() => {});
    return mapFirebaseUser(cred.user);
  };

  const handleSignInWithGithub = async (): Promise<AuthUser> => {
    const cred = await signInWithPopup(auth, githubProvider);
    void syncFirebaseUserProfile(cred.user).catch(() => {});
    return mapFirebaseUser(cred.user);
  };

  const handleSignInWithEmail = async (email: string, password: string): Promise<AuthUser> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    void syncFirebaseUserProfile(cred.user).catch(() => {});
    return mapFirebaseUser(cred.user);
  };

  const handleSignUpWithEmail = async (
    name: string,
    email: string,
    password: string
  ): Promise<AuthUser> => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const trimmedName = name.trim();
    if (trimmedName) {
      await updateProfile(cred.user, { displayName: trimmedName.slice(0, 120) });
    }
    await sendEmailVerification(cred.user).catch(() => {});
    const updatedUser = auth.currentUser || cred.user;
    setFirebaseUser(updatedUser);
    return mapFirebaseUser(updatedUser);
  };

  const handleResetPassword = async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const handleSignOutUser = async (): Promise<void> => {
    setIsGuestMode(false);
    writeStoredGuestMode(false);
    await signOut(auth);
    await logoutSession().catch(() => {});
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  const value: AuthContextValue = {
    firebaseUser,
    currentUser,
    isGuestMode: !currentUser && isGuestMode,
    authLoading,
    isLoginModalOpen,
    loginModalMode,
    openLoginModal,
    closeLoginModal,
    enterGuestMode,
    exitGuestMode,
    signInWithGoogle: handleSignInWithGoogle,
    signInWithApple: handleSignInWithApple,
    signInWithGithub: handleSignInWithGithub,
    signInWithEmail: handleSignInWithEmail,
    signUpWithEmail: handleSignUpWithEmail,
    resetPasswordWithEmail: handleResetPassword,
    signOutUser: handleSignOutUser,
    getIdToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
