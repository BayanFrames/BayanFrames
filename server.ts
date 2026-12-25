/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dns from "dns";
import net from "net";
import os from "os";
import { spawn } from "child_process";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import {
  getRouteSeoMeta,
  getHtmlDirForLang,
  SEO_INDEXABLE_ROUTES,
} from "./src/data/seoMeta";

let firebaseAdminAuth: ReturnType<typeof getAdminAuth> | null = null;
try {
  const fbConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(fbConfigPath)) {
    const fbCfg = JSON.parse(fs.readFileSync(fbConfigPath, "utf8")) as { projectId?: string };
    const projectId = typeof fbCfg?.projectId === "string" ? fbCfg.projectId.trim() : "";
    if (projectId && projectId !== "remixed-project-id") {
      const adminApp = getAdminApps().length
        ? getAdminApp()
        : initializeAdminApp({ projectId });
      firebaseAdminAuth = getAdminAuth(adminApp);
    }
  }
} catch (err) {
  console.warn("[Backend] Unable to initialize Firebase Admin token verifier:", (err as Error)?.message);
}

class BoundedMap<K, V> extends Map<K, V> {
  maxEntries: number;
  constructor(maxEntries: number) {
    super();
    this.maxEntries = maxEntries;
  }
  set(key: K, value: V): this {
    if (this.has(key)) {
      this.delete(key);
    } else if (this.size >= this.maxEntries) {
      const oldest = this.keys().next().value;
      if (oldest !== undefined) this.delete(oldest);
    }
    return super.set(key, value);
  }
}

const MAX_SANITIZE_DEPTH = 16;

function stripHttpOptions(val: any, depth = 0): any {
  if (depth > MAX_SANITIZE_DEPTH) return undefined;
  if (typeof val === "string") return val.replace(/\0/g, "");
  if (!val || typeof val !== "object") return val;
  if (Array.isArray(val)) return val.map((item) => stripHttpOptions(item, depth + 1));
  const out: Record<string, any> = Object.create(null);
  for (const [k, v] of Object.entries(val)) {
    if (
      k === "httpOptions" ||
      k === "http_options" ||
      k === "__proto__" ||
      k === "constructor" ||
      k === "prototype" ||
      k === "cachedContent" ||
      k === "cached_content" ||
      k === "fileSearch" ||
      k === "file_search" ||
      k === "corpora" ||
      k === "semanticRetriever" ||
      k === "semantic_retriever"
    ) {
      continue;
    }
    if ((k === "fileData" || k === "file_data") && v && typeof v === "object") {
      const rawU = (v as any).fileUri ?? (v as any).file_uri;
      const u = typeof rawU === "string" ? rawU.trim() : "";
      if (!/^https:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i.test(u)) continue;
    }
    out[k] = stripHttpOptions(v, depth + 1);
  }
  return out;
}

const MODEL_UPGRADES: Record<string, string> = {
  "gemini-2.5-flash": "gemini-3-flash-preview",
  "gemini-2.5-pro": "gemini-3.1-pro-preview",
  "gemini-3-pro-preview": "gemini-3.1-pro-preview",
  "gemini-2.0-flash": "gemini-3-flash-preview",
  "gemini-2.0-flash-exp": "gemini-3-flash-preview",
};

const ALLOWED_MODEL_RE =
  /^(?!.*\.\.)(?:models\/)?(?:gemini-|imagen-|veo-|lyria-|learnlm-|text-embedding-|gemini-embedding-)[a-zA-Z0-9._-]+$/;

function resolveModel(model?: string): string {
  const candidate = !model ? "gemini-3-flash-preview" : MODEL_UPGRADES[model] || model;
  if (!ALLOWED_MODEL_RE.test(candidate)) {
    throw new Error(`Disallowed model: ${candidate}`);
  }
  return candidate;
}

function serializeGenerateContentResponse(r: any) {
  return {
    candidates: r?.candidates,
    promptFeedback: r?.promptFeedback,
    usageMetadata: r?.usageMetadata,
    modelVersion: r?.modelVersion,
    responseId: r?.responseId,
    text: r?.text,
    functionCalls: r?.functionCalls,
    data: r?.data,
    executableCode: r?.executableCode,
    codeExecutionResult: r?.codeExecutionResult,
  };
}

const chats = new BoundedMap<string, any>(200);
const videoOps = new BoundedMap<string, { op: any; ownerKey: string }>(100);

function getClientIp(req: express.Request): string {
  const trustCf = String(process.env.TRUST_CF_HEADER || "").toLowerCase() === "true";
  if (trustCf) {
    const cfIp =
      typeof req?.headers?.["cf-connecting-ip"] === "string"
        ? req.headers["cf-connecting-ip"].trim()
        : "";
    if (cfIp && net.isIP(cfIp)) return cfIp;
  }
  const rawIp = typeof req?.ip === "string" ? req.ip.trim() : "";
  if (rawIp && net.isIP(rawIp)) return rawIp;
  const sockIp = typeof req?.socket?.remoteAddress === "string" ? req.socket.remoteAddress.trim() : "";
  return sockIp && net.isIP(sockIp) ? sockIp : "unknown";
}

function maskIp(ip: string): string {
  if (!ip || ip === "unknown") return "unknown";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (ip.includes(":")) {
    const parts = ip.split(":");
    return `${parts.slice(0, 3).join(":")}:*`;
  }
  return "masked";
}

// Reusable sliding-window rate limiter
function createRateLimiter(maxRequests: number, windowMs: number, maxEntries = 2500) {
  const store = new BoundedMap<string, { count: number; resetAt: number }>(maxEntries);
  return {
    check(key: string): { allowed: boolean; remaining: number; retryAfterSec: number } {
      const now = Date.now();
      const existing = store.get(key);
      if (!existing || now >= existing.resetAt) {
        return {
          allowed: true,
          remaining: maxRequests,
          retryAfterSec: Math.ceil(windowMs / 1000),
        };
      }
      const remaining = Math.max(0, maxRequests - existing.count);
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      return {
        allowed: existing.count < maxRequests,
        remaining,
        retryAfterSec,
      };
    },
    consume(key: string): { allowed: boolean; remaining: number; retryAfterSec: number } {
      const now = Date.now();
      const existing = store.get(key);
      if (!existing || now >= existing.resetAt) {
        store.set(key, { count: 1, resetAt: now + windowMs });
        return {
          allowed: true,
          remaining: Math.max(0, maxRequests - 1),
          retryAfterSec: Math.ceil(windowMs / 1000),
        };
      }
      if (existing.count >= maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        };
      }
      existing.count += 1;
      store.set(key, existing);
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - existing.count),
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    },
    reset(key: string) {
      store.delete(key);
    },
  };
}

