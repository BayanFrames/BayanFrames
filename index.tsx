/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { AuthProvider } from './src/contexts/AuthContext';
import { registerSW } from 'virtual:pwa-register';
import { releaseAudioMemoryCaches } from './src/services/audioTiming';

const AUTO_RELOAD_STORAGE_KEY = 'bayan_auto_reload_log_v1';
const AUTO_RELOAD_WINDOW_MS = 60_000;
const AUTO_RELOAD_MAX_ATTEMPTS = 2;

function trySafeAutoReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    releaseAudioMemoryCaches(true);
    const now = Date.now();
    const raw = sessionStorage.getItem(AUTO_RELOAD_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const recent = Array.isArray(parsed)
      ? parsed.filter((ts): ts is number => typeof ts === 'number' && now - ts < AUTO_RELOAD_WINDOW_MS)
      : [];
    if (recent.length >= AUTO_RELOAD_MAX_ATTEMPTS) {
      return false;
    }
    recent.push(now);
    sessionStorage.setItem(AUTO_RELOAD_STORAGE_KEY, JSON.stringify(recent));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

function isChunkLoadFailure(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message || err || '');
  return /ChunkLoadError|Loading chunk \d+ failed|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    msg
  );
}

if (typeof window !== 'undefined') {
  const hadController = Boolean(navigator.serviceWorker?.controller);
  let hasReloadedForUpdate = false;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || hasReloadedForUpdate) return;
      hasReloadedForUpdate = true;
      window.location.reload();
    });
  }

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      void registration.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          void registration.update().catch(() => {});
        }
      });
    },
  });

  // Auto-reload on stale chunk preload failures (e.g., right after a new Vercel deployment)
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    trySafeAutoReload();
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadFailure(event.reason)) {
      event.preventDefault();
      trySafeAutoReload();
    }
  });

  // Free heavy decoded audio caches immediately when tab is hidden or closing to prevent OOM ("Aw, Snap!")
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      releaseAudioMemoryCaches(false);
    }
  });

  window.addEventListener('pagehide', () => {
    releaseAudioMemoryCaches(true);
  });

  // Proactively shed decoded audio caches before Chromium hits its heap limit (without interrupting work)
  window.setInterval(() => {
    if (document.hidden) return;
    const mem = (performance as unknown as {
      memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
    }).memory;
    if (mem && mem.jsHeapSizeLimit > 0 && mem.usedJSHeapSize / mem.jsHeapSizeLimit > 0.75) {
      releaseAudioMemoryCaches(true);
    }
  }, 20_000);
}

interface ErrorBoundaryState {
  hasError: boolean;
  reloading: boolean;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, reloading: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true, reloading: false };
  }

  componentDidCatch() {
    const didReload = trySafeAutoReload();
    if (didReload) {
      this.setState({ reloading: true });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#0D0F14] text-zinc-100 p-6">
          <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#14171F] p-8 text-center space-y-4">
            <h1 className="text-lg font-semibold text-white">
              {this.state.reloading ? 'Reloading BayanFrames…' : 'Something went wrong'}
            </h1>
            <p className="text-sm text-zinc-400">
              {this.state.reloading
                ? 'Refreshing the page automatically to recover smoothly.'
                : 'An unexpected error interrupted rendering. Reload the studio to continue safely.'}
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.removeItem(AUTO_RELOAD_STORAGE_KEY);
                } catch {
                  // ignore storage errors
                }
                window.location.reload();
              }}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#D4A853] text-[#0D0F14] hover:bg-[#E0B96B] transition-colors"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = createRoot(rootElement);
root.render(
  <React.StrictMode>
    <AppErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </AppErrorBoundary>
  </React.StrictMode>
);