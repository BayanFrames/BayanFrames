import { auth } from '../firebase';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  photoURL?: string | null;
  providerId?: string | null;
  emailVerified?: boolean;
}

export interface AuthSessionState {
  user: AuthUser | null;
  sessionCount: number;
  twoFactorEnabled: boolean;
}

export interface ActiveSessionInfo {
  id: string;
  isCurrent: boolean;
  ip: string;
  device: string;
  createdAt: number;
  expiresAt: number;
}

export interface SecurityAuditEvent {
  ts: string;
  event: string;
  ip: string;
  detail?: string;
}

export type LoginResult =
  | { requiresTwoFactor: false; user: AuthUser }
  | { requiresTwoFactor: true; challengeToken: string };

let cachedCsrfToken: string | null = null;
let cachedBotToken: string | null = null;
let botTokenIssuedAt = 0;
let pendingSecurityFetch: Promise<{ csrfToken: string; botToken: string | null }> | null = null;

function readCsrfCookie(): string | null {
  try {
    const match = document.cookie
      .split(';')
      .map((s) => s.trim())
      .find((part) => part.startsWith('bayan_csrf='));
    if (!match) return null;
    return decodeURIComponent(match.slice('bayan_csrf='.length));
  } catch {
    return null;
  }
}

async function fetchSecurityTokens(preserveExistingBotToken = false): Promise<{
  csrfToken: string;
  botToken: string | null;
}> {
  if (pendingSecurityFetch) {
    return pendingSecurityFetch;
  }

  pendingSecurityFetch = (async () => {
    const res = await fetch('/api/auth/csrf', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as {
      csrfToken?: string;
      botToken?: string;
    };
    if (!res.ok || !data.csrfToken) {
      throw new Error('Unable to initialize security token. Please refresh the page.');
    }
    cachedCsrfToken = data.csrfToken;
    if ((!preserveExistingBotToken || !cachedBotToken) && data.botToken) {
      cachedBotToken = data.botToken;
      botTokenIssuedAt = Date.now();
    }
    return { csrfToken: data.csrfToken, botToken: cachedBotToken };
  })();

  try {
    return await pendingSecurityFetch;
  } finally {
    pendingSecurityFetch = null;
  }
}

async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    const fromCookie = readCsrfCookie();
    if (fromCookie) {
      cachedCsrfToken = fromCookie;
      return fromCookie;
    }
    if (cachedCsrfToken) return cachedCsrfToken;
  }
  const { csrfToken } = await fetchSecurityTokens(forceRefresh);
  return csrfToken;
}

export async function warmupAuthSecurity(): Promise<void> {
  if (!cachedBotToken || !cachedCsrfToken) {
    await fetchSecurityTokens(false).catch(() => null);
  }
}

async function consumeBotToken(forceFresh = false): Promise<string> {
  if (forceFresh || !cachedBotToken) {
    cachedBotToken = null;
    await fetchSecurityTokens(false);
  }
  const elapsed = Date.now() - botTokenIssuedAt;
  if (elapsed < 650) {
    await new Promise((resolve) => setTimeout(resolve, 650 - elapsed));
  }
  const token = cachedBotToken || '';
  cachedBotToken = null;
  return token;
}

async function getFirebaseAuthHeader(): Promise<Record<string, string>> {
  try {
    const token = await auth.currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function securePost<T>(url: string, body?: unknown): Promise<T> {
  const authHeader = await getFirebaseAuthHeader();
  const send = async (token: string, payloadBody: unknown) =>
    fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': token,
        ...authHeader,
      },
      body: payloadBody !== undefined ? JSON.stringify(payloadBody) : undefined,
    });

  const hasBotToken =
    Boolean(body) &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    '_botToken' in (body as Record<string, unknown>);

  let csrf = await ensureCsrfToken();
  let res = await send(csrf, body);

  if (res.status === 403) {
    const cloned = (await res.clone().json().catch(() => ({}))) as { error?: string };
    const errLower = cloned?.error?.toLowerCase() || '';
    if (errLower.includes('security token')) {
      cachedCsrfToken = null;
      csrf = await ensureCsrfToken(true);
      let nextBody = body;
      if (hasBotToken) {
        const freshBot = await consumeBotToken(true);
        nextBody = { ...(body as Record<string, unknown>), _botToken: freshBot };
      }
      res = await send(csrf, nextBody);
    } else if (errLower.includes('security verification') && hasBotToken) {
      cachedBotToken = null;
      cachedCsrfToken = null;
      const freshBot = await consumeBotToken(true);
      csrf = await ensureCsrfToken();
      const nextBody = { ...(body as Record<string, unknown>), _botToken: freshBot };
      res = await send(csrf, nextBody);
    }
  }

  const latestCookie = readCsrfCookie();
  if (latestCookie) {
    cachedCsrfToken = latestCookie;
  }

  if (hasBotToken && !cachedBotToken) {
    void fetchSecurityTokens(false).catch(() => null);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string })?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchCurrentSession(): Promise<AuthSessionState> {
  try {
    await ensureCsrfToken().catch(() => null);
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!res.ok) return { user: null, sessionCount: 0, twoFactorEnabled: false };
    const data = (await res.json()) as {
      user?: AuthUser | null;
      sessionCount?: number;
      twoFactorEnabled?: boolean;
    };
    return {
      user: data.user ?? null,
      sessionCount: typeof data.sessionCount === 'number' ? data.sessionCount : data.user ? 1 : 0,
      twoFactorEnabled: Boolean(data.twoFactorEnabled),
    };
  } catch {
    return { user: null, sessionCount: 0, twoFactorEnabled: false };
  }
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const state = await fetchCurrentSession();
  return state.user;
}