const UPSTASH_URL = String(process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
const UPSTASH_TOKEN = String(process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
const HAS_UPSTASH = Boolean(UPSTASH_URL && UPSTASH_TOKEN);

async function upstashCommand(args: (string | number)[]): Promise<any> {
  if (!HAS_UPSTASH) return null;
  try {
    const res = await fetch(UPSTASH_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as { result?: any } | null;
    return json?.result ?? null;
  } catch {
    return null;
  }
}

async function upstashPipeline(commands: (string | number)[][]): Promise<any[] | null> {
  if (!HAS_UPSTASH) return null;
  try {
    const res = await fetch(`${UPSTASH_URL}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as Array<{ result?: any }> | null;
    return Array.isArray(json) ? json.map((item) => item?.result) : null;
  } catch {
    return null;
  }
}

function buildRedisRateLimitKey(namespace: string, key: string): string {
  const hashedKey = crypto.createHash("sha256").update(`${namespace}:${key}`).digest("hex").slice(0, 32);
  return `bayan:rl:${namespace}:${hashedKey}`;
}

async function checkDistributedLimit(
  localLimiter: ReturnType<typeof createRateLimiter>,
  namespace: string,
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSec: number }> {
  const localVerdict = localLimiter.check(key);
  if (!localVerdict.allowed || !HAS_UPSTASH) {
    return localVerdict;
  }
  const redisKey = buildRedisRateLimitKey(namespace, key);
  const results = await upstashPipeline([
    ["GET", redisKey],
    ["PTTL", redisKey],
  ]);
  if (!results) return localVerdict;
  const count = Number(results[0] ?? 0);
  if (count <= 0) return localVerdict;
  const rawTtl = Number(results[1] ?? -1);
  const ttlMs = rawTtl > 0 ? rawTtl : windowMs;
  if (count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil(ttlMs / 1000)),
    };
  }
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - count),
    retryAfterSec: Math.max(1, Math.ceil(ttlMs / 1000)),
  };
}

async function resetDistributedLimit(
  localLimiter: ReturnType<typeof createRateLimiter>,
  namespace: string,
  key: string
): Promise<void> {
  localLimiter.reset(key);
  if (HAS_UPSTASH) {
    const redisKey = buildRedisRateLimitKey(namespace, key);
    await upstashCommand(["DEL", redisKey]);
  }
}

async function consumeDistributedLimit(
  localLimiter: ReturnType<typeof createRateLimiter>,
  namespace: string,
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSec: number }> {
  const localVerdict = localLimiter.consume(key);
  if (!localVerdict.allowed || !HAS_UPSTASH) {
    return localVerdict;
  }
  const redisKey = buildRedisRateLimitKey(namespace, key);
  const results = await upstashPipeline([
    ["INCR", redisKey],
    ["PTTL", redisKey],
  ]);
  if (!results) return localVerdict;
  const count = Number(results[0] ?? 1);
  let ttlMs = Number(results[1] ?? -1);
  if (count === 1 || ttlMs < 0) {
    await upstashCommand(["PEXPIRE", redisKey, windowMs]);
    ttlMs = windowMs;
  }
  if (count > maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil(ttlMs / 1000)),
    };
  }
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - count),
    retryAfterSec: Math.max(1, Math.ceil(ttlMs / 1000)),
  };
}

// Common weak / breached passwords rejected during registration & password change
const COMMON_PASSWORDS = new Set([
  "password",
  "password1",
  "password123",
  "password1234",
  "passw0rd",
  "p@ssword1",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty123",
  "qwerty1234",
  "qwertyuiop",
  "letmein123",
  "welcome123",
  "admin123",
  "admin1234",
  "iloveyou1",
  "abc12345",
  "11111111",
  "00000000",
  "bayanframes",
  "bayanstudio",
  "bayan123",
  "bayan1234",
  "changeme1",
]);

function scryptAsync(
  password: string,
  salt: string,
  keylen: number,
  options?: crypto.ScryptOptions
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options || {}, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

// --- RFC 4648 Base32 + RFC 6238 TOTP (6-digit, 30s period, HMAC-SHA1) ---
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function toBase32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function fromBase32(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function generateTotpAtStep(secretBase32: string, step: number): string {
  const key = fromBase32(secretBase32);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(step));
  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

function verifyTotpCode(
  secretBase32: string,
  userCode: string
): { valid: boolean; matchedStep: number | null } {
  const cleanCode = userCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleanCode)) return { valid: false, matchedStep: null };
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  // Allow +/- 1 30s drift step for clock skew
  for (let offset = -1; offset <= 1; offset++) {
    const step = currentStep + offset;
    const expected = generateTotpAtStep(secretBase32, step);
    if (
      expected.length === cleanCode.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(cleanCode))
    ) {
      return { valid: true, matchedStep: step };
    }
  }
  return { valid: false, matchedStep: null };
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  const PORT = Number(process.env.PORT) || 3000;
  const IS_PROD = process.env.NODE_ENV === "production";
  const HAS_TURNSTILE = Boolean(
    process.env.TURNSTILE_SECRET_KEY?.trim() || process.env.VITE_TURNSTILE_SITE_KEY?.trim()
  );
  const STRICT_FRAMES = String(process.env.STRICT_FRAME_ANCESTORS || "").toLowerCase() === "true";

  // 1. Strict HTTP Security Headers Middleware
  app.use((req, res, next) => {
    const isHttps =
      req.secure || String(req.headers["x-forwarded-proto"] || "").toLowerCase().includes("https");

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"
    );
    res.setHeader("X-DNS-Prefetch-Control", "off");
    res.setHeader("X-Download-Options", "noopen");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    res.setHeader("Origin-Agent-Cluster", "?1");

    if (isHttps) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    }

    const turnstileOrigin = HAS_TURNSTILE ? " https://challenges.cloudflare.com" : "";
    const scriptSrc =
      (IS_PROD ? "script-src 'self'" : "script-src 'self' 'unsafe-inline'") +
      " https://apis.google.com" +
      turnstileOrigin;
    const frameAncestors = STRICT_FRAMES
      ? "frame-ancestors 'self'"
      : "frame-ancestors 'self' https://aistudio.google.com https://*.aistudio.google.com https://*.googleusercontent.com";

    const cspDirectives = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self'",
      frameAncestors,
      scriptSrc,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "img-src 'self' data: blob: https:",
      "media-src 'self' data: blob: https://cdn.islamic.network https://verses.quran.com https://audio.qurancdn.com https://everyayah.com https://www.everyayah.com https://cdn.mp3quran.net",
      `connect-src 'self' ws: wss: blob: data: https://fonts.googleapis.com https://fonts.gstatic.com https://api.quran.com https://api.alquran.cloud https://www.mp3quran.net https://mp3quran.net https://cdn.mp3quran.net https://everyayah.com https://www.everyayah.com https://cdn.islamic.network https://verses.quran.com https://audio.qurancdn.com https://cdn.jsdelivr.net https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://firestore.googleapis.com https://firebase.googleapis.com https://firebaseinstallations.googleapis.com https://apis.google.com https://*.firebaseapp.com${turnstileOrigin}`,
      `frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://appleid.apple.com https://github.com${turnstileOrigin}`,
      "worker-src 'self' blob:",
      ...(isHttps && IS_PROD ? ["upgrade-insecure-requests"] : []),
    ];
    res.setHeader("Content-Security-Policy", cspDirectives.join("; "));
    next();
  });

  // 2. Null-byte, Hidden Config Probe, and HTTP Parameter Pollution (HPP) Firewall
  const BLOCKED_EXACT_PATHS = new Set([
    "/server.ts",
    "/server.cjs",
    "/server.cjs.map",
    "/package.json",
    "/package-lock.json",
    "/bun.lock",
    "/metadata.json",
    "/tsconfig.json",
    "/vite.config.ts",
    "/eslint.config.js",
    "/firestore.rules",
    "/firestore.rules.test.ts",
    "/firebase-blueprint.json",
    "/firebase-applet-config.json",
    "/security_spec.md",
    "/.htaccess",
    "/.htpasswd",
    "/.gitignore",
  ]);
  const BLOCKED_EXTENSIONS = [".rules", ".bak", ".sql", ".log", ".swp", ".orig"];

  app.use((req, res, next) => {
    if (req.originalUrl.includes("\0") || req.originalUrl.toLowerCase().includes("%00")) {
      return res.status(400).end();
    }
    const reqPath = req.path.toLowerCase();
    const isSensitiveDotProbe =
      reqPath.startsWith("/.auth-data") ||
      reqPath.startsWith("/.git") ||
      reqPath.startsWith("/.env") ||
      reqPath.startsWith("/.vscode") ||
      reqPath.startsWith("/.aistudio") ||
      reqPath === "/.ds_store" ||
      reqPath.endsWith("/.ds_store");
    const isViteDevJsonModuleImport =
      !IS_PROD &&
      reqPath === "/firebase-applet-config.json" &&
      Object.prototype.hasOwnProperty.call(req.query, "import");
    const hasBlockedExt = BLOCKED_EXTENSIONS.some((ext) => reqPath.endsWith(ext));
    if (
      !isViteDevJsonModuleImport &&
      (isSensitiveDotProbe ||
        hasBlockedExt ||
        BLOCKED_EXACT_PATHS.has(reqPath) ||
        (IS_PROD &&
          (reqPath.endsWith(".map") ||
            reqPath === "/types.ts" ||
            reqPath === "/app.tsx" ||
            reqPath === "/index.tsx" ||
            reqPath.startsWith("/src/") ||
            reqPath.startsWith("/components/"))))
    ) {
      return res.status(404).end();
    }
    // Reject duplicate array query parameters (HPP defense on API routes)
    if (reqPath.startsWith("/api/")) {
      res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      for (const val of Object.values(req.query)) {
        if (Array.isArray(val)) {
          return res.status(400).json({ error: "Duplicate query parameters are not permitted." });
        }
      }
      // Enforce JSON Content-Type on state-changing API requests carrying a body
      if (["POST", "PUT", "PATCH"].includes(req.method)) {
        const contentLen = Number(req.headers["content-length"] || "0");
        const hasChunked = Boolean(req.headers["transfer-encoding"]);
        const ct = String(req.headers["content-type"] || "").toLowerCase();
        if ((contentLen > 0 || hasChunked) && !ct.startsWith("application/json")) {
          return res.status(415).json({ error: "Content-Type must be application/json." });
        }
      }
    }
    next();
  });

  // 3. Per-route strict payload size limits (16kb on auth/health, 2mb on AI proxy routes)
  const smallJsonParser = express.json({ limit: "16kb" });
  const aiJsonParser = express.json({ limit: "2mb" });

  app.use((req, res, next) => {
    if (req.path.startsWith("/api/auth")) {
      return smallJsonParser(req, res, next);
    }
    if (req.path.startsWith("/api/")) {
      return aiJsonParser(req, res, next);
    }
    next();
  });

  app.use((req, _res, next) => {
    if (req.body && typeof req.body === "object") {
      req.body = stripHttpOptions(req.body);
    }
    next();
  });

  // 3b. Strict CORS Middleware (only same-origin or explicit ALLOWED_ORIGINS; no wildcard *)
  const configuredOrigins = new Set(
    String(process.env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((s) => s.trim().replace(/\/+$/, "").toLowerCase())
      .filter(Boolean)
  );

  function isOriginAllowed(originHeader: string, req: express.Request): boolean {
    try {
      const parsed = new URL(originHeader);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
      const normalizedOrigin = `${parsed.protocol}//${parsed.host}`.toLowerCase();
      const rawHost = String(req.headers["x-forwarded-host"] || req.headers.host || "")
        .split(",")[0]
        .trim()
        .toLowerCase();
      const expectedHost = /^[a-z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : "";
      if (expectedHost && parsed.host.toLowerCase() === expectedHost) {
        return true;
      }
      return configuredOrigins.has(normalizedOrigin);
    } catch {
      return false;
    }
  }

  app.use("/api", (req, res, next) => {
    const originHeader = typeof req.headers.origin === "string" ? req.headers.origin.trim() : "";
    if (originHeader) {
      if (!isOriginAllowed(originHeader, req)) {
        return res.status(403).json({ error: "Cross-origin request blocked by CORS policy." });
      }
      res.setHeader("Access-Control-Allow-Origin", originHeader);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token, Authorization");
    }
    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }
    next();
  });

  // 4. Global API rate limiter (excludes /api/health and audio routes with their own dedicated 400/min limiter)
  const globalApiLimiter = createRateLimiter(200, 60 * 1000, 3000);
  app.use("/api", async (req, res, next) => {
    if (
      req.path === "/health" ||
      req.path === "/audio-proxy" ||
      req.path === "/audio-slice" ||
      req.path === "/ayat-timing"
    ) {
      return next();
    }
    const verdict = await consumeDistributedLimit(globalApiLimiter, "global", getClientIp(req), 200, 60 * 1000);
    res.setHeader("RateLimit-Limit", "200");
    res.setHeader("RateLimit-Remaining", String(verdict.remaining));
    if (!verdict.allowed) {
      res.setHeader("Retry-After", String(verdict.retryAfterSec));
      return res.status(429).json({
        error: "Too many requests. Please slow down and try again shortly.",
      });
    }
    next();
  });

  const publicDirPath = path.join(process.cwd(), "public");
  if (fs.existsSync(publicDirPath)) {
    app.use(
      express.static(publicDirPath, {
        dotfiles: "deny",
        index: false,
        maxAge: IS_PROD ? "7d" : 0,
      })
    );
  }

  for (const dir of ["examples", "assets", "public"]) {
    const dirPath = path.join(process.cwd(), dir);
    if (fs.existsSync(dirPath)) {
      app.use(
        `/${dir}`,
        express.static(dirPath, {
          dotfiles: "deny",
          index: false,
          maxAge: IS_PROD ? "7d" : 0,
        })
      );
    }
  }

  function resolvePublicOrigin(req: express.Request): string {
    const envUrl = String(process.env.APP_URL || "").trim().replace(/\/+$/, "");
    if (/^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(envUrl)) {
      return envUrl;
    }
    const rawHost = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim();
    const safeHost = /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(rawHost) ? rawHost : `localhost:${PORT}`;
    const isHttps =
      req.secure || String(req.headers["x-forwarded-proto"] || "").toLowerCase().includes("https");
    return `${isHttps ? "https" : "http"}://${safeHost}`;
  }

  app.get("/robots.txt", (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get("/sitemap.xml", (req, res) => {
    const origin = resolvePublicOrigin(req);
    const today = new Date().toISOString().split("T")[0];
    const entries = SEO_INDEXABLE_ROUTES.map((routePath) => {
      const loc = `${origin}${routePath === "/" ? "/" : routePath}`;
      const priority = routePath === "/" ? "1.0" : routePath === "/studio" ? "0.9" : "0.5";
      const freq = routePath === "/" || routePath === "/studio" ? "weekly" : "monthly";
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
    }).join("\n");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`
    );
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // --- Authentication, Encrypted 2FA Secrets, Stateful Sessions & Audit Log ---
  interface StoredUser {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    tokenVersion: number;
    totpEnabled?: boolean;
    totpSecretEnc?: string;
    pendingTotpSecretEnc?: string;
    recoveryHashes?: string[];
    lastTotpStep?: number;
    resetTokenHash?: string;
    resetTokenExpiresAt?: number;
    termsAcceptedAt?: string;
    createdAt: string;
  }

  interface StoredSession {
    jti: string;
    uid: string;
    tokenVersion: number;
    createdAt: number;
    expiresAt: number;
    ipMask?: string;
    userAgent?: string;
  }

  interface AuditEvent {
    ts: string;
    uid?: string;
    event: string;
    ip: string;
    detail?: string;
  }

  const AUTH_DIR = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(process.cwd(), ".auth-data");
  const USERS_FILE = path.join(AUTH_DIR, "users.json");
  const SESSIONS_FILE = path.join(AUTH_DIR, "sessions.json");
  const AUDIT_FILE = path.join(AUTH_DIR, "audit.json");
  const SUGGESTIONS_FILE = path.join(AUTH_DIR, "suggestions.json");
  const SECRET_FILE = path.join(AUTH_DIR, "secret.key");
  const SESSION_COOKIE_NAME = "bayan_session";
  const CSRF_COOKIE_NAME = "bayan_csrf";
  const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

  function ensureAuthDir() {
    try {
      if (!fs.existsSync(AUTH_DIR)) {
        fs.mkdirSync(AUTH_DIR, { recursive: true, mode: 0o700 });
      }
    } catch {
      // Read-only / ephemeral container filesystem
    }
  }

  function atomicWriteJson(filePath: string, data: unknown) {
    try {
      ensureAuthDir();
      const tmpPath = `${filePath}.${crypto.randomBytes(6).toString("hex")}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
      fs.renameSync(tmpPath, filePath);
    } catch {
      // Skip disk write if container FS is read-only (Redis persistence takes over when configured)
    }
  }

  function loadOrCreateSessionSecret(): Buffer {
    if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
      return crypto.createHash("sha256").update(process.env.SESSION_SECRET).digest();
    }
    try {
      ensureAuthDir();
      if (fs.existsSync(SECRET_FILE)) {
        const hex = fs.readFileSync(SECRET_FILE, "utf8").trim();
        if (hex.length >= 64) return Buffer.from(hex, "hex");
      }
      const generated = crypto.randomBytes(32);
      const tmpSecret = `${SECRET_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
      fs.writeFileSync(tmpSecret, generated.toString("hex"), { mode: 0o600 });
      fs.renameSync(tmpSecret, SECRET_FILE);
      return generated;
    } catch {
      return crypto.randomBytes(32);
    }
  }

  const SESSION_SECRET = loadOrCreateSessionSecret();
  const CSRF_SECRET = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update("bayan-csrf-subkey-v1")
    .digest();
  const AT_REST_ENC_KEY = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update("bayan-aes256gcm-totp-v1")
    .digest();
  const MFA_CHALLENGE_SECRET = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update("bayan-mfa-challenge-v1")
    .digest();
  const BOT_CHALLENGE_SECRET = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update("bayan-bot-guard-v1")
    .digest();

  function encryptAtRest(plaintext: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", AT_REST_ENC_KEY, iv);
    const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
  }

  function decryptAtRest(ciphertext: string): string | null {
    const parts = ciphertext.split(".");
    if (parts.length !== 3) return null;
    try {
      const iv = Buffer.from(parts[0], "base64url");
      const tag = Buffer.from(parts[1], "base64url");
      const enc = Buffer.from(parts[2], "base64url");
      const decipher = crypto.createDecipheriv("aes-256-gcm", AT_REST_ENC_KEY, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
    } catch {
      return null;
    }
  }

  function hashRecoveryCode(uid: string, code: string): string {
    const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    return crypto.createHmac("sha256", SESSION_SECRET).update(`${uid}:${normalized}`).digest("hex");
  }

  function loadAuditLog(): AuditEvent[] {
    try {
      if (!fs.existsSync(AUDIT_FILE)) return [];
      const parsed = JSON.parse(fs.readFileSync(AUDIT_FILE, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  let auditEvents: AuditEvent[] = loadAuditLog();

  function recordAudit(event: string, req: express.Request, uid?: string, detail?: string) {
    auditEvents.push({
      ts: new Date().toISOString(),
      uid,
      event,
      ip: maskIp(getClientIp(req)),
      detail,
    });
    if (auditEvents.length > 1000) {
      auditEvents.splice(0, auditEvents.length - 1000);
    }
    atomicWriteJson(AUDIT_FILE, auditEvents);
    if (HAS_UPSTASH) {
      void upstashCommand(["SET", "bayan:audit:v1", JSON.stringify(auditEvents)]);
    }
  }

  let cachedUsersList: StoredUser[] | null = null;

  function readUsersFromDisk(): StoredUser[] {
    try {
      if (!fs.existsSync(USERS_FILE)) return [];
      const raw = fs.readFileSync(USERS_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((u) => ({
        ...u,
        tokenVersion: typeof u.tokenVersion === "number" ? u.tokenVersion : 1,
      }));
    } catch {
      return [];
    }
  }

  function loadUsers(): StoredUser[] {
    if (cachedUsersList) return [...cachedUsersList];
    cachedUsersList = readUsersFromDisk();
    return [...cachedUsersList];
  }

  function saveUsers(users: StoredUser[]) {
    cachedUsersList = [...users];
    atomicWriteJson(USERS_FILE, users);
    if (HAS_UPSTASH) {
      void upstashCommand(["SET", "bayan:users:v1", JSON.stringify(users)]);
    }
  }

  function loadSessions(): Map<string, StoredSession> {
    const map = new Map<string, StoredSession>();
    try {
      if (!fs.existsSync(SESSIONS_FILE)) return map;
      const raw = fs.readFileSync(SESSIONS_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return map;
      const now = Date.now();
      for (const s of parsed) {
        if (
          s &&
          typeof s.jti === "string" &&
          typeof s.uid === "string" &&
          typeof s.expiresAt === "number" &&
          s.expiresAt > now
        ) {
          map.set(s.jti, {
            jti: s.jti,
            uid: s.uid,
            tokenVersion: typeof s.tokenVersion === "number" ? s.tokenVersion : 1,
            createdAt: typeof s.createdAt === "number" ? s.createdAt : now,
            expiresAt: s.expiresAt,
          });
        }
      }
    } catch {
      // ignore corrupted session file
    }
    return map;
  }

  const activeSessions = loadSessions();

  let cachedSuggestionsList: StoredSuggestion[] | null = null;

  interface StoredSuggestion {
    id: string;
    category: string;
    message: string;
    contact?: string;
    uid?: string;
    ipMask: string;
    createdAt: string;
    deliveredVia?: string[];
  }

  function readSuggestionsFromDisk(): StoredSuggestion[] {
    try {
      if (!fs.existsSync(SUGGESTIONS_FILE)) return [];
      const parsed = JSON.parse(fs.readFileSync(SUGGESTIONS_FILE, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function loadSuggestions(): StoredSuggestion[] {
    if (cachedSuggestionsList) return [...cachedSuggestionsList];
    cachedSuggestionsList = readSuggestionsFromDisk();
    return [...cachedSuggestionsList];
  }

  function saveSuggestions(list: StoredSuggestion[]) {
    cachedSuggestionsList = [...list];
    atomicWriteJson(SUGGESTIONS_FILE, list);
    if (HAS_UPSTASH) {
      void upstashCommand(["SET", "bayan:suggestions:v1", JSON.stringify(list)]);
    }
  }

  if (HAS_UPSTASH) {
    try {
      const res = await upstashPipeline([
        ["GET", "bayan:users:v1"],
        ["GET", "bayan:sessions:v1"],
        ["GET", "bayan:audit:v1"],
        ["GET", "bayan:suggestions:v1"],
      ]);
      if (res) {
        if (typeof res[0] === "string") {
          const parsedUsers = JSON.parse(res[0]);
          if (Array.isArray(parsedUsers)) {
            cachedUsersList = parsedUsers.map((u) => ({
              ...u,
              tokenVersion: typeof u.tokenVersion === "number" ? u.tokenVersion : 1,
            }));
          }
        }
        if (typeof res[1] === "string") {
          const parsedSess = JSON.parse(res[1]);
          if (Array.isArray(parsedSess)) {
            const now = Date.now();
            activeSessions.clear();
            for (const s of parsedSess) {
              if (s && typeof s.jti === "string" && typeof s.uid === "string" && s.expiresAt > now) {
                activeSessions.set(s.jti, s);
              }
            }
          }
        }
        if (typeof res[2] === "string") {
          const parsedAudit = JSON.parse(res[2]);
          if (Array.isArray(parsedAudit)) {
            auditEvents = parsedAudit;
          }
        }
        if (typeof res[3] === "string") {
          const parsedSuggestions = JSON.parse(res[3]);
          if (Array.isArray(parsedSuggestions)) {
            cachedSuggestionsList = parsedSuggestions;
          }
        }
      }
    } catch {
      // non-fatal Redis hydration error
    }
  }

  function persistSessions() {
    const now = Date.now();
    const list: StoredSession[] = [];
    for (const [jti, s] of activeSessions.entries()) {
      if (s.expiresAt <= now) {
        activeSessions.delete(jti);
      } else {
        list.push(s);
      }
    }
    if (list.length > 2000) {
      list.sort((a, b) => a.createdAt - b.createdAt);
      const excess = list.length - 2000;
      for (let i = 0; i < excess; i++) {
        activeSessions.delete(list[i].jti);
      }
      list.splice(0, excess);
    }
    try {
      atomicWriteJson(SESSIONS_FILE, list);
      if (HAS_UPSTASH) {
        void upstashCommand(["SET", "bayan:sessions:v1", JSON.stringify(list)]);
      }
    } catch (err) {
      console.error("[Auth] Failed to persist sessions:", err);
    }
  }

  function revokeSession(jti: string) {
    if (activeSessions.delete(jti)) {
      persistSessions();
    }
  }

  function revokeAllUserSessions(uid: string) {
    let changed = false;
    for (const [jti, s] of activeSessions.entries()) {
      if (s.uid === uid) {
        activeSessions.delete(jti);
        changed = true;
      }
    }
    if (changed) persistSessions();
  }

  function sessionPublicId(jti: string): string {
    return crypto.createHmac("sha256", SESSION_SECRET).update(`sid:${jti}`).digest("hex").slice(0, 16);
  }

  function summarizeUserAgent(req: express.Request): string {
    const ua = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : "";
    if (!ua) return "Browser";
    const browser = ua.includes("Edg/")
      ? "Edge"
      : ua.includes("Chrome/") && !ua.includes("Chromium/")
      ? "Chrome"
      : ua.includes("Firefox/")
      ? "Firefox"
      : ua.includes("Safari/") && !ua.includes("Chrome/")
      ? "Safari"
      : "Browser";
    const os = ua.includes("iPhone") || ua.includes("iPad")
      ? "iOS"
      : ua.includes("Android")
      ? "Android"
      : ua.includes("Mac OS X")
      ? "macOS"
      : ua.includes("Windows")
      ? "Windows"
      : ua.includes("Linux")
      ? "Linux"
      : "Device";
    return `${browser} · ${os}`;
  }

  function hashUserAgent(req: express.Request): string {
    const ua = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"].trim() : "";
    return crypto.createHash("sha256").update(ua).digest("base64url").slice(0, 16);
  }

  function listUserSessions(uid: string, currentJti: string) {
    const now = Date.now();
    const result: Array<{
      id: string;
      isCurrent: boolean;
      ip: string;
      device: string;
      createdAt: number;
      expiresAt: number;
    }> = [];
    for (const s of activeSessions.values()) {
      if (s.uid === uid && s.expiresAt > now) {
        result.push({
          id: sessionPublicId(s.jti),
          isCurrent: s.jti === currentJti,
          ip: s.ipMask || "masked",
          device: s.userAgent || "Browser",
          createdAt: s.createdAt,
          expiresAt: s.expiresAt,
        });
      }
    }
    return result.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || b.createdAt - a.createdAt);
  }

  function revokeUserSessionByPublicId(uid: string, publicId: string): boolean {
    for (const [jti, s] of activeSessions.entries()) {
      if (s.uid === uid && sessionPublicId(jti) === publicId) {
        activeSessions.delete(jti);
        persistSessions();
        return true;
      }
    }
    return false;
  }

  function countUserSessions(uid: string): number {
    const now = Date.now();
    let count = 0;
    for (const s of activeSessions.values()) {
      if (s.uid === uid && s.expiresAt > now) count += 1;
    }
    return count;
  }

  const SCRYPT_N = 32768;
  const SCRYPT_R = 8;
  const SCRYPT_P = 1;
  const SCRYPT_MAXMEM = 64 * 1024 * 1024;

  async function hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = await scryptAsync(password, salt, 64, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: SCRYPT_MAXMEM,
    });
    return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString("hex")}`;
  }

  async function verifyPassword(
    password: string,
    stored: string
  ): Promise<{ valid: boolean; needsRehash: boolean }> {
    try {
      if (stored.startsWith("scrypt$")) {
        const parts = stored.split("$");
        if (parts.length !== 6) return { valid: false, needsRehash: false };
        const n = Number(parts[1]);
        const r = Number(parts[2]);
        const p = Number(parts[3]);
        const salt = parts[4];
        const hashHex = parts[5];
        if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p) || !salt || !hashHex) {
          return { valid: false, needsRehash: false };
        }
        const expected = Buffer.from(hashHex, "hex");
        const actual = await scryptAsync(password, salt, 64, {
          N: n,
          r,
          p,
          maxmem: SCRYPT_MAXMEM,
        });
        const valid = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
        return { valid, needsRehash: valid && n < SCRYPT_N };
      }

      const [salt, hashHex] = stored.split(":");
      if (!salt || !hashHex) return { valid: false, needsRehash: false };
      const expected = Buffer.from(hashHex, "hex");
      const actual = await scryptAsync(password, salt, 64);
      const valid = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
      return { valid, needsRehash: valid };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  function validatePasswordStrength(password: string, email: string, name?: string): string | null {
    if (password.length < 8 || password.length > 128) {
      return "Password must be between 8 and 128 characters.";
    }
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
      return "Password must include both uppercase and lowercase letters.";
    }
    if (!/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)) {
      return "Password must include at least one number or special symbol.";
    }
    if (/(.)\1{3,}/.test(password)) {
      return "Password cannot contain 4 or more repeated identical characters.";
    }
    const lowered = password.toLowerCase();
    if (COMMON_PASSWORDS.has(lowered)) {
      return "This password is too common. Please choose a stronger password.";
    }
    const weakSequences = ["12345", "54321", "qwerty", "asdfg", "zxcvb", "abcde"];
    if (weakSequences.some((seq) => lowered.includes(seq))) {
      return "Password cannot contain obvious keyboard or number sequences.";
    }
    const emailLocal = email.split("@")[0]?.toLowerCase() || "";
    if (emailLocal.length >= 4 && lowered.includes(emailLocal)) {
      return "Password cannot contain your email username.";
    }
    const trimmedName = (name || "").trim().toLowerCase();
    if (trimmedName.length >= 4 && lowered.includes(trimmedName)) {
      return "Password cannot contain your name.";
    }
    return null;
  }

  function signSessionToken(payload: {
    jti: string;
    uid: string;
    email: string;
    name: string;
    tv: number;
    iat: number;
    exp: number;
  }): string {
    const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
    return `${encoded}.${sig}`;
  }

  function verifySessionToken(
    token: string
  ): { jti: string; uid: string; email: string; name: string; tv: number } | null {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    try {
      const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest();
      const actualSig = Buffer.from(sig, "base64url");
      if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
        return null;
      }
      const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
      if (
        !parsed ||
        typeof parsed.jti !== "string" ||
        typeof parsed.uid !== "string" ||
        typeof parsed.email !== "string" ||
        typeof parsed.exp !== "number"
      ) {
        return null;
      }
      if (Date.now() > parsed.exp) {
        activeSessions.delete(parsed.jti);
        return null;
      }
      const sessionRec = activeSessions.get(parsed.jti);
      if (!sessionRec || sessionRec.uid !== parsed.uid || sessionRec.expiresAt <= Date.now()) {
        return null;
      }
      const tv = typeof parsed.tv === "number" ? parsed.tv : 1;
      if (sessionRec.tokenVersion !== tv) {
        return null;
      }
      const users = loadUsers();
      const user = users.find((u) => u.id === parsed.uid);
      if (!user || user.tokenVersion !== tv) {
        activeSessions.delete(parsed.jti);
        return null;
      }
      return {
        jti: parsed.jti,
        uid: user.id,
        email: user.email,
        name: user.name,
        tv,
      };
    } catch {
      return null;
    }
  }

  const usedMfaChallenges = new BoundedMap<string, number>(2000);

  function signMfaChallenge(payload: {
    jti: string;
    uid: string;
    tv: number;
    rememberMe: boolean;
    ip: string;
    ua: string;
    exp: number;
  }): string {
    const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = crypto.createHmac("sha256", MFA_CHALLENGE_SECRET).update(encoded).digest("base64url");
    return `${encoded}.${sig}`;
  }

  function verifyMfaChallenge(
    token: string,
    ip: string,
    ua: string
  ): { jti: string; uid: string; tv: number; rememberMe: boolean; exp: number } | null {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    try {
      const expectedSig = crypto.createHmac("sha256", MFA_CHALLENGE_SECRET).update(encoded).digest();
      const actualSig = Buffer.from(sig, "base64url");
      if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
        return null;
      }
      const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
      if (
        !parsed ||
        typeof parsed.jti !== "string" ||
        typeof parsed.uid !== "string" ||
        typeof parsed.ua !== "string" ||
        typeof parsed.exp !== "number"
      ) {
        return null;
      }
      if (Date.now() > parsed.exp) return null;
      if (parsed.ip !== ip || parsed.ua !== ua) return null;
      const spentUntil = usedMfaChallenges.get(parsed.jti);
      if (spentUntil && spentUntil > Date.now()) return null;
      return {
        jti: parsed.jti,
        uid: parsed.uid,
        tv: typeof parsed.tv === "number" ? parsed.tv : 1,
        rememberMe: Boolean(parsed.rememberMe),
        exp: parsed.exp,
      };
    } catch {
      return null;
    }
  }

  function parseCookie(req: express.Request, name: string): string | null {
    const header = req.headers.cookie;
    if (!header) return null;
    for (const part of header.split(";")) {
      const eqIdx = part.indexOf("=");
      if (eqIdx === -1) continue;
      const k = part.slice(0, eqIdx).trim();
      if (k === name) {
        try {
          return decodeURIComponent(part.slice(eqIdx + 1).trim());
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  function isRequestHttps(req: express.Request): boolean {
    const xfProto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
    const origin = String(req.headers.origin || "").toLowerCase();
    const referer = String(req.headers.referer || "").toLowerCase();
    return (
      req.secure ||
      xfProto.includes("https") ||
      origin.startsWith("https://") ||
      referer.startsWith("https://")
    );
  }

  function appendSetCookie(res: express.Response, cookieValue: string) {
    const prev = res.getHeader("Set-Cookie");
    if (!prev) {
      res.setHeader("Set-Cookie", cookieValue);
    } else if (Array.isArray(prev)) {
      res.setHeader("Set-Cookie", [...prev, cookieValue]);
    } else {
      res.setHeader("Set-Cookie", [String(prev), cookieValue]);
    }
  }

  function issueCsrfToken(req: express.Request, res: express.Response): string {
    const nonce = crypto.randomBytes(24).toString("base64url");
    const sig = crypto.createHmac("sha256", CSRF_SECRET).update(nonce).digest("base64url");
    const token = `${nonce}.${sig}`;
    const isHttps = isRequestHttps(req);
    const attrs = [
      `${CSRF_COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      isHttps ? "SameSite=None" : "SameSite=Lax",
      isHttps ? "Secure" : "",
      isHttps ? "Partitioned" : "",
      "Max-Age=43200",
    ].filter(Boolean);
    appendSetCookie(res, attrs.join("; "));
    return token;
  }

  function verifyCsrfTokenFormat(token: string): boolean {
    const parts = token.split(".");
    if (parts.length !== 2) return false;
    const [nonce, sig] = parts;
    if (!nonce || nonce.length < 16 || !sig) return false;
    try {
      const expected = crypto.createHmac("sha256", CSRF_SECRET).update(nonce).digest();
      const actual = Buffer.from(sig, "base64url");
      return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
    } catch {
      return false;
    }
  }

  function verifyCsrfAndOrigin(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    const originHeader = typeof req.headers.origin === "string" ? req.headers.origin.trim() : "";
    const refererHeader = typeof req.headers.referer === "string" ? req.headers.referer.trim() : "";
    const secFetchSite =
      typeof req.headers["sec-fetch-site"] === "string"
        ? req.headers["sec-fetch-site"].trim().toLowerCase()
        : "";

    if (secFetchSite === "cross-site") {
      const originAllowedExplicitly = Boolean(
        originHeader && configuredOrigins.has(originHeader.replace(/\/+$/, "").toLowerCase())
      );
      if (!originAllowedExplicitly) {
        recordAudit("CSRF_FETCH_METADATA_BLOCKED", req, undefined, originHeader.slice(0, 120));
        return res.status(403).json({ error: "Cross-site request blocked." });
      }
    }

    let hasVerifiedSameOrigin = false;

    if (originHeader) {
      if (!isOriginAllowed(originHeader, req)) {
        recordAudit("CSRF_ORIGIN_BLOCKED", req, undefined, originHeader.slice(0, 120));
        return res.status(403).json({ error: "Cross-origin request blocked." });
      }
      hasVerifiedSameOrigin = true;
    } else if (refererHeader) {
      try {
        const refOrigin = new URL(refererHeader).origin;
        if (!isOriginAllowed(refOrigin, req)) {
          recordAudit("CSRF_REFERER_BLOCKED", req, undefined, refOrigin.slice(0, 120));
          return res.status(403).json({ error: "Cross-origin referer blocked." });
        }
        hasVerifiedSameOrigin = true;
      } catch {
        return res.status(403).json({ error: "Invalid request referer." });
      }
    }

    const headerToken =
      typeof req.headers["x-csrf-token"] === "string" ? req.headers["x-csrf-token"].trim() : "";
    const cookieToken = parseCookie(req, CSRF_COOKIE_NAME) || "";

    if (!headerToken || !verifyCsrfTokenFormat(headerToken)) {
      recordAudit("CSRF_TOKEN_MISMATCH", req);
      return res.status(403).json({
        error: "Security token missing or expired. Please refresh and try again.",
      });
    }

    if (cookieToken) {
      if (
        headerToken.length !== cookieToken.length ||
        !crypto.timingSafeEqual(Buffer.from(headerToken), Buffer.from(cookieToken))
      ) {
        recordAudit("CSRF_TOKEN_MISMATCH", req);
        return res.status(403).json({
          error: "Security token missing or expired. Please refresh and try again.",
        });
      }
    } else if (!hasVerifiedSameOrigin) {
      // If browser blocked the CSRF cookie in a cross-site iframe, still allow HMAC-verified
      // custom X-CSRF-Token headers only when Origin/Referer was strictly verified.
      recordAudit("CSRF_TOKEN_MISMATCH", req);
      return res.status(403).json({
        error: "Security token missing or expired. Please refresh and try again.",
      });
    }

    next();
  }

  function setSessionCookie(
    req: express.Request,
    res: express.Response,
    user: StoredUser,
    rememberMe: boolean
  ): void {
    const now = Date.now();
    const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const jti = crypto.randomUUID();
    const expiresAt = now + ttlMs;

    activeSessions.set(jti, {
      jti,
      uid: user.id,
      tokenVersion: user.tokenVersion,
      createdAt: now,
      expiresAt,
      ipMask: maskIp(getClientIp(req)),
      userAgent: summarizeUserAgent(req),
    });
    persistSessions();

    const token = signSessionToken({
      jti,
      uid: user.id,
      email: user.email,
      name: user.name,
      tv: user.tokenVersion,
      iat: now,
      exp: expiresAt,
    });

    const isHttps = isRequestHttps(req);
    const attrs = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      "HttpOnly",
      isHttps ? "SameSite=None" : "SameSite=Lax",
      rememberMe ? `Max-Age=${Math.floor(ttlMs / 1000)}` : "",
      isHttps ? "Secure" : "",
      isHttps ? "Partitioned" : "",
    ].filter(Boolean);
    appendSetCookie(res, attrs.join("; "));
    issueCsrfToken(req, res);
  }

  function clearSessionCookie(req: express.Request, res: express.Response) {
    const isHttps = isRequestHttps(req);
    const attrs = [
      `${SESSION_COOKIE_NAME}=`,
      "Path=/",
      "HttpOnly",
      isHttps ? "SameSite=None" : "SameSite=Lax",
      "Max-Age=0",
      isHttps ? "Secure" : "",
      isHttps ? "Partitioned" : "",
    ].filter(Boolean);
    appendSetCookie(res, attrs.join("; "));
  }

  function extractSessionToken(req: express.Request): string | null {
    return parseCookie(req, SESSION_COOKIE_NAME);
  }

  async function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
    const authHeader = typeof req.headers.authorization === "string" ? req.headers.authorization.trim() : "";
    if (authHeader.startsWith("Bearer ") && firebaseAdminAuth) {
      const idToken = authHeader.slice("Bearer ".length).trim();
      if (idToken) {
        try {
          const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
          (req as any).authSession = {
            uid: decoded.uid,
            email: typeof decoded.email === "string" ? decoded.email : "",
            name: typeof decoded.name === "string" ? decoded.name : decoded.email || "User",
            jti: "firebase",
          };
          return next();
        } catch {
          return res.status(401).json({ error: "Invalid or expired Firebase authentication token." });
        }
      }
    }

    const token = extractSessionToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return res.status(401).json({ error: "Authentication required. Please sign in." });
    }
    (req as any).authSession = session;
    next();
  }

  function setNoCache(res: express.Response) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
  }

  // Multi-tier rate limiters
  const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
  const loginPairLimiter = createRateLimiter(6, LOCKOUT_WINDOW_MS, 2000);
  const loginEmailLimiter = createRateLimiter(12, LOCKOUT_WINDOW_MS, 2000);
  const loginIpLimiter = createRateLimiter(30, LOCKOUT_WINDOW_MS, 2000);
  const mfaLimiter = createRateLimiter(6, 5 * 60 * 1000, 1500);
  const registerIpLimiter = createRateLimiter(6, LOCKOUT_WINDOW_MS, 1000);
  const forgotIpLimiter = createRateLimiter(6, LOCKOUT_WINDOW_MS, 1000);
  const changePwLimiter = createRateLimiter(6, LOCKOUT_WINDOW_MS, 1000);
  const suggestionIpLimiter = createRateLimiter(5, LOCKOUT_WINDOW_MS, 1500);
  const audioProxyLimiter = createRateLimiter(400, 60 * 1000, 2000);
  const aiLimiter = createRateLimiter(20, 60 * 1000, 1000);
  const aiDailyUserLimiter = createRateLimiter(50, 24 * 60 * 60 * 1000, 5000);
  const aiDailyGlobalLimiter = createRateLimiter(200, 24 * 60 * 60 * 1000, 5);

  const BOT_MIN_ELAPSED_MS = 600;
  const BOT_MAX_AGE_MS = 4 * 60 * 60 * 1000;
  const usedBotNonces = new BoundedMap<string, number>(6000);

  function issueBotChallengeToken(): string {
    const issuedAt = Date.now().toString(36);
    const nonce = crypto.randomBytes(12).toString("base64url");
    const payload = `${issuedAt}.${nonce}`;
    const sig = crypto.createHmac("sha256", BOT_CHALLENGE_SECRET).update(payload).digest("base64url");
    return `${payload}.${sig}`;
  }

  function verifyAndConsumeBotChallengeToken(token: string): boolean {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const [issuedAtStr, nonce, sig] = parts;
    if (!issuedAtStr || !nonce || !sig) return false;
    const payload = `${issuedAtStr}.${nonce}`;
    try {
      const expected = crypto.createHmac("sha256", BOT_CHALLENGE_SECRET).update(payload).digest();
      const actual = Buffer.from(sig, "base64url");
      if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
        return false;
      }
      const issuedAt = parseInt(issuedAtStr, 36);
      if (!Number.isFinite(issuedAt)) return false;
      const now = Date.now();
      const age = now - issuedAt;
      if (age < BOT_MIN_ELAPSED_MS || age > BOT_MAX_AGE_MS) {
        return false;
      }
      const spentUntil = usedBotNonces.get(nonce);
      if (spentUntil && spentUntil > now) {
        return false;
      }
      usedBotNonces.set(nonce, issuedAt + BOT_MAX_AGE_MS);
      return true;
    } catch {
      return false;
    }
  }

  function requirePlainObjectBody(req: express.Request, res: express.Response, next: express.NextFunction) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Invalid request body." });
    }
    next();
  }

  async function verifyBotProtection(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    // 1. Honeypot trap (must remain empty)
    const honeypot = typeof req.body?.website === "string" ? req.body.website.trim() : "";
    if (honeypot.length > 0) {
      recordAudit("BOT_HONEYPOT_BLOCKED", req);
      return res.status(403).json({ error: "Automated submission rejected." });
    }

    // 2. Single-use signed timing challenge token
    const botToken = typeof req.body?._botToken === "string" ? req.body._botToken.trim() : "";
    if (!botToken || !verifyAndConsumeBotChallengeToken(botToken)) {
      recordAudit("BOT_TIMING_BLOCKED", req);
      return res.status(403).json({
        error: "Security verification timed out or submitted too quickly. Please try again.",
      });
    }

    // 3. Optional Cloudflare Turnstile verification if TURNSTILE_SECRET_KEY is configured
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
    if (turnstileSecret) {
      const cfToken =
        typeof req.body?._turnstileToken === "string" ? req.body._turnstileToken.trim() : "";
      if (!cfToken) {
        return res.status(403).json({ error: "Human verification challenge is required." });
      }
      try {
        const form = new URLSearchParams({
          secret: turnstileSecret,
          response: cfToken,
          remoteip: getClientIp(req),
        });
        const cfRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: form.toString(),
          signal: AbortSignal.timeout(5000),
        });
        const cfData = (await cfRes.json().catch(() => null)) as { success?: boolean } | null;
        if (!cfData?.success) {
          recordAudit("BOT_TURNSTILE_FAILED", req);
          return res.status(403).json({ error: "Human verification failed. Please retry." });
        }
      } catch {
        return res.status(503).json({ error: "Unable to complete human verification right now." });
      }
    }

    next();
  }

  app.get("/api/auth/csrf", (req, res) => {
    setNoCache(res);
    const botToken = issueBotChallengeToken();
    const existing = parseCookie(req, CSRF_COOKIE_NAME);
    if (existing && verifyCsrfTokenFormat(existing)) {
      return res.json({ csrfToken: existing, botToken });
    }
    const csrfToken = issueCsrfToken(req, res);
    return res.json({ csrfToken, botToken });
  });

  app.get("/api/auth/me", (req, res) => {
    setNoCache(res);
    const token = extractSessionToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      return res.json({ user: null, sessionCount: 0, twoFactorEnabled: false });
    }
    const user = loadUsers().find((u) => u.id === session.uid);
    return res.json({
      user: { id: session.uid, email: session.email, name: session.name },
      sessionCount: countUserSessions(session.uid),
      twoFactorEnabled: Boolean(user?.totpEnabled),
    });
  });

  app.get("/api/auth/security-events", requireAuth, (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string };
    const events = auditEvents
      .filter((e) => e.uid === session.uid)
      .slice(-10)
      .reverse();
    return res.json({ events });
  });

  app.get("/api/auth/sessions", requireAuth, (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string; jti: string };
    return res.json({ sessions: listUserSessions(session.uid, session.jti) });
  });

  app.post("/api/auth/sessions/revoke", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string; jti: string };
    const sessionId = typeof req.body?.sessionId === "string" ? req.body.sessionId.trim() : "";
    if (!sessionId || sessionId.length > 64) {
      return res.status(400).json({ error: "Invalid session identifier." });
    }
    const isCurrent = sessionPublicId(session.jti) === sessionId;
    const revoked = revokeUserSessionByPublicId(session.uid, sessionId);
    if (!revoked) {
      return res.status(404).json({ error: "Session not found or already revoked." });
    }
    if (isCurrent) {
      clearSessionCookie(req, res);
    }
    recordAudit("SESSION_REVOKED", req, session.uid, isCurrent ? "current" : "remote");
    return res.json({ ok: true, revokedCurrent: isCurrent });
  });

  app.post("/api/auth/register", verifyCsrfAndOrigin, requirePlainObjectBody, verifyBotProtection, async (req, res) => {
    setNoCache(res);
    const ipVerdict = await consumeDistributedLimit(
      registerIpLimiter,
      "register-ip",
      getClientIp(req),
      6,
      LOCKOUT_WINDOW_MS
    );
    if (!ipVerdict.allowed) {
      res.setHeader("Retry-After", String(ipVerdict.retryAfterSec));
      recordAudit("RATE_LIMIT_HIT", req, undefined, "register");
      return res.status(429).json({
        error: "Too many registration attempts. Please try again later.",
      });
    }

    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const rememberMe = Boolean(req.body?.rememberMe);
    const acceptedTerms = req.body?.acceptedTerms === true;

    if (!acceptedTerms) {
      return res.status(400).json({
        error: "Please accept the Terms & Conditions and Privacy Policy to create an account.",
      });
    }
    if (!EMAIL_RE.test(rawEmail) || rawEmail.length > 160) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    const cleanName = rawName.replace(/[\u0000-\u001F\u007F]/g, "").trim();
    if (cleanName.length > 80) {
      return res.status(400).json({ error: "Full name must be 80 characters or fewer." });
    }
    const strengthErr = validatePasswordStrength(password, rawEmail, cleanName);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }

    // Compute scrypt hash before checking email existence so response timing cannot enumerate accounts
    const passwordHash = await hashPassword(password);
    const users = loadUsers();
    if (users.some((u) => u.email === rawEmail)) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const nowIso = new Date().toISOString();
    const displayName = (cleanName || rawEmail.split("@")[0]).slice(0, 80);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name: displayName || "User",
      email: rawEmail,
      passwordHash,
      tokenVersion: 1,
      totpEnabled: false,
      termsAcceptedAt: nowIso,
      createdAt: nowIso,
    };
    users.push(newUser);
    saveUsers(users);

    setSessionCookie(req, res, newUser, rememberMe);
    recordAudit("ACCOUNT_CREATED", req, newUser.id);
    return res.status(201).json({
      user: { id: newUser.id, email: newUser.email, name: newUser.name },
    });
  });

  app.post("/api/auth/login", verifyCsrfAndOrigin, requirePlainObjectBody, verifyBotProtection, async (req, res) => {
    setNoCache(res);
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!EMAIL_RE.test(rawEmail) || !password || password.length > 128) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const clientIp = getClientIp(req);
    const pairKey = `${clientIp}:${rawEmail}`;
    const [ipCheck, emailCheck, pairCheck] = await Promise.all([
      checkDistributedLimit(loginIpLimiter, "login-ip", clientIp, 30, LOCKOUT_WINDOW_MS),
      checkDistributedLimit(loginEmailLimiter, "login-email", rawEmail, 12, LOCKOUT_WINDOW_MS),
      checkDistributedLimit(loginPairLimiter, "login-pair", pairKey, 6, LOCKOUT_WINDOW_MS),
    ]);

    if (!ipCheck.allowed || !emailCheck.allowed || !pairCheck.allowed) {
      const waitSec = Math.max(
        ipCheck.allowed ? 0 : ipCheck.retryAfterSec,
        emailCheck.allowed ? 0 : emailCheck.retryAfterSec,
        pairCheck.allowed ? 0 : pairCheck.retryAfterSec
      );
      res.setHeader("Retry-After", String(waitSec));
      recordAudit("RATE_LIMIT_HIT", req, undefined, "login");
      return res.status(429).json({
        error: `Too many failed sign-in attempts. Try again in ${Math.max(1, Math.ceil(waitSec / 60))} minute(s).`,
      });
    }

    const users = loadUsers();
    const matchIndex = users.findIndex((u) => u.email === rawEmail);
    const match = matchIndex >= 0 ? users[matchIndex] : undefined;
    const dummyHash = "scrypt$32768$8$1$" + "0".repeat(32) + "$" + "0".repeat(128);
    const verifyRes = await verifyPassword(password, match ? match.passwordHash : dummyHash);

    if (!match || !verifyRes.valid) {
      await Promise.all([
        consumeDistributedLimit(loginPairLimiter, "login-pair", pairKey, 6, LOCKOUT_WINDOW_MS),
        consumeDistributedLimit(loginEmailLimiter, "login-email", rawEmail, 12, LOCKOUT_WINDOW_MS),
        consumeDistributedLimit(loginIpLimiter, "login-ip", clientIp, 30, LOCKOUT_WINDOW_MS),
      ]);
      if (match) recordAudit("LOGIN_FAILED", req, match.id);
      return res.status(401).json({ error: "Invalid email or password." });
    }

    if (verifyRes.needsRehash) {
      users[matchIndex] = {
        ...match,
        passwordHash: await hashPassword(password),
      };
      saveUsers(users);
    }

    await Promise.all([
      resetDistributedLimit(loginPairLimiter, "login-pair", pairKey),
      resetDistributedLimit(loginEmailLimiter, "login-email", rawEmail),
    ]);

    // If 2FA is enabled, require TOTP / recovery code step before issuing session cookie
    if (match.totpEnabled && match.totpSecretEnc) {
      const challengeToken = signMfaChallenge({
        jti: crypto.randomUUID(),
        uid: match.id,
        tv: match.tokenVersion,
        rememberMe,
        ip: clientIp,
        ua: hashUserAgent(req),
        exp: Date.now() + 5 * 60 * 1000,
      });
      recordAudit("LOGIN_2FA_CHALLENGE", req, match.id);
      return res.json({
        requiresTwoFactor: true,
        challengeToken,
      });
    }

    setSessionCookie(req, res, match, rememberMe);
    recordAudit("LOGIN_SUCCESS", req, match.id);
    return res.json({
      user: { id: match.id, email: match.email, name: match.name },
    });
  });

  app.post("/api/auth/login-2fa", verifyCsrfAndOrigin, requirePlainObjectBody, async (req, res) => {
    setNoCache(res);
    const clientIp = getClientIp(req);
    const clientUa = hashUserAgent(req);
    const challengeToken =
      typeof req.body?.challengeToken === "string" ? req.body.challengeToken.trim() : "";
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";

    if (!challengeToken || challengeToken.length > 1024 || !code || code.length > 32) {
      return res.status(400).json({ error: "Verification code is required." });
    }

    const challenge = verifyMfaChallenge(challengeToken, clientIp, clientUa);
    if (!challenge) {
      return res.status(401).json({ error: "Verification session expired or invalid. Please sign in again." });
    }

    const mfaVerdict = await checkDistributedLimit(
      mfaLimiter,
      "mfa-attempt",
      `${clientIp}:${challenge.uid}`,
      6,
      5 * 60 * 1000
    );
    if (!mfaVerdict.allowed) {
      usedMfaChallenges.set(challenge.jti, challenge.exp);
      res.setHeader("Retry-After", String(mfaVerdict.retryAfterSec));
      recordAudit("LOGIN_2FA_LOCKED", req, challenge.uid);
      return res.status(429).json({ error: "Too many 2FA attempts. Please wait and sign in again." });
    }

    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === challenge.uid);
    const user = idx >= 0 ? users[idx] : undefined;
    if (!user || !user.totpEnabled || !user.totpSecretEnc || user.tokenVersion !== challenge.tv) {
      return res.status(401).json({ error: "Verification session expired or invalid. Please sign in again." });
    }

    const secret = decryptAtRest(user.totpSecretEnc);
    if (!secret) {
      return res.status(500).json({ error: "Unable to complete verification. Please try again." });
    }

    // Try 6-digit TOTP first (with replay protection per time step)
    const totpCheck = verifyTotpCode(secret, code);
    let verified = false;
    if (totpCheck.valid && totpCheck.matchedStep !== null) {
      if (typeof user.lastTotpStep === "number" && totpCheck.matchedStep <= user.lastTotpStep) {
        return res.status(401).json({
          error: "This verification code was already used. Wait for the next 30-second code.",
        });
      }
      users[idx] = { ...user, lastTotpStep: totpCheck.matchedStep };
      saveUsers(users);
      verified = true;
    } else if (Array.isArray(user.recoveryHashes) && user.recoveryHashes.length > 0) {
      // Fallback: single-use backup recovery code
      const candidateHash = hashRecoveryCode(user.id, code);
      const recIdx = user.recoveryHashes.findIndex(
        (h) => h.length === candidateHash.length && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(candidateHash))
      );
      if (recIdx >= 0) {
        const remaining = [...user.recoveryHashes];
        remaining.splice(recIdx, 1);
        users[idx] = { ...user, recoveryHashes: remaining };
        saveUsers(users);
        verified = true;
        recordAudit("RECOVERY_CODE_USED", req, user.id);
      }
    }

    if (!verified) {
      const afterFail = await consumeDistributedLimit(
        mfaLimiter,
        "mfa-attempt",
        `${clientIp}:${challenge.uid}`,
        6,
        5 * 60 * 1000
      );
      if (!afterFail.allowed) {
        usedMfaChallenges.set(challenge.jti, challenge.exp);
        recordAudit("LOGIN_2FA_LOCKED", req, user.id);
      } else {
        recordAudit("LOGIN_2FA_FAILED", req, user.id);
      }
      return res.status(401).json({ error: "Invalid authenticator or backup code." });
    }

    await resetDistributedLimit(mfaLimiter, "mfa-attempt", `${clientIp}:${challenge.uid}`);
    usedMfaChallenges.set(challenge.jti, challenge.exp);
    setSessionCookie(req, res, users[idx], challenge.rememberMe);
    recordAudit("LOGIN_2FA_SUCCESS", req, user.id);
    return res.json({
      user: { id: user.id, email: user.email, name: user.name },
    });
  });

  app.post("/api/auth/2fa/setup", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, async (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string; email: string };
    const limit = await consumeDistributedLimit(
      mfaLimiter,
      "2fa-setup",
      `${getClientIp(req)}:${session.uid}`,
      8,
      5 * 60 * 1000
    );
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      return res.status(429).json({ error: "Too many 2FA requests. Please wait a few minutes." });
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password) {
      return res.status(400).json({ error: "Confirm your current password to set up 2FA." });
    }

    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === session.uid);
    if (idx < 0) return res.status(404).json({ error: "Account not found." });

    const pwCheck = await verifyPassword(password, users[idx].passwordHash);
    if (!pwCheck.valid) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    const secretBase32 = toBase32(crypto.randomBytes(20));
    users[idx] = {
      ...users[idx],
      pendingTotpSecretEnc: encryptAtRest(secretBase32),
    };
    saveUsers(users);

    const issuer = encodeURIComponent("BayanFrames");
    const acct = encodeURIComponent(users[idx].email);
    const otpauthUri = `otpauth://totp/${issuer}:${acct}?secret=${secretBase32}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
    return res.json({ secretBase32, otpauthUri });
  });

  app.post("/api/auth/2fa/enable", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, async (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string };
    const limit = await consumeDistributedLimit(
      mfaLimiter,
      "2fa-enable",
      `${getClientIp(req)}:${session.uid}`,
      8,
      5 * 60 * 1000
    );
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      return res.status(429).json({ error: "Too many 2FA verification attempts. Please wait." });
    }
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";

    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === session.uid);
    if (idx < 0) return res.status(404).json({ error: "Account not found." });

    const pendingEnc = users[idx].pendingTotpSecretEnc;
    if (!pendingEnc) {
      return res.status(400).json({ error: "Start 2FA setup first before verifying a code." });
    }
    const secret = decryptAtRest(pendingEnc);
    if (!secret) {
      return res.status(500).json({ error: "Pending two-factor setup expired. Please start setup again." });
    }

    const check = verifyTotpCode(secret, code);
    if (!check.valid || check.matchedStep === null) {
      return res.status(400).json({ error: "Invalid 6-digit code. Check your authenticator time and retry." });
    }

    // Generate 8 single-use backup recovery codes (returned once, stored hashed)
    const recoveryCodes = Array.from({ length: 8 }, () =>
      `${crypto.randomBytes(3).toString("hex").toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
    );
    const recoveryHashes = recoveryCodes.map((c) => hashRecoveryCode(users[idx].id, c));

    users[idx] = {
      ...users[idx],
      totpEnabled: true,
      totpSecretEnc: pendingEnc,
      pendingTotpSecretEnc: undefined,
      recoveryHashes,
      lastTotpStep: check.matchedStep,
    };
    saveUsers(users);

    recordAudit("2FA_ENABLED", req, users[idx].id);
    return res.json({ ok: true, recoveryCodes });
  });

  app.post("/api/auth/2fa/disable", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, async (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string };
    const limit = await consumeDistributedLimit(
      mfaLimiter,
      "2fa-disable",
      `${getClientIp(req)}:${session.uid}`,
      8,
      5 * 60 * 1000
    );
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      return res.status(429).json({ error: "Too many 2FA attempts. Please wait." });
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";

    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === session.uid);
    if (idx < 0) return res.status(404).json({ error: "Account not found." });

    const pwCheck = await verifyPassword(password, users[idx].passwordHash);
    if (!pwCheck.valid) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    if (users[idx].totpEnabled && users[idx].totpSecretEnc) {
      const secret = decryptAtRest(users[idx].totpSecretEnc!);
      const check = secret ? verifyTotpCode(secret, code) : { valid: false };
      if (!check.valid) {
        return res.status(401).json({ error: "Enter a valid 6-digit authenticator code to disable 2FA." });
      }
    }

    users[idx] = {
      ...users[idx],
      totpEnabled: false,
      totpSecretEnc: undefined,
      pendingTotpSecretEnc: undefined,
      recoveryHashes: undefined,
    };
    saveUsers(users);
    recordAudit("2FA_DISABLED", req, users[idx].id);
    return res.json({ ok: true });
  });

  app.post("/api/auth/logout", verifyCsrfAndOrigin, (req, res) => {
    setNoCache(res);
    const token = extractSessionToken(req);
    const session = token ? verifySessionToken(token) : null;
    if (session) {
      revokeSession(session.jti);
      recordAudit("LOGOUT", req, session.uid);
    }
    clearSessionCookie(req, res);
    return res.json({ ok: true });
  });

  app.post("/api/auth/logout-all", verifyCsrfAndOrigin, requireAuth, (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string };
    revokeAllUserSessions(session.uid);
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === session.uid);
    if (idx >= 0) {
      users[idx] = { ...users[idx], tokenVersion: users[idx].tokenVersion + 1 };
      saveUsers(users);
    }
    clearSessionCookie(req, res);
    recordAudit("LOGOUT_ALL_DEVICES", req, session.uid);
    return res.json({ ok: true });
  });

  app.get("/api/auth/export-data", requireAuth, (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string; jti: string };
    const users = loadUsers();
    const user = users.find((u) => u.id === session.uid);
    if (!user) {
      return res.status(404).json({ error: "Account not found." });
    }
    const suggestions = loadSuggestions()
      .filter((s) => s.uid === user.id)
      .map(({ id, category, message, contact, createdAt, deliveredVia }) => ({
        id,
        category,
        message,
        contact,
        createdAt,
        deliveredVia,
      }));
    return res.json({
      exportedAt: new Date().toISOString(),
      service: "BayanFrames",
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        twoFactorEnabled: Boolean(user.totpEnabled),
        termsAcceptedAt: user.termsAcceptedAt || null,
        createdAt: user.createdAt,
      },
      activeSessions: listUserSessions(user.id, session.jti),
      securityEvents: auditEvents
        .filter((e) => e.uid === user.id)
        .slice(-25)
        .reverse(),
      suggestions,
    });
  });

  app.post("/api/auth/delete-account", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, async (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string };
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password || password.length > 128) {
      return res.status(400).json({ error: "Current password is required to delete your account." });
    }
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === session.uid);
    if (idx < 0) {
      return res.status(404).json({ error: "Account not found." });
    }
    const check = await verifyPassword(password, users[idx].passwordHash);
    if (!check.valid) {
      return res.status(401).json({ error: "Incorrect password." });
    }
    const deletedUid = users[idx].id;
    users.splice(idx, 1);
    saveUsers(users);
    revokeAllUserSessions(deletedUid);

    const remainingSuggestions = loadSuggestions().filter((s) => s.uid !== deletedUid);
    saveSuggestions(remainingSuggestions);

    clearSessionCookie(req, res);
    recordAudit("ACCOUNT_DELETED", req);
    return res.json({ ok: true });
  });

  app.post("/api/auth/change-password", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, async (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string; email: string };
    const limit = await consumeDistributedLimit(
      changePwLimiter,
      "change-pw",
      `${getClientIp(req)}:${session.uid}`,
      6,
      LOCKOUT_WINDOW_MS
    );
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      recordAudit("RATE_LIMIT_HIT", req, session.uid, "change-password");
      return res.status(429).json({
        error: "Too many password change attempts. Please wait and try again.",
      });
    }

    const currentPassword =
      typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: "Current password and new password are required." });
    }

    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === session.uid);
    if (idx < 0) {
      return res.status(404).json({ error: "Account not found." });
    }

    const check = await verifyPassword(currentPassword, users[idx].passwordHash);
    if (!check.valid) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    const strengthErr = validatePasswordStrength(newPassword, users[idx].email, users[idx].name);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ error: "New password must differ from your current password." });
    }

    const updatedUser: StoredUser = {
      ...users[idx],
      passwordHash: await hashPassword(newPassword),
      tokenVersion: users[idx].tokenVersion + 1,
    };
    users[idx] = updatedUser;
    saveUsers(users);

    revokeAllUserSessions(updatedUser.id);
    setSessionCookie(req, res, updatedUser, false);
    recordAudit("PASSWORD_CHANGED", req, updatedUser.id);
    return res.json({
      ok: true,
      user: { id: updatedUser.id, email: updatedUser.email, name: updatedUser.name },
    });
  });

  function hashResetToken(rawToken: string): string {
    return crypto.createHash("sha256").update(rawToken).digest("hex");
  }

  function escapeHtml(text: string): string {
    return text.replace(/[&<>"']/g, (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] || ch)
    );
  }

  app.post("/api/auth/forgot-password", verifyCsrfAndOrigin, requirePlainObjectBody, verifyBotProtection, async (req, res) => {
    setNoCache(res);
    const ipVerdict = await consumeDistributedLimit(
      forgotIpLimiter,
      "forgot-ip",
      getClientIp(req),
      6,
      LOCKOUT_WINDOW_MS
    );
    if (!ipVerdict.allowed) {
      res.setHeader("Retry-After", String(ipVerdict.retryAfterSec));
      recordAudit("RATE_LIMIT_HIT", req, undefined, "forgot-password");
      return res.status(429).json({
        error: "Too many password recovery requests. Please try again later.",
      });
    }
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!EMAIL_RE.test(rawEmail) || rawEmail.length > 160) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    const users = loadUsers();
    const idx = users.findIndex((u) => u.email === rawEmail);
    const rawToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = hashResetToken(rawToken);
    if (idx >= 0) {
      users[idx] = {
        ...users[idx],
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: Date.now() + 15 * 60 * 1000,
      };
      saveUsers(users);
      recordAudit("PASSWORD_RESET_REQUESTED", req, users[idx].id);

      const resendKey = process.env.RESEND_API_KEY?.trim();
      const emailFrom = process.env.EMAIL_FROM?.trim() || "BayanFrames <onboarding@resend.dev>";
      const configuredAppUrl = String(process.env.APP_URL || "").trim().replace(/\/+$/, "");
      const reqProto = isRequestHttps(req) ? "https" : "http";
      const rawReqHost = String(req.headers["x-forwarded-host"] || req.headers.host || "")
        .split(",")[0]
        .trim();
      const validReqHost = /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(rawReqHost) ? rawReqHost : "";
      const candidateOrigin = validReqHost ? `${reqProto}://${validReqHost}` : "";
      const safeFallbackOrigin =
        configuredOrigins.size === 0 || (candidateOrigin && configuredOrigins.has(candidateOrigin.toLowerCase()))
          ? candidateOrigin
          : "";
      const baseAppUrl = configuredAppUrl || safeFallbackOrigin;

      if (baseAppUrl) {
        const resetUrl = `${baseAppUrl}/login?resetToken=${encodeURIComponent(rawToken)}`;
        const safeResetUrl = escapeHtml(resetUrl);
        void sendTransactionalEmail({
          to: users[idx].email,
          subject: "Reset your BayanFrames password",
          html: `<p>Assalamu Alaikum ${escapeHtml(users[idx].name)},</p><p>We received a password reset request for your BayanFrames account. This link expires in 15 minutes:</p><p><a href="${safeResetUrl}">${safeResetUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
          text: `Assalamu Alaikum ${users[idx].name},\n\nReset your BayanFrames password within 15 minutes:\n${resetUrl}\n`,
        });
      }
    }

    return res.json({
      message: "If an account exists for that email address, recovery instructions have been issued.",
    });
  });

  app.post("/api/auth/reset-password", verifyCsrfAndOrigin, requirePlainObjectBody, verifyBotProtection, async (req, res) => {
    setNoCache(res);
    const ipVerdict = await consumeDistributedLimit(
      forgotIpLimiter,
      "reset-ip",
      getClientIp(req),
      6,
      LOCKOUT_WINDOW_MS
    );
    if (!ipVerdict.allowed) {
      res.setHeader("Retry-After", String(ipVerdict.retryAfterSec));
      recordAudit("RATE_LIMIT_HIT", req, undefined, "reset-password");
      return res.status(429).json({
        error: "Too many password reset attempts. Please try again later.",
      });
    }

    const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!token || token.length < 20 || token.length > 200) {
      return res.status(400).json({ error: "Invalid or expired recovery link." });
    }

    const candidateHash = hashResetToken(token);
    const now = Date.now();
    const users = loadUsers();
    const idx = users.findIndex((u) => {
      if (!u.resetTokenHash || !u.resetTokenExpiresAt || u.resetTokenExpiresAt <= now) return false;
      return (
        u.resetTokenHash.length === candidateHash.length &&
        crypto.timingSafeEqual(Buffer.from(u.resetTokenHash), Buffer.from(candidateHash))
      );
    });

    if (idx < 0) {
      return res.status(400).json({ error: "Invalid or expired recovery link." });
    }

    const strengthErr = validatePasswordStrength(newPassword, users[idx].email, users[idx].name);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }

    const updatedUser: StoredUser = {
      ...users[idx],
      passwordHash: await hashPassword(newPassword),
      tokenVersion: users[idx].tokenVersion + 1,
      resetTokenHash: undefined,
      resetTokenExpiresAt: undefined,
    };
    users[idx] = updatedUser;
    saveUsers(users);
    revokeAllUserSessions(updatedUser.id);
    clearSessionCookie(req, res);
    recordAudit("PASSWORD_RESET_COMPLETED", req, updatedUser.id);

    return res.json({
      ok: true,
      message: "Your password has been updated. Please sign in with your new password.",
    });
  });

  async function sendTransactionalEmail(opts: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    replyTo?: string;
  }): Promise<boolean> {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const emailFrom = process.env.EMAIL_FROM?.trim() || "BayanFrames <onboarding@resend.dev>";

    if (resendKey) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: emailFrom,
            to: [opts.to],
            subject: opts.subject,
            html: opts.html,
            text: opts.text,
            ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
          }),
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) return true;
        console.error("[Email] Resend delivery returned status", res.status);
      } catch (err: any) {
        console.error("[Email] Resend delivery failed:", err?.message || err);
      }
    }

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    if (smtpUser && smtpPass) {
      try {
        const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
        const smtpPort = Number(process.env.SMTP_PORT) || 465;
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
          connectionTimeout: 6000,
          greetingTimeout: 6000,
          socketTimeout: 6000,
        });
        await transporter.sendMail({
          from: process.env.EMAIL_FROM?.trim() || `BayanFrames <${smtpUser}>`,
          to: opts.to,
          subject: opts.subject,
          html: opts.html,
          text: opts.text,
          ...(opts.replyTo ? { replyTo: opts.replyTo } : {}),
        });
        return true;
      } catch (err: any) {
        console.error("[Email] SMTP delivery failed:", err?.message || err);
      }
    }

    return false;
  }

  function resolveSuggestionsOwnerEmail(): string {
    return (
      String(
        process.env.SUGGESTIONS_TO_EMAIL ||
          process.env.ADMIN_EMAIL ||
          "bayanframes@gmail.com"
      )
        .trim()
        .toLowerCase() || "bayanframes@gmail.com"
    );
  }

  const SUGGESTION_CATEGORIES = new Set(["feature", "reciter", "design", "bug"]);

  app.get("/api/suggestions", requireAuth, (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string; email: string };
    const ownerEmail = resolveSuggestionsOwnerEmail();
    const isOwner = Boolean(ownerEmail && session.email.toLowerCase() === ownerEmail);
    const all = loadSuggestions();
    const filtered = isOwner ? all : all.filter((s) => s.uid === session.uid);
    const items = filtered
      .slice(-100)
      .reverse()
      .map(({ id, category, message, contact, createdAt, deliveredVia }) => ({
        id,
        category,
        message,
        contact,
        createdAt,
        deliveredVia,
      }));
    return res.json({ suggestions: items, isOwner });
  });

  app.post("/api/suggestions/delete", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, (req, res) => {
    setNoCache(res);
    const session = (req as any).authSession as { uid: string; email: string };
    const id = typeof req.body?.id === "string" ? req.body.id.trim() : "";
    if (!id || id.length > 80) {
      return res.status(400).json({ error: "Invalid suggestion identifier." });
    }
    const ownerEmail = resolveSuggestionsOwnerEmail();
    const isOwner = Boolean(ownerEmail && session.email.toLowerCase() === ownerEmail);
    const all = loadSuggestions();
    const idx = all.findIndex((s) => s.id === id);
    if (idx < 0) {
      return res.status(404).json({ error: "Suggestion not found." });
    }
    if (!isOwner && all[idx].uid !== session.uid) {
      return res.status(403).json({ error: "Forbidden." });
    }
    all.splice(idx, 1);
    saveSuggestions(all);
    return res.json({ ok: true });
  });

  app.post("/api/suggestions", verifyCsrfAndOrigin, requirePlainObjectBody, async (req, res) => {
    setNoCache(res);
    const honeypot = typeof req.body?.website === "string" ? req.body.website.trim() : "";
    if (honeypot.length > 0) {
      recordAudit("BOT_HONEYPOT_BLOCKED", req, undefined, "suggestions");
      return res.status(403).json({ error: "Automated submission rejected." });
    }

    const clientIp = getClientIp(req);
    const ipVerdict = await consumeDistributedLimit(
      suggestionIpLimiter,
      "suggestions-ip",
      clientIp,
      5,
      LOCKOUT_WINDOW_MS
    );
    if (!ipVerdict.allowed) {
      res.setHeader("Retry-After", String(ipVerdict.retryAfterSec));
      return res.status(429).json({
        error: "Too many suggestions submitted recently. Please try again shortly.",
      });
    }

    const rawCategory = typeof req.body?.category === "string" ? req.body.category.trim().toLowerCase() : "feature";
    const category = SUGGESTION_CATEGORIES.has(rawCategory) ? rawCategory : "feature";
    const rawMessage = typeof req.body?.message === "string" ? req.body.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim() : "";
    const rawContact = typeof req.body?.contact === "string" ? req.body.contact.replace(/[\u0000-\u001F\u007F]/g, "").trim() : "";
    const consentAccepted = req.body?.consentAccepted === true;

    if (!consentAccepted) {
      return res.status(400).json({
        error: "Please confirm privacy consent before submitting feedback.",
      });
    }
    if (rawMessage.length < 5 || rawMessage.length > 1000) {
      return res.status(400).json({
        error: "Please write a suggestion between 5 and 1000 characters.",
      });
    }
    if (rawContact.length > 120) {
      return res.status(400).json({ error: "Contact field is too long." });
    }

    let session: { uid: string; email: string } | null = null;
    const authHeader = typeof req.headers.authorization === "string" ? req.headers.authorization.trim() : "";
    if (authHeader.startsWith("Bearer ") && firebaseAdminAuth) {
      const idToken = authHeader.slice("Bearer ".length).trim();
      if (idToken) {
        try {
          const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
          session = {
            uid: decoded.uid,
            email: typeof decoded.email === "string" ? decoded.email : "",
          };
        } catch {
          // Non-fatal on suggestions: fall back to cookie session or anonymous
        }
      }
    }
    if (!session) {
      const token = extractSessionToken(req);
      const verified = token ? verifySessionToken(token) : null;
      if (verified) {
        session = { uid: verified.uid, email: verified.email };
      }
    }
    const contactVal = rawContact || (session?.email ? session.email : undefined);

    const deliveredVia: string[] = ["inbox"];

    const recipientEmail = resolveSuggestionsOwnerEmail();
    if (recipientEmail && EMAIL_RE.test(recipientEmail)) {
      const replyToEmail = contactVal && EMAIL_RE.test(contactVal) ? contactVal : undefined;
      const emailed = await sendTransactionalEmail({
        to: recipientEmail,
        subject: `[BayanFrames Suggestion · ${category}]`,
        replyTo: replyToEmail,
        html: `<p><strong>Category:</strong> ${escapeHtml(category)}</p><p><strong>From:</strong> ${escapeHtml(contactVal || "Anonymous visitor")}</p><p><strong>Message:</strong></p><blockquote style="border-left:3px solid #D4A853;padding-left:12px;margin:8px 0;">${escapeHtml(rawMessage).replace(/\n/g, "<br/>")}</blockquote><p style="color:#666;font-size:12px;">Submitted at ${new Date().toISOString()}</p>`,
        text: `Category: ${category}\nFrom: ${contactVal || "Anonymous visitor"}\n\n${rawMessage}`,
      });
      if (emailed) {
        deliveredVia.push("email");
      }
    }

    const webhookUrlRaw = process.env.SUGGESTIONS_WEBHOOK_URL?.trim();
    if (webhookUrlRaw) {
      try {
        const wh = new URL(webhookUrlRaw);
        if (wh.protocol === "https:" && !["localhost", "127.0.0.1", "::1"].includes(wh.hostname)) {
          const whRes = await fetch(wh.toString(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: `**New BayanFrames Suggestion (${category})**\nFrom: ${contactVal || "Visitor"}\n> ${rawMessage}`,
              text: `New BayanFrames Suggestion (${category}) from ${contactVal || "Visitor"}: ${rawMessage}`,
              category,
              message: rawMessage,
              contact: contactVal,
            }),
            signal: AbortSignal.timeout(5000),
          });
          if (whRes.ok) {
            deliveredVia.push("webhook");
          }
        }
      } catch (err: any) {
        console.error("[Webhook] Suggestion webhook failed:", err?.message || err);
      }
    }

    const entry: StoredSuggestion = {
      id: crypto.randomUUID(),
      category,
      message: rawMessage,
      contact: contactVal,
      uid: session?.uid,
      ipMask: maskIp(clientIp),
      createdAt: new Date().toISOString(),
      deliveredVia,
    };

    const existing = loadSuggestions();
    existing.push(entry);
    if (existing.length > 500) {
      existing.splice(0, existing.length - 500);
    }
    saveSuggestions(existing);

    return res.status(201).json({
      ok: true,
      id: entry.id,
      recipientEmail: recipientEmail || "bayanframes@gmail.com",
      deliveredVia,
      suggestion: {
        id: entry.id,
        category: entry.category,
        message: entry.message,
        contact: entry.contact,
        createdAt: entry.createdAt,
        deliveredVia,
      },
    });
  });

  // Hardened Audio Proxy: exact HTTPS host allowlist, no redirects (SSRF defense),
  // 45s timeout, 400 MB response cap (supports full-surah Surah 2 MP3s up to ~300 MB), strict audio MIME check, same-origin CORP.
  const MAX_AUDIO_PROXY_BYTES = 400 * 1024 * 1024;
  const ALLOWED_AUDIO_HOSTS = new Set([
    "cdn.islamic.network",
    "verses.quran.com",
    "audio.qurancdn.com",
    "everyayah.com",
    "www.everyayah.com",
    "cdn.mp3quran.net",
  ]);
  const AUDIO_SLICE_HOSTS = new Set(["cdn.mp3quran.net"]);
  const AUDIO_CACHE_DIR = path.resolve(os.tmpdir(), "bayan-audio-cache");
  const MAX_AUDIO_CACHE_FILES = 5;
  const MAX_AUDIO_CACHE_BYTES = 900 * 1024 * 1024;
  const MAX_SLICE_SPAN_SEC = 480;
  const MAX_SLICE_OUTPUT_BYTES = 96 * 1024 * 1024;
  const audioCacheInFlight = new Map<string, Promise<string>>();
  const ayatTimingCache = new BoundedMap<string, { entries: unknown[]; expiresAt: number }>(1000);
  const ayatTimingInFlight = new Map<string, Promise<unknown[]>>();
  const AYAT_TIMING_TTL_MS = 24 * 60 * 60 * 1000;

  function isPrivateOrReservedIp(ip: string): boolean {
    if (!net.isIP(ip)) return true;
    if (net.isIPv4(ip)) {
      const [a, b] = ip.split(".").map(Number);
      if (a === 0 || a === 10 || a === 127) return true;
      if (a === 169 && b === 254) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
      if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
      if (a >= 224) return true; // multicast/reserved
      return false;
    }
    const norm = ip.toLowerCase();
    if (norm === "::" || norm === "::1") return true;
    if (norm.startsWith("fe80:") || norm.startsWith("fc") || norm.startsWith("fd")) return true;
    if (norm.startsWith("::ffff:")) {
      return isPrivateOrReservedIp(norm.slice(7));
    }
    return false;
  }

  async function validateAllowedAudioUrl(
    rawUrl: string,
    hostAllowlist: Set<string>,
    req: express.Request
  ): Promise<{ ok: true; url: URL } | { ok: false; status: number; error: string }> {
    if (!rawUrl || rawUrl.length > 1024) {
      return { ok: false, status: 400, error: "Invalid url parameter." };
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return { ok: false, status: 400, error: "Invalid url parameter." };
    }
    const normalizedHost = parsed.hostname.toLowerCase();
    if (
      parsed.protocol !== "https:" ||
      parsed.username !== "" ||
      parsed.password !== "" ||
      parsed.port !== "" ||
      normalizedHost.endsWith(".") ||
      !hostAllowlist.has(normalizedHost)
    ) {
      recordAudit("SSRF_PROXY_BLOCKED", req, undefined, parsed.hostname);
      return { ok: false, status: 403, error: "Host not allowed for audio proxy." };
    }
    // DNS-rebinding SSRF guard: ensure resolved upstream IPs are public Internet addresses
    try {
      const resolved = await dns.promises.lookup(normalizedHost, { all: true });
      if (!resolved.length || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
        recordAudit("SSRF_PRIVATE_IP_BLOCKED", req, undefined, normalizedHost);
        return { ok: false, status: 403, error: "Resolved upstream address is not permitted." };
      }
    } catch {
      return { ok: false, status: 502, error: "Unable to resolve upstream audio host." };
    }
    return { ok: true, url: parsed };
  }

  function resolveSafeCachePath(urlKey: string): string {
    const hash = crypto.createHash("sha256").update(urlKey).digest("hex");
    const target = path.resolve(AUDIO_CACHE_DIR, `${hash}.mp3`);
    if (!target.startsWith(AUDIO_CACHE_DIR + path.sep)) {
      throw new Error("Invalid cache path");
    }
    return target;
  }

  function pruneAudioCacheLru(excludePath?: string) {
    try {
      if (!fs.existsSync(AUDIO_CACHE_DIR)) return;
      const entries = fs
        .readdirSync(AUDIO_CACHE_DIR)
        .filter((name) => name.endsWith(".mp3"))
        .map((name) => {
          const full = path.resolve(AUDIO_CACHE_DIR, name);
          try {
            const st = fs.statSync(full);
            return { full, size: st.size, mtimeMs: st.mtimeMs };
          } catch {
            return null;
          }
        })
        .filter((e): e is { full: string; size: number; mtimeMs: number } => Boolean(e))
        .sort((a, b) => a.mtimeMs - b.mtimeMs);

      let totalBytes = entries.reduce((sum, e) => sum + e.size, 0);
      let fileCount = entries.length;
      for (const entry of entries) {
        if (fileCount <= MAX_AUDIO_CACHE_FILES && totalBytes <= MAX_AUDIO_CACHE_BYTES) break;
        if (excludePath && entry.full === excludePath) continue;
        try {
          fs.unlinkSync(entry.full);
          totalBytes -= entry.size;
          fileCount -= 1;
        } catch {
          // ignore concurrent unlink
        }
      }
    } catch {
      // non-fatal cache cleanup
    }
  }

  async function ensureCachedSurahMp3(targetUrl: string): Promise<string> {
    fs.mkdirSync(AUDIO_CACHE_DIR, { recursive: true, mode: 0o700 });
    const cachedPath = resolveSafeCachePath(targetUrl);
    if (fs.existsSync(cachedPath)) {
      const st = fs.statSync(cachedPath);
      if (st.size > 0) {
        const now = new Date();
        try {
          fs.utimesSync(cachedPath, now, now);
        } catch {
          // ignore utimes error
        }
        return cachedPath;
      }
    }

    const existing = audioCacheInFlight.get(targetUrl);
    if (existing) return existing;

    const downloadTask = (async () => {
      const tmpPath = path.resolve(
        AUDIO_CACHE_DIR,
        `${path.basename(cachedPath)}.${crypto.randomBytes(6).toString("hex")}.tmp`
      );
      if (!tmpPath.startsWith(AUDIO_CACHE_DIR + path.sep)) {
        throw new Error("Invalid temp cache path");
      }
      try {
        let upstream: Response | null = null;
        let lastErr: any = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const res = await fetch(targetUrl, {
              redirect: "error",
              signal: AbortSignal.timeout(120000),
            });
            if (res.ok) {
              upstream = res;
              break;
            }
            if (res.status >= 500 && attempt === 0) {
              await new Promise((r) => setTimeout(r, 400));
              continue;
            }
            const err = new Error(`Upstream status ${res.status}`) as Error & { status?: number };
            err.status = res.status;
            throw err;
          } catch (err: any) {
            if (err?.status && err.status < 500) throw err;
            lastErr = err;
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 400));
            }
          }
        }
        if (!upstream) {
          throw lastErr || new Error("Upstream fetch failed");
        }
        const rawType = (upstream.headers.get("content-type") || "audio/mpeg")
          .split(";")[0]
          .trim()
          .toLowerCase();
        const isSafeAudioType =
          /^audio\/[a-z0-9.+-]{1,40}$/.test(rawType) ||
          rawType === "application/octet-stream" ||
          rawType === "binary/octet-stream";
        if (!isSafeAudioType) {
          const err = new Error("Unsupported upstream media type") as Error & { status?: number };
          err.status = 415;
          throw err;
        }
        const declaredLength = Number(upstream.headers.get("content-length") || "0");
        if (declaredLength > MAX_AUDIO_PROXY_BYTES) {
          const err = new Error("Audio file exceeds limit") as Error & { status?: number };
          err.status = 413;
          throw err;
        }
        const reader = upstream.body?.getReader();
        if (!reader) {
          throw new Error("Empty upstream stream");
        }
        const ws = fs.createWriteStream(tmpPath, { mode: 0o600 });
        let received = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              received += value.byteLength;
              if (received > MAX_AUDIO_PROXY_BYTES) {
                await reader.cancel().catch(() => {});
                const err = new Error("Audio stream exceeded size limit") as Error & { status?: number };
                err.status = 413;
                throw err;
              }
              if (!ws.write(value)) {
                await new Promise<void>((resolve) => ws.once("drain", resolve));
              }
            }
          }
          await new Promise<void>((resolve, reject) => {
            ws.end((err?: Error | null) => (err ? reject(err) : resolve()));
          });
        } catch (streamErr) {
          ws.destroy();
          throw streamErr;
        }
        fs.renameSync(tmpPath, cachedPath);
        pruneAudioCacheLru(cachedPath);
        return cachedPath;
      } catch (err) {
        try {
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
        } catch {
          // ignore
        }
        throw err;
      } finally {
        audioCacheInFlight.delete(targetUrl);
      }
    })();

    audioCacheInFlight.set(targetUrl, downloadTask);
    return downloadTask;
  }

  function patchWavHeaderSizes(wavBuf: Buffer): Buffer {
    if (wavBuf.byteLength < 44) return wavBuf;
    if (wavBuf.toString("ascii", 0, 4) !== "RIFF" || wavBuf.toString("ascii", 8, 12) !== "WAVE") {
      return wavBuf;
    }
    wavBuf.writeUInt32LE(wavBuf.byteLength - 8, 4);
    let offset = 12;
    while (offset + 8 <= wavBuf.byteLength) {
      const chunkId = wavBuf.toString("ascii", offset, offset + 4);
      const chunkSize = wavBuf.readUInt32LE(offset + 4);
      if (chunkId === "data") {
        wavBuf.writeUInt32LE(Math.max(0, wavBuf.byteLength - (offset + 8)), offset + 4);
        break;
      }
      const next = offset + 8 + chunkSize + (chunkSize % 2);
      if (next <= offset || next > wavBuf.byteLength) break;
      offset = next;
    }
    return wavBuf;
  }

  function sliceMp3ToWavBuffer(
    inputPath: string,
    paddedStartSec: number,
    paddedDurationSec: number
  ): Promise<{ wav: Buffer; seekMode: "exact" | "fast" }> {
    return new Promise((resolve, reject) => {
      const safeStart = Math.max(0, paddedStartSec);
      const safeDur = Math.max(0.25, Math.min(MAX_SLICE_SPAN_SEC + 2, paddedDurationSec));
      // Use linear output-seek for the first 4 minutes (0.00ms sample-exact) and fast input-seek beyond
      // so even the end of a 2-hour Surah Al-Baqarah slices in ~0.3s within <7ms (before VAD refinement).
      const useExactOutputSeek = safeStart <= 240;
      const args = useExactOutputSeek
        ? [
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            inputPath,
            "-ss",
            safeStart.toFixed(3),
            "-t",
            safeDur.toFixed(3),
            "-vn",
            "-acodec",
            "pcm_s16le",
            "-ar",
            "44100",
            "-ac",
            "2",
            "-f",
            "wav",
            "pipe:1",
          ]
        : [
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            safeStart.toFixed(3),
            "-i",
            inputPath,
            "-t",
            safeDur.toFixed(3),
            "-vn",
            "-acodec",
            "pcm_s16le",
            "-ar",
            "44100",
            "-ac",
            "2",
            "-f",
            "wav",
            "pipe:1",
          ];

      const proc = spawn("ffmpeg", args, { shell: false, stdio: ["ignore", "pipe", "pipe"] });
      const outChunks: Buffer[] = [];
      let totalOut = 0;
      let errText = "";
      let aborted = false;

      const timer = setTimeout(() => {
        aborted = true;
        proc.kill("SIGKILL");
        reject(new Error("ffmpeg slice timed out"));
      }, 45000);

      proc.stdout.on("data", (chunk: Buffer) => {
        totalOut += chunk.byteLength;
        if (totalOut > MAX_SLICE_OUTPUT_BYTES) {
          aborted = true;
          proc.kill("SIGKILL");
          clearTimeout(timer);
          reject(new Error("Slice output exceeded size cap"));
          return;
        }
        outChunks.push(chunk);
      });
      proc.stderr.on("data", (chunk: Buffer) => {
        if (errText.length < 1024) errText += chunk.toString("utf8");
      });
      proc.on("error", (err) => {
        clearTimeout(timer);
        if (!aborted) reject(err);
      });
      proc.on("close", (code) => {
        clearTimeout(timer);
        if (aborted) return;
        if (code !== 0 || totalOut < 44) {
          reject(new Error(`ffmpeg exited with code ${code}: ${errText.trim()}`));
          return;
        }
        const wav = patchWavHeaderSizes(Buffer.concat(outChunks, totalOut));
        resolve({ wav, seekMode: useExactOutputSeek ? "exact" : "fast" });
      });
    });
  }

  app.get("/api/audio-slice", async (req, res): Promise<any> => {
    const proxyLimit = audioProxyLimiter.consume(getClientIp(req));
    if (!proxyLimit.allowed) {
      res.setHeader("Retry-After", String(proxyLimit.retryAfterSec));
      return res.status(429).json({ error: "Audio slice rate limit exceeded." });
    }

    try {
      const rawUrl = typeof req.query.url === "string" ? req.query.url.trim() : "";
      const validation = await validateAllowedAudioUrl(rawUrl, AUDIO_SLICE_HOSTS, req);
      if (validation.ok === false) {
        return res.status(validation.status).json({ error: validation.error });
      }

      const startSec = Number(req.query.startSec);
      const endSec = Number(req.query.endSec);
      if (
        !Number.isFinite(startSec) ||
        !Number.isFinite(endSec) ||
        startSec < 0 ||
        endSec <= startSec ||
        endSec > 14400 ||
        endSec - startSec > MAX_SLICE_SPAN_SEC
      ) {
        return res.status(400).json({ error: "Invalid startSec/endSec range." });
      }

      const padSec = 0.75;
      const paddedStart = Math.max(0, startSec - padSec);
      const paddedEnd = endSec + padSec;
      const paddedDuration = paddedEnd - paddedStart;

      const cachedPath = await ensureCachedSurahMp3(validation.url.toString());
      const { wav, seekMode } = await sliceMp3ToWavBuffer(cachedPath, paddedStart, paddedDuration);

      res.status(200);
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Content-Disposition", 'inline; filename="ayah-slice.wav"');
      res.setHeader("Content-Length", String(wav.byteLength));
      res.setHeader("X-Audio-Slice-Base", paddedStart.toFixed(3));
      res.setHeader("X-Audio-Slice-Mode", seekMode);
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(wav);
    } catch (error: any) {
      const upstreamStatus = Number(error?.status || 0);
      if (upstreamStatus === 404 || upstreamStatus === 410 || upstreamStatus === 413 || upstreamStatus === 415) {
        return res.status(upstreamStatus).json({ error: error?.message || "Audio unavailable." });
      }
      console.error("[Backend] /api/audio-slice error:", error?.message || error);
      return res.status(502).json({ error: "Audio slice failed." });
    }
  });

  app.get("/api/audio-proxy", async (req, res): Promise<any> => {
    const proxyLimit = audioProxyLimiter.consume(getClientIp(req));
    if (!proxyLimit.allowed) {
      res.setHeader("Retry-After", String(proxyLimit.retryAfterSec));
      return res.status(429).json({ error: "Audio proxy rate limit exceeded." });
    }

    try {
      const rawUrl = typeof req.query.url === "string" ? req.query.url.trim() : "";
      const validation = await validateAllowedAudioUrl(rawUrl, ALLOWED_AUDIO_HOSTS, req);
      if (validation.ok === false) {
        return res.status(validation.status).json({ error: validation.error });
      }

      const upstreamHeaders: Record<string, string> = {};
      if (typeof req.headers.range === "string" && /^bytes=\d+-\d*$/.test(req.headers.range.trim())) {
        upstreamHeaders["Range"] = req.headers.range.trim();
      }

      let upstream: Response | null = null;
      let lastFetchErr: any = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const fetchRes = await fetch(validation.url.toString(), {
            headers: upstreamHeaders,
            redirect: "error",
            signal: AbortSignal.timeout(45000),
          });
          if (fetchRes.ok || fetchRes.status === 206) {
            upstream = fetchRes;
            break;
          }
          if (fetchRes.status >= 500 && attempt === 0) {
            await new Promise((r) => setTimeout(r, 250));
            continue;
          }
          return res.status(fetchRes.status).json({ error: "Failed to fetch audio." });
        } catch (err: any) {
          lastFetchErr = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 250));
          }
        }
      }
      if (!upstream) {
        throw lastFetchErr || new Error("Failed to reach upstream audio host.");
      }

      const rawType = (upstream.headers.get("content-type") || "audio/mpeg").split(";")[0].trim().toLowerCase();
      const isStrictAudioType = /^audio\/[a-z0-9.+-]{1,40}$/.test(rawType);
      const isSafeAudioType =
        isStrictAudioType ||
        rawType === "application/octet-stream" ||
        rawType === "binary/octet-stream";
      if (!isSafeAudioType) {
        return res.status(415).json({ error: "Unsupported upstream media type." });
      }

      const declaredLength = Number(upstream.headers.get("content-length") || "0");
      if (declaredLength > MAX_AUDIO_PROXY_BYTES) {
        return res.status(413).json({ error: "Audio file exceeds maximum allowed size." });
      }

      const reader = upstream.body?.getReader();
      if (!reader) {
        return res.status(502).json({ error: "Empty audio stream." });
      }

      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          received += value.byteLength;
          if (received > MAX_AUDIO_PROXY_BYTES) {
            await reader.cancel().catch(() => {});
            return res.status(413).json({ error: "Audio stream exceeded size limit." });
          }
          chunks.push(value);
        }
      }

      const buf = Buffer.concat(chunks, received);
      const rawAcceptRanges = (upstream.headers.get("accept-ranges") || "").trim().toLowerCase();
      const rawContentRange = (upstream.headers.get("content-range") || "").trim();
      res.status(upstream.status);
      res.setHeader("Content-Type", isStrictAudioType ? rawType : "audio/mpeg");
      res.setHeader("Content-Disposition", 'inline; filename="recitation.mp3"');
      if (rawAcceptRanges === "bytes" || rawAcceptRanges === "none") {
        res.setHeader("Accept-Ranges", rawAcceptRanges);
      }
      if (/^(?:bytes \d+-\d+\/(?:\d+|\*)|bytes \*\/\d+)$/i.test(rawContentRange)) {
        res.setHeader("Content-Range", rawContentRange);
      }
      res.setHeader("Content-Length", String(buf.byteLength));
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.send(buf);
    } catch (error: any) {
      console.error("[Backend] /api/audio-proxy error:", error?.message || error);
      return res.status(502).json({ error: "Audio proxy failed." });
    }
  });

  // Same-origin cached proxy for MP3Quran per-ayah timing metadata (avoids browser CORS/network blocks)
  app.get("/api/ayat-timing", async (req, res): Promise<any> => {
    const proxyLimit = audioProxyLimiter.consume(getClientIp(req));
    if (!proxyLimit.allowed) {
      res.setHeader("Retry-After", String(proxyLimit.retryAfterSec));
      return res.status(429).json({ error: "Timing rate limit exceeded." });
    }

    const surah = Number(req.query.surah);
    const read = Number(req.query.read);
    if (
      !Number.isInteger(surah) ||
      surah < 1 ||
      surah > 114 ||
      !Number.isInteger(read) ||
      read < 1 ||
      read > 9999
    ) {
      return res.status(400).json({ error: "Invalid surah or read parameter." });
    }

    const key = `${surah}:${read}`;
    const cached = ayatTimingCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.status(200).json(cached.entries);
    }

    let task = ayatTimingInFlight.get(key);
    if (!task) {
      const upstreamUrl = `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${read}`;
      task = (async () => {
        let lastErr: any = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const upstream = await fetch(upstreamUrl, {
              redirect: "error",
              signal: AbortSignal.timeout(12000),
            });
            if (!upstream.ok) {
              if (upstream.status >= 500 && attempt === 0) {
                await new Promise((r) => setTimeout(r, 300));
                continue;
              }
              throw new Error(`Upstream status ${upstream.status}`);
            }
            const data = await upstream.json();
            const entries = Array.isArray(data) ? data : [];
            if (entries.length > 0) {
              ayatTimingCache.set(key, {
                entries,
                expiresAt: Date.now() + AYAT_TIMING_TTL_MS,
              });
            }
            return entries;
          } catch (err: any) {
            lastErr = err;
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 300));
            }
          }
        }
        throw lastErr || new Error("Failed to fetch timing metadata.");
      })().finally(() => {
        ayatTimingInFlight.delete(key);
      });
      ayatTimingInFlight.set(key, task);
    }

    try {
      const entries = await task;
      res.setHeader("Cache-Control", entries.length > 0 ? "public, max-age=86400" : "no-store");
      return res.status(200).json(entries);
    } catch (error: any) {
      console.error("[Backend] /api/ayat-timing error:", error?.message || error);
      return res.status(502).json({ error: "Timing metadata unavailable." });
    }
  });

  // Protected Server-Side AI Routes (Authenticated Session + CSRF + Per-Minute & Distributed Daily Quotas)
  async function guardAiRoute(req: express.Request, res: express.Response, next: express.NextFunction) {
    setNoCache(res);
    const ipVerdict = await consumeDistributedLimit(aiLimiter, "ai-ip", getClientIp(req), 20, 60 * 1000);
    if (!ipVerdict.allowed) {
      res.setHeader("Retry-After", String(ipVerdict.retryAfterSec));
      return res.status(429).json({ error: "AI request rate limit exceeded. Please slow down." });
    }
    const session = (req as any).authSession as { uid?: string } | undefined;
    const userVerdict = await consumeDistributedLimit(
      aiDailyUserLimiter,
      "ai-user-day",
      session?.uid || getClientIp(req),
      50,
      24 * 60 * 60 * 1000
    );
    if (!userVerdict.allowed) {
      res.setHeader("Retry-After", String(userVerdict.retryAfterSec));
      return res.status(429).json({ error: "Daily per-account AI quota reached." });
    }
    const globalVerdict = await consumeDistributedLimit(
      aiDailyGlobalLimiter,
      "ai-global-day",
      "global",
      200,
      24 * 60 * 60 * 1000
    );
    if (!globalVerdict.allowed) {
      res.setHeader("Retry-After", String(globalVerdict.retryAfterSec));
      return res.status(429).json({ error: "Daily server AI quota reached. Please try again tomorrow." });
    }
    if (req.body && typeof req.body === "object") {
      try {
        if (req.body.model !== undefined) {
          resolveModel(typeof req.body.model === "string" ? req.body.model : undefined);
        }
      } catch {
        return res.status(400).json({ error: "Unsupported or disallowed model requested." });
      }
      if (req.body.config && typeof req.body.config === "object") {
        if (typeof req.body.config.maxOutputTokens === "number") {
          req.body.config.maxOutputTokens = Math.min(Math.max(1, Math.floor(req.body.config.maxOutputTokens)), 4096);
        }
        if (typeof req.body.config.candidateCount === "number") {
          req.body.config.candidateCount = 1;
        }
        if (typeof req.body.config.numberOfImages === "number") {
          req.body.config.numberOfImages = Math.min(Math.max(1, Math.floor(req.body.config.numberOfImages)), 2);
        }
      }
    }
    next();
  }

  function handleAiRouteError(res: express.Response, error: any, routeLabel: string, fallbackMsg: string) {
    const rawMsg = String(error?.message || error || "");
    const statusCode = Number(error?.status || error?.statusCode || error?.code || 0);
    console.error(`[Backend] ${routeLabel} error:`, rawMsg);
    if (res.headersSent) {
      res.end();
      return;
    }
    const lower = rawMsg.toLowerCase();
    if (
      statusCode === 429 ||
      lower.includes("429") ||
      lower.includes("resource_exhausted") ||
      lower.includes("quota") ||
      lower.includes("rate limit")
    ) {
      res.setHeader("Retry-After", "60");
      return res.status(429).json({
        error: "AI service rate limit or quota reached. Please wait a minute and try again.",
      });
    }
    if (statusCode === 401 || statusCode === 403 || lower.includes("api_key_invalid")) {
      return res.status(503).json({
        error: "AI service credentials are unavailable or invalid on the server.",
      });
    }
    if (statusCode === 503 || lower.includes("unavailable") || lower.includes("overloaded")) {
      return res.status(503).json({
        error: "AI service is temporarily busy. Please try again shortly.",
      });
    }
    return res.status(500).json({ error: fallbackMsg });
  }

  function pickAllowedFields(body: Record<string, any>, allowedKeys: readonly string[]): Record<string, any> {
    const out: Record<string, any> = Object.create(null);
    for (const key of allowedKeys) {
      if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
        out[key] = body[key];
      }
    }
    return out;
  }

  app.post("/api/generate-content", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, guardAiRoute, async (req, res): Promise<any> => {
    try {
      const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: "AI service is not configured." });
      }
      const ai = new GoogleGenAI({ apiKey });
      const params: any = {
        ...pickAllowedFields(req.body, ["contents", "config"]),
        model: resolveModel(typeof req.body?.model === "string" ? req.body.model : undefined),
      };
      const response = await ai.models.generateContent(params);
      return res.json(serializeGenerateContentResponse(response));
    } catch (error: any) {
      return handleAiRouteError(res, error, "/api/generate-content", "Failed to generate content.");
    }
  });

  app.post(
    "/api/generate-content-stream",
    verifyCsrfAndOrigin,
    requireAuth,
    requirePlainObjectBody,
    guardAiRoute,
    async (req, res): Promise<any> => {
      try {
        const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
        if (!apiKey) {
          return res.status(503).json({ error: "AI service is not configured." });
        }
        const ai = new GoogleGenAI({ apiKey });
        const params: any = {
          ...pickAllowedFields(req.body, ["contents", "config"]),
          model: resolveModel(typeof req.body?.model === "string" ? req.body.model : undefined),
        };
        const stream = await ai.models.generateContentStream(params);
        res.setHeader("Content-Type", "application/x-ndjson");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        for await (const chunk of stream) {
          res.write(JSON.stringify(serializeGenerateContentResponse(chunk)) + "\n");
        }
        res.end();
      } catch (error: any) {
        return handleAiRouteError(res, error, "/api/generate-content-stream", "Failed to stream content.");
      }
    }
  );

  app.post("/api/chat-message", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, guardAiRoute, async (req, res): Promise<any> => {
    try {
      const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: "AI service is not configured." });
      }
      const { sessionId, model, config, history, message, msgConfig } = req.body;
      const ai = new GoogleGenAI({ apiKey });
      const session = (req as any).authSession as { uid: string };
      const chatKey =
        typeof sessionId === "string" && sessionId.trim()
          ? `${session.uid}:${sessionId.trim().slice(0, 128)}`
          : "";
      let chat = chatKey ? chats.get(chatKey) : undefined;
      if (!chat) {
        chat = ai.chats.create({
          model: resolveModel(typeof model === "string" ? model : undefined),
          config,
          history,
        });
        if (chatKey) chats.set(chatKey, chat);
      }
      const response = await chat.sendMessage({ message, config: msgConfig });
      return res.json(serializeGenerateContentResponse(response));
    } catch (error: any) {
      return handleAiRouteError(res, error, "/api/chat-message", "Failed to send chat message.");
    }
  });

  app.post("/api/chat-stream", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, guardAiRoute, async (req, res): Promise<any> => {
    try {
      const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: "AI service is not configured." });
      }
      const { sessionId, model, config, history, message, msgConfig } = req.body;
      const ai = new GoogleGenAI({ apiKey });
      const session = (req as any).authSession as { uid: string };
      const chatKey =
        typeof sessionId === "string" && sessionId.trim()
          ? `${session.uid}:${sessionId.trim().slice(0, 128)}`
          : "";
      let chat = chatKey ? chats.get(chatKey) : undefined;
      if (!chat) {
        chat = ai.chats.create({
          model: resolveModel(typeof model === "string" ? model : undefined),
          config,
          history,
        });
        if (chatKey) chats.set(chatKey, chat);
      }
      const stream = await chat.sendMessageStream({ message, config: msgConfig });
      res.setHeader("Content-Type", "application/x-ndjson");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      for await (const chunk of stream) {
        res.write(JSON.stringify(serializeGenerateContentResponse(chunk)) + "\n");
      }
      res.end();
    } catch (error: any) {
      return handleAiRouteError(res, error, "/api/chat-stream", "Failed to stream chat message.");
    }
  });

  app.post("/api/generate-images", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, guardAiRoute, async (req, res): Promise<any> => {
    try {
      const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: "AI service is not configured." });
      }
      const ai = new GoogleGenAI({ apiKey });
      const params: any = {
        ...pickAllowedFields(req.body, ["prompt", "config"]),
        model: resolveModel(
          typeof req.body?.model === "string" && req.body.model ? req.body.model : "imagen-3.0-generate-002"
        ),
      };
      const response = await ai.models.generateImages(params);
      return res.json(response);
    } catch (error: any) {
      return handleAiRouteError(res, error, "/api/generate-images", "Failed to generate images.");
    }
  });

  app.post("/api/generate-videos", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, guardAiRoute, async (req, res): Promise<any> => {
    try {
      const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: "AI service is not configured." });
      }
      const ai = new GoogleGenAI({ apiKey });
      const session = (req as any).authSession as { uid: string };
      const params: any = {
        ...pickAllowedFields(req.body, ["prompt", "image", "config"]),
        model: resolveModel(
          typeof req.body?.model === "string" && req.body.model ? req.body.model : "veo-3.1-fast-generate-preview"
        ),
      };
      const op = await ai.models.generateVideos(params);
      if (op.name) {
        videoOps.set(op.name, { op, ownerKey: session.uid });
      }
      return res.json({
        name: op.name,
        done: op.done,
        metadata: op.metadata,
        error: op.error,
        response: op.response,
      });
    } catch (error: any) {
      return handleAiRouteError(res, error, "/api/generate-videos", "Failed to start video generation.");
    }
  });

  app.post("/api/videos-operation", verifyCsrfAndOrigin, requireAuth, requirePlainObjectBody, guardAiRoute, async (req, res): Promise<any> => {
    try {
      const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: "AI service is not configured." });
      }
      const ai = new GoogleGenAI({ apiKey });
      const session = (req as any).authSession as { uid: string };
      const opName =
        typeof req.body?.operation?.name === "string" ? req.body.operation.name.slice(0, 256) : "";
      const storedOp = opName ? videoOps.get(opName) : undefined;
      if (!storedOp || storedOp.ownerKey !== session.uid) {
        return res.status(404).json({ error: "Video operation not found on server." });
      }
      const op = await ai.operations.getVideosOperation({ operation: storedOp.op });
      if (op.name) {
        videoOps.set(op.name, { op, ownerKey: session.uid });
      }
      const responseCopy = op.response ? JSON.parse(JSON.stringify(op.response)) : undefined;
      if (op.done && responseCopy?.generatedVideos) {
        for (const gv of responseCopy.generatedVideos) {
          if (gv.video?.uri) {
            gv.video.uri = `/api/video-download?uri=${encodeURIComponent(gv.video.uri)}`;
          }
        }
      }
      return res.json({
        name: op.name,
        done: op.done,
        metadata: op.metadata,
        error: op.error,
        response: responseCopy,
      });
    } catch (error: any) {
      return handleAiRouteError(res, error, "/api/videos-operation", "Failed to poll video operation.");
    }
  });

  app.get("/api/video-download", (_req, res) => {
    res.status(404).json({ error: "Video download is not enabled for this applet." });
  });

  app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && err.type === "entity.too.large") {
      return res.status(413).json({ error: "Request payload too large." });
    }
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    next(err);
  });

  function escapeHtmlText(val: string): string {
    return val
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function injectRouteSeoIntoHtml(html: string, req: express.Request): string {
    const rawLang =
      typeof req.query?.l === "string"
        ? req.query.l
        : typeof req.query?.lang === "string"
        ? req.query.lang
        : "ar";
    const safeLang = /^[a-z]{2}$/i.test(rawLang.trim()) ? rawLang.trim().toLowerCase() : "ar";
    const htmlDir = getHtmlDirForLang(safeLang);
    const meta = getRouteSeoMeta(req.path, safeLang);
    const origin = resolvePublicOrigin(req);
    const canonicalUrl = `${origin}${meta.canonicalPath}`;
    const ogImageUrl = `${origin}/og-image.jpg?v=5`;
    const safeTitle = escapeHtmlText(meta.title);
    const safeDesc = escapeHtmlText(meta.description);
    const hasExplicitNonArLang =
      (typeof req.query?.l === "string" || typeof req.query?.lang === "string") &&
      safeLang !== "ar";
    const isDefaultHomeSocialCard = meta.canonicalPath === "/" && !hasExplicitNonArLang;
    const socialTitle = isDefaultHomeSocialCard
      ? escapeHtmlText("فريمز بيان | BayanFrames — استوديو فيديوهات القرآن | Free Quran Video Studio")
      : safeTitle;
    const socialDesc = isDefaultHomeSocialCard
      ? escapeHtmlText(
          "أنشئ فيديوهات تلاوات قرآنية مجانية بالرسم العثماني و293 قارئاً متزامناً · Create free Quran recitation videos in 9:16, 1:1 & 16:9 with Uthmani script & 293 synced reciters."
        )
      : safeDesc;
    const safeCanonical = escapeHtmlText(canonicalUrl);
    const safeOgImage = escapeHtmlText(ogImageUrl);
    const safeRobots = escapeHtmlText(meta.robots);

    return html
      .replace(/<html\s+lang="[^"]*"\s+dir="[^"]*"/i, `<html lang="${safeLang}" dir="${htmlDir}"`)
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
      .replace(
        /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="robots" content="${safeRobots}" />`
      )
      .replace(
        /<meta\s+name="description"[\s\S]*?content="[^"]*"[\s\S]*?\/?>/i,
        `<meta name="description" content="${safeDesc}" />`
      )
      .replace(
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="canonical" href="${safeCanonical}" />`
      )
      .replace(
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:url" content="${safeCanonical}" />`
      )
      .replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${socialTitle}" />`
      )
      .replace(
        /<meta\s+property="og:description"[\s\S]*?content="[^"]*"[\s\S]*?\/?>/i,
        `<meta property="og:description" content="${socialDesc}" />`
      )
      .replace(
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:image" content="${safeOgImage}" />`
      )
      .replace(
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:title" content="${socialTitle}" />`
      )
      .replace(
        /<meta\s+name="twitter:description"[\s\S]*?content="[^"]*"[\s\S]*?\/?>/i,
        `<meta name="twitter:description" content="${socialDesc}" />`
      )
      .replace(
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:image" content="${safeOgImage}" />`
      );
  }

  function isSpaHtmlNavigationRequest(req: express.Request): boolean {
    if (req.method !== "GET") return false;
    const reqPath = req.path.toLowerCase();
    if (
      reqPath.startsWith("/api/") ||
      reqPath.startsWith("/@") ||
      reqPath.startsWith("/src/") ||
      reqPath.startsWith("/components/") ||
      reqPath.startsWith("/assets/") ||
      reqPath.startsWith("/examples/") ||
      reqPath.startsWith("/node_modules/")
    ) {
      return false;
    }
    if (/\.[a-z0-9]{1,8}$/i.test(reqPath)) {
      return false;
    }
    const accept = String(req.headers.accept || "").toLowerCase();
    return accept.includes("text/html") || accept === "" || accept.includes("*/*");
  }

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    app.use(async (req, res, next) => {
      if (!isSpaHtmlNavigationRequest(req)) {
        return next();
      }
      try {
        const indexPath = path.join(process.cwd(), "index.html");
        const rawHtml = fs.readFileSync(indexPath, "utf8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const enrichedHtml = injectRouteSeoIntoHtml(transformed, req);
        res.status(200).setHeader("Content-Type", "text/html; charset=utf-8").end(enrichedHtml);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    const prodIndexPath = path.join(distPath, "index.html");
    const prodHtmlTemplate = fs.existsSync(prodIndexPath)
      ? fs.readFileSync(prodIndexPath, "utf8")
      : "";
    app.use(["/server.cjs", "/server.cjs.map"], (_req: any, res: any) => res.status(404).end());
    app.use(express.static(distPath, { dotfiles: "deny", index: false }));
    app.use((req, res) => {
      if (prodHtmlTemplate) {
        res
          .status(200)
          .setHeader("Content-Type", "text/html; charset=utf-8")
          .send(injectRouteSeoIntoHtml(prodHtmlTemplate, req));
      } else {
        res.sendFile(prodIndexPath);
      }
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Backend] Server running on http://localhost:${PORT}`);
  });
  // Slowloris / Socket exhaustion timeouts (120s allows large full-surah Al-Baqarah caching/slicing)
  server.headersTimeout = 20000;
  server.requestTimeout = 180000;
  server.keepAliveTimeout = 20000;
}

startServer();