export async function fetchActiveSessions(): Promise<ActiveSessionInfo[]> {
  try {
    const authHeader = await getFirebaseAuthHeader();
    const res = await fetch('/api/auth/sessions', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: authHeader,
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => ({}))) as { sessions?: ActiveSessionInfo[] };
    return Array.isArray(data.sessions) ? data.sessions : [];
  } catch {
    return [];
  }
}

export async function revokeActiveSession(sessionId: string): Promise<{ revokedCurrent: boolean }> {
  return securePost<{ ok: boolean; revokedCurrent: boolean }>('/api/auth/sessions/revoke', {
    sessionId,
  });
}

export async function loginWithEmail(payload: {
  email: string;
  password: string;
  rememberMe: boolean;
  website?: string;
  turnstileToken?: string;
}): Promise<LoginResult> {
  const _botToken = await consumeBotToken();
  const data = await securePost<{
    user?: AuthUser;
    requiresTwoFactor?: boolean;
    challengeToken?: string;
  }>('/api/auth/login', {
    email: payload.email,
    password: payload.password,
    rememberMe: payload.rememberMe,
    website: payload.website ?? '',
    _botToken,
    ...(payload.turnstileToken ? { _turnstileToken: payload.turnstileToken } : {}),
  });
  if (data.requiresTwoFactor && data.challengeToken) {
    return { requiresTwoFactor: true, challengeToken: data.challengeToken };
  }
  if (!data.user) {
    throw new Error('Unexpected login response.');
  }
  return { requiresTwoFactor: false, user: data.user };
}

export async function verifyTwoFactorLogin(payload: {
  challengeToken: string;
  code: string;
}): Promise<AuthUser> {
  const data = await securePost<{ user: AuthUser }>('/api/auth/login-2fa', payload);
  return data.user;
}

export async function setupTwoFactor(password: string): Promise<{
  secretBase32: string;
  otpauthUri: string;
}> {
  return securePost('/api/auth/2fa/setup', { password });
}

export async function enableTwoFactor(code: string): Promise<{ recoveryCodes: string[] }> {
  return securePost('/api/auth/2fa/enable', { code });
}

export async function disableTwoFactor(password: string, code: string): Promise<void> {
  await securePost('/api/auth/2fa/disable', { password, code });
}

export async function fetchSecurityEvents(): Promise<SecurityAuditEvent[]> {
  const authHeader = await getFirebaseAuthHeader();
  const res = await fetch('/api/auth/security-events', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: authHeader,
  });
  if (!res.ok) return [];
  const data = (await res.json().catch(() => ({}))) as { events?: SecurityAuditEvent[] };
  return Array.isArray(data.events) ? data.events : [];
}

export async function registerWithEmail(payload: {
  name: string;
  email: string;
  password: string;
  rememberMe: boolean;
  acceptedTerms: boolean;
  website?: string;
  turnstileToken?: string;
}): Promise<AuthUser> {
  const _botToken = await consumeBotToken();
  const data = await securePost<{ user: AuthUser }>('/api/auth/register', {
    name: payload.name,
    email: payload.email,
    password: payload.password,
    rememberMe: payload.rememberMe,
    acceptedTerms: payload.acceptedTerms,
    website: payload.website ?? '',
    _botToken,
    ...(payload.turnstileToken ? { _turnstileToken: payload.turnstileToken } : {}),
  });
  return data.user;
}

export async function logoutSession(): Promise<void> {
  await securePost<{ ok: boolean }>('/api/auth/logout', {}).catch(() => {});
}

export async function logoutAllSessions(): Promise<void> {
  await securePost<{ ok: boolean }>('/api/auth/logout-all', {});
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<AuthUser> {
  const data = await securePost<{ ok: boolean; user: AuthUser }>(
    '/api/auth/change-password',
    payload
  );
  return data.user;
}

export async function requestPasswordReset(
  email: string,
  website?: string,
  turnstileToken?: string
): Promise<string> {
  const _botToken = await consumeBotToken();
  const data = await securePost<{ message: string }>('/api/auth/forgot-password', {
    email,
    website: website ?? '',
    _botToken,
    ...(turnstileToken ? { _turnstileToken: turnstileToken } : {}),
  });
  return data.message;
}

export async function completePasswordReset(payload: {
  token: string;
  newPassword: string;
  website?: string;
  turnstileToken?: string;
}): Promise<string> {
  const _botToken = await consumeBotToken();
  const data = await securePost<{ ok: boolean; message: string }>('/api/auth/reset-password', {
    token: payload.token,
    newPassword: payload.newPassword,
    website: payload.website ?? '',
    _botToken,
    ...(payload.turnstileToken ? { _turnstileToken: payload.turnstileToken } : {}),
  });
  return data.message;
}

export const SUGGESTIONS_EMAIL = 'bayanframes@gmail.com';

export type SuggestionCategory = 'feature' | 'reciter' | 'design' | 'bug';

export interface SuggestionItem {
  id: string;
  category: SuggestionCategory | string;
  message: string;
  contact?: string;
  createdAt: string;
  deliveredVia?: string[];
}

export async function submitSuggestion(payload: {
  category: SuggestionCategory;
  message: string;
  contact?: string;
  consentAccepted: boolean;
}): Promise<{
  id: string;
  deliveredVia: string[];
  recipientEmail: string;
  suggestion: SuggestionItem;
}> {
  try {
    const res = await securePost<{
      ok: boolean;
      id: string;
      deliveredVia: string[];
      recipientEmail?: string;
      suggestion: SuggestionItem;
    }>('/api/suggestions', payload);
    return {
      id: res.id,
      deliveredVia: Array.isArray(res.deliveredVia) ? res.deliveredVia : [],
      recipientEmail: res.recipientEmail || SUGGESTIONS_EMAIL,
      suggestion: res.suggestion,
    };
  } catch (err: any) {
    // On static/serverless hosts where /api/auth/csrf isn't deployed, POST directly to /api/suggestions
    const msg = String(err?.message || '');
    const isMissingCsrf =
      msg.includes('security token') || msg.includes('404') || msg.includes('405');
    if (isMissingCsrf) {
      try {
        const authHeader = await getFirebaseAuthHeader().catch(() => ({}));
        const directRes = await fetch('/api/suggestions', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader,
          },
          body: JSON.stringify(payload),
        });
        if (directRes.ok) {
          const data = (await directRes.json().catch(() => ({}))) as {
            id?: string;
            deliveredVia?: string[];
            recipientEmail?: string;
            suggestion?: SuggestionItem;
          };
          const createdAt = new Date().toISOString();
          const id = data.id || `sug_${Date.now().toString(36)}`;
          const deliveredVia = Array.isArray(data.deliveredVia) ? data.deliveredVia : [];
          return {
            id,
            deliveredVia,
            recipientEmail: data.recipientEmail || SUGGESTIONS_EMAIL,
            suggestion: data.suggestion || {
              id,
              category: payload.category,
              message: payload.message,
              contact: payload.contact,
              createdAt,
              deliveredVia,
            },
          };
        }
      } catch {
        // Fall through to client mailto handoff
      }
      const createdAt = new Date().toISOString();
      const id = `sug_mailto_${Date.now().toString(36)}`;
      return {
        id,
        deliveredVia: ['mailto'],
        recipientEmail: SUGGESTIONS_EMAIL,
        suggestion: {
          id,
          category: payload.category,
          message: payload.message,
          contact: payload.contact,
          createdAt,
          deliveredVia: ['mailto'],
        },
      };
    }
    throw err;
  }
}

export async function exportMyData(): Promise<Record<string, unknown>> {
  const authHeader = await getFirebaseAuthHeader();
  const res = await fetch('/api/auth/export-data', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: authHeader,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string })?.error || `Request failed (${res.status})`);
  }
  return data as Record<string, unknown>;
}

export async function deleteMyAccount(password: string): Promise<void> {
  await securePost<{ ok: boolean }>('/api/auth/delete-account', { password });
}

export async function fetchSuggestions(): Promise<{
  suggestions: SuggestionItem[];
  isOwner: boolean;
}> {
  const authHeader = await getFirebaseAuthHeader();
  const res = await fetch('/api/suggestions', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: authHeader,
  });
  if (!res.ok) return { suggestions: [], isOwner: false };
  const data = (await res.json().catch(() => ({}))) as {
    suggestions?: SuggestionItem[];
    isOwner?: boolean;
  };
  return {
    suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
    isOwner: Boolean(data.isOwner),
  };
}

export async function deleteSuggestion(id: string): Promise<void> {
  await securePost<{ ok: boolean }>('/api/suggestions/delete', { id });
}
