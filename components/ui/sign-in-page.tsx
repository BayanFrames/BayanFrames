'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  Lock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Sun,
  Moon,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import islamicArchImg from '@/src/assets/images/bg_islamic_arch_1794600392177.jpg';
import rainCourtyardImg from '@/src/assets/images/photo_rain_courtyard_1794855533899.jpg';
import desertDuskImg from '@/src/assets/images/bg_desert_dusk_1794600392247.jpg';
import desertCrescentImg from '@/src/assets/images/photo_desert_crescent_1794855517183.jpg';
import nightStarsImg from '@/src/assets/images/bg_night_stars_1794600392277.jpg';
import alpineLakeImg from '@/src/assets/images/photo_alpine_lake_1794855517234.jpg';
import oliveGroveImg from '@/src/assets/images/bg_olive_grove_1794600391737.jpg';
import autumnSunbeamsImg from '@/src/assets/images/photo_autumn_sunbeams_1794855533867.jpg';
import { AnimatedBrandLockup } from '@/src/components/BrandLogo';
import { SlidingSegmentedControl } from '@/src/components/MotionPrimitives';
import { LanguagePicker } from '@/src/components/LanguagePicker';
import {
  type AppLanguage,
  type AppTheme,
  getTranslations,
  isRtlLanguage,
} from '@/src/data/i18n';
import { type LoginCopy, getLoginCopy } from '@/src/data/loginI18n';
import {
  AuthUser,
  completePasswordReset,
  loginWithEmail,
  registerWithEmail,
  requestPasswordReset,
  verifyTwoFactorLogin,
  warmupAuthSecurity,
} from '@/src/services/authClient';

export interface LoginPageProps {
  initialMode?: 'login' | 'signup' | 'forgot';
  language?: AppLanguage;
  onChangeLanguage?: (lang: AppLanguage) => void;
  theme?: AppTheme;
  onChangeTheme?: (theme: AppTheme) => void;
  enteredViaCurtain?: boolean;
  onAuthSuccess?: (user: AuthUser) => void;
  onNavigateOut?: (path: string, direction?: 'forward' | 'back') => void;
  onGoBack?: () => void;
  backTarget?: string;
}

interface LoginBackdrop {
  id: string;
  src: string;
  alt: Partial<Record<AppLanguage, string>>;
  caption: Partial<Record<AppLanguage, string>>;
}

const LOGIN_BACKDROPS: LoginBackdrop[] = [
  {
    id: 'andalusian-arch',
    src: islamicArchImg,
    alt: {
      en: 'Andalusian Courtyard Architecture',
      ar: 'عمارة فناء أندلسي',
      fr: 'Architecture de cour andalouse',
    },
    caption: {
      en: 'Andalusian Limestone Courtyard',
      ar: 'فناء أندلسي مضيء',
      fr: 'Cour andalouse en pierre calcaire',
    },
  },
  {
    id: 'rain-courtyard',
    src: rainCourtyardImg,
    alt: {
      en: 'Rain-swept Stone Courtyard',
      ar: 'فناء حجري تحت المطر',
      fr: 'Cour en pierre sous la pluie',
    },
    caption: {
      en: 'Quiet Rain over Stone Courtyard',
      ar: 'مطر هادئ فوق الفناء الحجري',
      fr: 'Pluie paisible sur la cour de pierre',
    },
  },
  {
    id: 'desert-dusk',
    src: desertDuskImg,
    alt: {
      en: 'Golden Hour Desert Dunes',
      ar: 'كثبان الصحراء عند الغروب',
      fr: 'Dunes du désert au crépuscule',
    },
    caption: {
      en: 'Golden Hour Desert Horizon',
      ar: 'أفق الصحراء الذهبي عند الغروب',
      fr: 'Horizon désertique à l’heure dorée',
    },
  },
  {
    id: 'crescent-dunes',
    src: desertCrescentImg,
    alt: {
      en: 'Starry Desert under Crescent Moon',
      ar: 'كثبان الليل تحت الهلال والنجوم',
      fr: 'Désert nocturne sous le croissant',
    },
    caption: {
      en: 'Crescent Night over Quiet Dunes',
      ar: 'هلال الليل فوق الكثبان الساكنة',
      fr: 'Nuit étoilée et croissant sur les dunes',
    },
  },
  {
    id: 'midnight-canopy',
    src: nightStarsImg,
    alt: {
      en: 'Midnight Mountain Starlight',
      ar: 'سماء الجبل والنجوم ليلاً',
      fr: 'Ciel étoilé de montagne',
    },
    caption: {
      en: 'Midnight Mountain Starlight',
      ar: 'تأملات السماء والنجوم',
      fr: 'Voûte étoilée nocturne',
    },
  },
  {
    id: 'alpine-lake',
    src: alpineLakeImg,
    alt: {
      en: 'Mirror Alpine Lake at Dawn',
      ar: 'بحيرة جبلية صافية عند الفجر',
      fr: 'Lac alpin miroir à l’aube',
    },
    caption: {
      en: 'Still Alpine Reflection',
      ar: 'صفاء البحيرة الجبلية',
      fr: 'Reflet paisible sur le lac alpin',
    },
  },
  {
    id: 'olive-grove',
    src: oliveGroveImg,
    alt: {
      en: 'Morning Mist in an Olive Grove',
      ar: 'بستان الزيتون في ضباب الصباح',
      fr: 'Brume matinale dans l’oliveraie',
    },
    caption: {
      en: 'Dawn Olive Sanctuary',
      ar: 'بستان الزيتون عند الفجر',
      fr: 'Oliveraie baignée de brume',
    },
  },
  {
    id: 'autumn-sunbeams',
    src: autumnSunbeamsImg,
    alt: {
      en: 'Golden Forest Sunbeams',
      ar: 'أشعة الشمس الذهبية بين الأشجار',
      fr: 'Rayons dorés en forêt',
    },
    caption: {
      en: 'Warm Sanctuary Sunbeams',
      ar: 'أشعة الصباح الدافئة',
      fr: 'Lumière dorée à travers la canopée',
    },
  },
];

const BACKDROP_STORAGE_KEY = 'bayan_login_backdrop_idx';
let activeVisitBackdropIdx: number | null = null;

function resolveVisitBackdropIndex(): number {
  if (activeVisitBackdropIdx !== null) {
    return activeVisitBackdropIdx;
  }
  let nextIdx = 0;
  try {
    const raw = window.localStorage.getItem(BACKDROP_STORAGE_KEY);
    const parsed = raw !== null ? parseInt(raw, 10) : -1;
    if (Number.isInteger(parsed) && parsed >= 0) {
      nextIdx = (parsed + 1) % LOGIN_BACKDROPS.length;
    }
    window.localStorage.setItem(BACKDROP_STORAGE_KEY, String(nextIdx));
  } catch {
    nextIdx = Math.floor(Math.random() * LOGIN_BACKDROPS.length);
  }
  activeVisitBackdropIdx = nextIdx;
  return nextIdx;
}

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

function getPasswordStrength(
  pw: string,
  copy: LoginCopy
): {
  score: number;
  label: string;
  colorClass: string;
  hasLength: boolean;
  hasMixedCase: boolean;
  hasDigitOrSymbol: boolean;
} {
  const hasLength = pw.length >= 8 && pw.length <= 128;
  const hasMixedCase = /[A-Z]/.test(pw) && /[a-z]/.test(pw);
  const hasDigitOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(pw);

  if (!pw) {
    return {
      score: 0,
      label: '',
      colorClass: 'bg-gray-200',
      hasLength: false,
      hasMixedCase: false,
      hasDigitOrSymbol: false,
    };
  }
  let score = 0;
  if (hasLength) score += 1;
  if (hasMixedCase) score += 1;
  if (hasDigitOrSymbol) score += 1;
  if (pw.length >= 12 && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) {
    return {
      score: 1,
      label: copy.strengthWeak,
      colorClass: 'bg-red-500',
      hasLength,
      hasMixedCase,
      hasDigitOrSymbol,
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: copy.strengthFair,
      colorClass: 'bg-amber-500',
      hasLength,
      hasMixedCase,
      hasDigitOrSymbol,
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: copy.strengthStrong,
      colorClass: 'bg-emerald-500',
      hasLength,
      hasMixedCase,
      hasDigitOrSymbol,
    };
  }
  return {
    score: 4,
    label: copy.strengthVeryStrong,
    colorClass: 'bg-emerald-600',
    hasLength,
    hasMixedCase,
    hasDigitOrSymbol,
  };
}

function localizeServerError(rawMsg: string, language: AppLanguage, fallback: string): string {
  if (!rawMsg) return fallback;
  if (language === 'en') return rawMsg;
  const t = getTranslations(language);
  const lower = rawMsg.toLowerCase();

  if (lower.includes('invalid email or password')) {
    return t.authErrInvalidCredential;
  }
  if (lower.includes('already exists')) {
    return t.authErrEmailInUse;
  }
  if (lower.includes('valid email')) {
    return t.authErrInvalidEmail;
  }
  if (lower.includes('too common')) {
    return language === 'ar'
      ? 'كلمة المرور شائعة جداً. يُرجى اختيار كلمة مرور أقوى.'
      : language === 'fr'
      ? 'Ce mot de passe est trop courant. Choisissez un mot de passe plus fort.'
      : t.authErrWeakPassword;
  }
  if (lower.includes('repeated identical')) {
    return language === 'ar'
      ? 'لا يمكن أن تحتوي كلمة المرور على 4 أحرف متطابقة متتالية.'
      : language === 'fr'
      ? 'Le mot de passe ne peut pas contenir 4 caractères identiques consécutifs.'
      : t.authErrWeakPassword;
  }
  if (lower.includes('keyboard or number sequences')) {
    return language === 'ar'
      ? 'لا يمكن أن تحتوي كلمة المرور على تسلسلات لوحة مفاتيح أو أرقام واضحة.'
      : language === 'fr'
      ? 'Le mot de passe ne peut pas contenir de séquences évidentes de clavier ou de chiffres.'
      : t.authErrWeakPassword;
  }
  if (lower.includes('email username') || lower.includes('your name')) {
    return language === 'ar'
      ? 'لا يمكن أن تحتوي كلمة المرور على اسمك أو اسم بريدك الإلكتروني.'
      : language === 'fr'
      ? 'Le mot de passe ne peut pas contenir votre nom ou identifiant e-mail.'
      : t.authErrWeakPassword;
  }
  if (lower.includes('between 8 and 128') || lower.includes('uppercase and lowercase') || lower.includes('number or special')) {
    return t.authErrWeakPassword;
  }
  if (lower.includes('security token') || lower.includes('security verification')) {
    return language === 'ar'
      ? 'انتهت صلاحية رمز الأمان. يُرجى المحاولة مرة أخرى.'
      : language === 'fr'
      ? 'Le jeton de sécurité a expiré. Veuillez réessayer.'
      : t.authErrGeneric;
  }
  if (lower.includes('too many')) {
    return t.authErrTooManyRequests;
  }
  if (lower.includes('already used') && lower.includes('30-second')) {
    return language === 'ar'
      ? 'تم استخدام رمز التحقق هذا بالفعل. انتظر الرمز التالي بعد 30 ثانية.'
      : language === 'fr'
      ? 'Ce code a déjà été utilisé. Attendez le prochain code de 30 secondes.'
      : t.authErrGeneric;
  }
  if (
    lower.includes('invalid authenticator') ||
    lower.includes('2fa challenge') ||
    lower.includes('verification session')
  ) {
    return language === 'ar'
      ? 'انتهت جلسة التحقق أو الرمز غير صالح. يُرجى المحاولة مجدداً.'
      : language === 'fr'
      ? 'Session de vérification expirée ou code invalide.'
      : t.authErrGeneric;
  }
  if (lower.includes('recovery link')) {
    return language === 'ar'
      ? 'رابط استعادة كلمة المرور غير صالح أو منتهي الصلاحية.'
      : language === 'fr'
      ? 'Lien de récupération invalide ou expiré.'
      : t.authErrGeneric;
  }
  return rawMsg;
}

export function LoginPage({
  initialMode,
  language = 'en',
  onChangeLanguage,
  theme = 'dark',
  onChangeTheme,
  enteredViaCurtain = false,
  onAuthSuccess,
  onNavigateOut,
  onGoBack,
  backTarget = '/',
}: LoginPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const copy = getLoginCopy(language);
  const isRtl = isRtlLanguage(language);

  const [backdropIdx] = useState<number>(() => resolveVisitBackdropIndex());
  const backdrop = LOGIN_BACKDROPS[backdropIdx] || LOGIN_BACKDROPS[0];
  const [backdropLoaded, setBackdropLoaded] = useState(false);

  const navigateOut = (path: string, direction: 'forward' | 'back' = 'forward') => {
    activeVisitBackdropIdx = null;
    if (onNavigateOut) {
      onNavigateOut(path, direction);
    } else {
      navigate(path);
    }
  };

  const handleBack = () => {
    activeVisitBackdropIdx = null;
    if (onGoBack) {
      onGoBack();
    } else {
      navigateOut(backTarget, 'back');
    }
  };

  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();
  const initialResetToken = useMemo(
    () => new URLSearchParams(location.search).get('resetToken')?.trim() || '',
    [location.search]
  );

  const resolvedInitialMode: 'login' | 'signup' | 'forgot' | 'reset' = initialResetToken
    ? 'reset'
    : initialMode || (location.pathname === '/signup' ? 'signup' : 'login');

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset' | '2fa'>(
    resolvedInitialMode
  );
  const prevInitialModeRef = useRef(initialMode);
  const prevResetTokenRef = useRef(initialResetToken);

  const [resetToken, setResetToken] = useState<string>(initialResetToken);
  const [challengeToken, setChallengeToken] = useState<string>('');
  const [totpCode, setTotpCode] = useState<string>('');
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const totpInputRef = useRef<HTMLInputElement | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorShakeKey, setErrorShakeKey] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const triggerError = (msg: string) => {
    setErrorMessage(msg);
    setErrorShakeKey((k) => k + 1);
    const node = cardRef.current;
    if (node) {
      node.classList.remove('bayan-shake');
      void node.offsetWidth;
      node.classList.add('bayan-shake');
    }
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    rememberMe: false,
    acceptedTerms: false,
    website: '',
  });

  useEffect(() => {
    warmupAuthSecurity();
    const handlePageHide = () => {
      activeVisitBackdropIdx = null;
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  useEffect(() => {
    if (initialResetToken) {
      if (initialResetToken !== prevResetTokenRef.current) {
        prevResetTokenRef.current = initialResetToken;
        setResetToken(initialResetToken);
        setMode('reset');
      }
      // Immediately scrub sensitive resetToken from browser address bar & history
      navigate(location.pathname, { replace: true });
      return;
    }
    if (initialMode && initialMode !== prevInitialModeRef.current) {
      prevInitialModeRef.current = initialMode;
      setMode(initialMode);
    }
  }, [initialResetToken, initialMode, location.pathname, navigate]);

  useEffect(() => {
    if (!turnstileSiteKey || mode === '2fa') return;
    let cancelled = false;

    const renderWidget = () => {
      const api = (window as any).turnstile;
      if (cancelled || !api || !turnstileContainerRef.current) return;
      if (turnstileWidgetIdRef.current !== null) {
        try {
          api.remove(turnstileWidgetIdRef.current);
        } catch {
          // ignore
        }
      }
      turnstileWidgetIdRef.current = api.render(turnstileContainerRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token: string) => {
          setTurnstileToken(token);
          setErrorMessage(null);
        },
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken(''),
      });
    };

    if ((window as any).turnstile) {
      renderWidget();
    } else {
      const existing = document.querySelector('script[data-bayan-turnstile="1"]');
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.setAttribute('data-bayan-turnstile', '1');
        script.addEventListener('load', renderWidget);
        document.head.appendChild(script);
      } else {
        existing.addEventListener('load', renderWidget);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [turnstileSiteKey, mode]);

  const strength = useMemo(
    () => getPasswordStrength(formData.password, copy),
    [formData.password, copy]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setErrorMessage(null);
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handlePasswordKeyState = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const resetTurnstile = () => {
    setTurnstileToken('');
    const api = (window as any).turnstile;
    if (api && turnstileWidgetIdRef.current !== null) {
      try {
        api.reset(turnstileWidgetIdRef.current);
      } catch {
        // ignore
      }
    }
  };

  const switchMode = (nextMode: 'login' | 'signup' | 'forgot') => {
    setMode(nextMode);
    setChallengeToken('');
    setTotpCode('');
    setErrorMessage(null);
    setStatusMessage(null);
    setCapsLockOn(false);
    resetTurnstile();
    if (nextMode === 'signup') {
      navigate('/signup', { replace: true });
      window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 40);
    } else if (nextMode === 'login') {
      navigate('/login', { replace: true });
      window.setTimeout(() => emailInputRef.current?.focus({ preventScroll: true }), 40);
    } else if (nextMode === 'forgot') {
      window.setTimeout(() => emailInputRef.current?.focus({ preventScroll: true }), 40);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      const trimmedEmail = formData.email.trim().toLowerCase();

      if (mode === 'forgot') {
        if (!EMAIL_RE.test(trimmedEmail) || trimmedEmail.length > 160) {
          triggerError(copy.invalidEmailError);
          return;
        }
        const msg = await requestPasswordReset(
          trimmedEmail,
          formData.website,
          turnstileToken || undefined
        );
        setStatusMessage(msg);
        resetTurnstile();
        return;
      }

      if (mode === 'reset') {
        if (!strength.hasLength || !strength.hasMixedCase || !strength.hasDigitOrSymbol) {
          triggerError(copy.pwWeakError);
          return;
        }
        if (formData.password !== formData.confirmPassword) {
          triggerError(copy.pwMismatchError);
          return;
        }
        const msg = await completePasswordReset({
          token: resetToken,
          newPassword: formData.password,
          website: formData.website,
          turnstileToken: turnstileToken || undefined,
        });
        setFormData((prev) => ({ ...prev, password: '', confirmPassword: '' }));
        setResetToken('');
        setMode('login');
        setStatusMessage(msg);
        navigate('/login', { replace: true });
        resetTurnstile();
        return;
      }

      if (mode === 'signup') {
        if (!EMAIL_RE.test(trimmedEmail) || trimmedEmail.length > 160) {
          triggerError(copy.invalidEmailError);
          return;
        }
        if (!strength.hasLength || !strength.hasMixedCase || !strength.hasDigitOrSymbol) {
          triggerError(copy.pwWeakError);
          return;
        }
        if (formData.password !== formData.confirmPassword) {
          triggerError(copy.pwMismatchError);
          return;
        }
        if (!formData.acceptedTerms) {
          triggerError(copy.termsConsentError);
          return;
        }
        const user = await registerWithEmail({
          name: formData.name.trim(),
          email: trimmedEmail,
          password: formData.password,
          rememberMe: formData.rememberMe,
          acceptedTerms: formData.acceptedTerms,
          website: formData.website,
          turnstileToken: turnstileToken || undefined,
        });
        onAuthSuccess?.(user);
        navigateOut('/studio', 'forward');
        return;
      }

      if (mode === '2fa') {
        const user = await verifyTwoFactorLogin({
          challengeToken,
          code: totpCode.trim(),
        });
        onAuthSuccess?.(user);
        navigateOut('/studio', 'forward');
        return;
      }

      if (!EMAIL_RE.test(trimmedEmail) || trimmedEmail.length > 160) {
        triggerError(copy.invalidEmailError);
        return;
      }

      const result = await loginWithEmail({
        email: trimmedEmail,
        password: formData.password,
        rememberMe: formData.rememberMe,
        website: formData.website,
        turnstileToken: turnstileToken || undefined,
      });
      if (result.requiresTwoFactor || !('user' in result)) {
        if ('challengeToken' in result) {
          setChallengeToken(result.challengeToken);
        }
        setTotpCode('');
        setMode('2fa');
        setStatusMessage(copy.twoFactorStatusMsg);
        window.setTimeout(() => totpInputRef.current?.focus({ preventScroll: true }), 40);
        return;
      }
      onAuthSuccess?.(result.user);
      navigateOut('/studio', 'forward');
    } catch (err: any) {
      const rawMsg = typeof err?.message === 'string' ? err.message : '';
      triggerError(localizeServerError(rawMsg, language, copy.authFailedFallback));
      resetTurnstile();
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmMismatch =
    (mode === 'signup' || mode === 'reset') &&
    formData.confirmPassword.length > 0 &&
    formData.password !== formData.confirmPassword;
  const confirmMatched =
    (mode === 'signup' || mode === 'reset') &&
    formData.confirmPassword.length > 0 &&
    formData.password === formData.confirmPassword;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen w-full bg-[#F4F5F7] dark:bg-[#0D0F14] flex flex-col lg:flex-row"
    >
      <a
        href="#auth-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C9963B] focus:text-[#0D0F14] focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {copy.skipToContent}
      </a>
      {/* Left / Start Panel - Rotating Curated Architectural Showcase */}
      <div className="relative h-56 sm:h-72 lg:h-auto lg:flex-1 overflow-hidden shrink-0 bg-[#0D0F14]">
        {/* Clean Back Button */}
        <div className="absolute top-5 start-5 z-20">
          <button
            type="button"
            onClick={handleBack}
            aria-label={backTarget === '/studio' ? copy.backToStudio : copy.backToHome}
            className="bayan-squash-press w-10 h-10 bg-black/45 backdrop-blur-md border border-white/15 rounded-full flex items-center justify-center hover:bg-black/65 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
          >
            <ArrowLeft className={`w-5 h-5 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <div className="absolute inset-0 bg-gradient-to-br from-[#161A24] via-[#0D0F14] to-[#1A150E]">
          <img
            src={backdrop.src}
            alt={backdrop.alt[language] || backdrop.alt.en}
            referrerPolicy="no-referrer"
            onLoad={() => setBackdropLoaded(true)}
            className={`w-full h-full object-cover transition-opacity duration-500 ${
              backdropLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F14]/92 via-[#0D0F14]/38 to-black/30" />
        </div>

        <div className="hidden lg:flex absolute bottom-8 inset-x-8 z-10 flex-col gap-2 text-white">
          <p className="text-xs uppercase tracking-[0.2em] text-[#D4A853] font-semibold">
            {backdrop.caption[language] || backdrop.caption.en}
          </p>
          <h2 className="text-2xl font-semibold leading-snug max-w-md text-balance">
            {copy.heroTitle}
          </h2>
          <p className="text-xs text-zinc-300 max-w-md leading-relaxed">{copy.heroDesc}</p>
        </div>
      </div>

      {/* Right / End Panel - Auth Form Console */}
      <main
        id="auth-main-content"
        className="flex-1 flex items-center justify-center bg-white dark:bg-[#12151C] px-5 py-8 sm:px-8"
      >
        <div ref={cardRef} data-shake-count={errorShakeKey} className="w-full max-w-md">
          {/* Top Brand + Language & Theme Controls */}
          <div className="mb-5 flex items-center justify-between gap-3">
            <AnimatedBrandLockup
              brandName={copy.brandName}
              enteredViaCurtain={enteredViaCurtain}
              logoClassName="w-9 h-9"
              textClassName="text-base font-semibold tracking-tight text-gray-900 dark:text-white"
            />

            {(onChangeLanguage || onChangeTheme) && (
              <div className="flex items-center gap-2 shrink-0">
                {onChangeLanguage && (
                  <LanguagePicker
                    value={language}
                    onChange={onChangeLanguage}
                    variant="compact"
                  />
                )}

                {onChangeTheme && (
                  <button
                    type="button"
                    onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
                    aria-label={theme === 'dark' ? copy.themeLightAria : copy.themeDarkAria}
                    className="bayan-squash-press w-8 h-8 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#0D0F14] text-gray-700 dark:text-zinc-200 hover:border-[#C9963B] dark:hover:border-[#D4A853] flex items-center justify-center"
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Segmented Tabs for Primary Modes */}
          {(mode === 'login' || mode === 'signup') && (
            <SlidingSegmentedControl
              value={mode}
              onChange={(next) => switchMode(next)}
              className="mb-6 grid p-1 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#0D0F14]"
              buttonClassName="py-2 px-3 rounded-lg text-xs font-semibold"
              indicatorClassName="bg-white dark:bg-[#1E2330] shadow-sm rounded-lg"
              options={[
                { id: 'login', label: copy.tabSignIn },
                { id: 'signup', label: copy.tabSignUp },
              ]}
            />
          )}

          <div key={mode} className="bayan-mode-enter">
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-1.5 text-balance">
                {mode === 'login' && copy.welcomeBack}
                {mode === 'signup' && copy.createAccount}
                {mode === 'forgot' && copy.resetPassword}
                {mode === 'reset' && copy.setNewPassword}
                {mode === '2fa' && copy.twoFactorTitle}
              </h1>
              {mode === 'login' || mode === 'signup' ? (
                <p className="text-sm text-gray-600 dark:text-zinc-400">
                  {mode === 'login' ? copy.loginSubtitle : copy.signupSubtitle}
                </p>
              ) : mode === '2fa' ? (
                <p className="text-sm text-gray-600 dark:text-zinc-400">
                  {copy.twoFactorSubtitlePrefix}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-[#B8862D] dark:text-[#D4A853] hover:underline font-medium"
                  >
                    {copy.startOverLink}
                  </button>
                  .
                </p>
              ) : mode === 'reset' ? (
                <p className="text-sm text-gray-600 dark:text-zinc-400">
                  {copy.resetSubtitlePrefix}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-[#B8862D] dark:text-[#D4A853] hover:underline font-medium"
                  >
                    {copy.returnToSignInLink}
                  </button>
                  .
                </p>
              ) : (
                <p className="text-sm text-gray-600 dark:text-zinc-400">
                  {copy.forgotSubtitlePrefix}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-[#B8862D] dark:text-[#D4A853] hover:underline font-medium"
                  >
                    {copy.returnToSignInLink}
                  </button>
                  .
                </p>
              )}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-xs text-red-700 dark:text-red-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                className="mb-5 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4 relative">
              {/* Bot honeypot trap — never visible or focusable to real users */}
              <div
                aria-hidden="true"
                className="absolute -left-[9999px] w-px h-px overflow-hidden opacity-0 pointer-events-none"
              >
                <label htmlFor="bayan-website-hp">Website</label>
                <input
                  id="bayan-website-hp"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.website}
                  onChange={handleInputChange}
                />
              </div>

              {mode === '2fa' ? (
                <div>
                  <label
                    htmlFor="bayan-totp"
                    className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5"
                  >
                    {copy.totpLabel}
                  </label>
                  <input
                    ref={totpInputRef}
                    id="bayan-totp"
                    type="text"
                    name="totpCode"
                    dir="ltr"
                    autoComplete="one-time-code"
                    inputMode="text"
                    spellCheck={false}
                    autoCapitalize="none"
                    autoCorrect="off"
                    value={totpCode}
                    onChange={(e) => {
                      setErrorMessage(null);
                      setTotpCode(e.target.value);
                    }}
                    placeholder={copy.totpPlaceholder}
                    maxLength={24}
                    className="w-full px-4 py-3 bg-white dark:bg-[#0D0F14] border border-gray-300 dark:border-white/15 rounded-xl text-sm font-mono tabular-nums tracking-wider text-gray-900 dark:text-white focus:border-[#C9963B] focus:ring-2 focus:ring-[#C9963B]/25 outline-none text-start transition-colors"
                    required
                  />
                </div>
              ) : mode !== 'reset' ? (
                <>
                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="bayan-name"
                        className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5"
                      >
                        {copy.fullNameLabel}
                      </label>
                      <input
                        ref={nameInputRef}
                        id="bayan-name"
                        type="text"
                        name="name"
                        autoComplete="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder={copy.fullNamePlaceholder}
                        maxLength={80}
                        className="w-full px-4 py-3 bg-white dark:bg-[#0D0F14] border border-gray-300 dark:border-white/15 rounded-xl text-sm text-gray-900 dark:text-white focus:border-[#C9963B] focus:ring-2 focus:ring-[#C9963B]/25 outline-none transition-colors"
                        required
                      />
                    </div>
                  )}

                  {/* Email */}
                  <div>
                    <label
                      htmlFor="bayan-email"
                      className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5"
                    >
                      {copy.emailLabel}
                    </label>
                    <input
                      ref={emailInputRef}
                      id="bayan-email"
                      type="email"
                      name="email"
                      dir="ltr"
                      autoComplete="email"
                      spellCheck={false}
                      autoCapitalize="none"
                      autoCorrect="off"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="name@example.com"
                      maxLength={160}
                      className={`w-full px-4 py-3 bg-white dark:bg-[#0D0F14] border border-gray-300 dark:border-white/15 rounded-xl text-sm text-gray-900 dark:text-white focus:border-[#C9963B] focus:ring-2 focus:ring-[#C9963B]/25 outline-none transition-colors ${
                        isRtl ? 'text-right' : 'text-left'
                      }`}
                      required
                    />
                  </div>
                </>
              ) : null}

              {/* Password */}
              {mode !== 'forgot' && mode !== '2fa' && (
                <div>
                  <label
                    htmlFor="bayan-password"
                    className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5"
                  >
                    {mode === 'reset' ? copy.newPasswordLabel : copy.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="bayan-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete={
                        mode === 'signup' || mode === 'reset' ? 'new-password' : 'current-password'
                      }
                      value={formData.password}
                      onChange={handleInputChange}
                      onKeyDown={handlePasswordKeyState}
                      onKeyUp={handlePasswordKeyState}
                      onBlur={() => setCapsLockOn(false)}
                      placeholder={
                        mode === 'signup' || mode === 'reset'
                          ? copy.passwordMinPlaceholder
                          : copy.passwordPlaceholder
                      }
                      minLength={mode === 'signup' || mode === 'reset' ? 8 : 1}
                      maxLength={128}
                      className="w-full px-4 py-3 pe-12 bg-white dark:bg-[#0D0F14] border border-gray-300 dark:border-white/15 rounded-xl text-sm text-gray-900 dark:text-white focus:border-[#C9963B] focus:ring-2 focus:ring-[#C9963B]/25 outline-none transition-colors"
                      required
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? copy.hidePasswordAria : copy.showPasswordAria}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute end-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4 text-gray-500 dark:text-zinc-400" />
                      ) : (
                        <Eye className="w-4 h-4 text-gray-500 dark:text-zinc-400" />
                      )}
                    </button>
                  </div>

                  {capsLockOn && (
                    <p className="mt-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400 inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.capsLockWarning}</span>
                    </p>
                  )}

                  {(mode === 'signup' || mode === 'reset') && (
                    <div className="mt-2.5 space-y-2">
                      {formData.password && (
                        <>
                          <div className="grid grid-cols-4 gap-1">
                            {[1, 2, 3, 4].map((step) => (
                              <div
                                key={step}
                                className={`h-1 rounded-full transition-colors ${
                                  strength.score >= step
                                    ? strength.colorClass
                                    : 'bg-gray-200 dark:bg-white/10'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-[11px] font-medium text-gray-600 dark:text-zinc-300">
                            {copy.strengthPrefix} {strength.label}
                          </p>
                        </>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                        {[
                          { met: strength.hasLength, text: copy.ruleMinLength },
                          { met: strength.hasMixedCase, text: copy.ruleMixedCase },
                          { met: strength.hasDigitOrSymbol, text: copy.ruleDigitOrSymbol },
                        ].map((rule) => (
                          <span
                            key={rule.text}
                            className={`inline-flex items-center gap-1 ${
                              rule.met
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : 'text-gray-500 dark:text-zinc-500'
                            }`}
                          >
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{rule.text}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {(mode === 'signup' || mode === 'reset') && (
                <div>
                  <label
                    htmlFor="bayan-confirm-password"
                    className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5"
                  >
                    {copy.confirmPasswordLabel}
                  </label>
                  <input
                    id="bayan-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    onKeyDown={handlePasswordKeyState}
                    onKeyUp={handlePasswordKeyState}
                    placeholder={copy.confirmPasswordPlaceholder}
                    minLength={8}
                    maxLength={128}
                    aria-invalid={confirmMismatch}
                    className={`w-full px-4 py-3 bg-white dark:bg-[#0D0F14] border rounded-xl text-sm text-gray-900 dark:text-white focus:border-[#C9963B] focus:ring-2 focus:ring-[#C9963B]/25 outline-none transition-colors ${
                      confirmMismatch
                        ? 'border-red-400 dark:border-red-500/50'
                        : 'border-gray-300 dark:border-white/15'
                    }`}
                    required
                  />
                  {confirmMismatch && (
                    <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                      {copy.pwMismatchError}
                    </p>
                  )}
                  {confirmMatched && (
                    <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>{copy.passwordsMatchOk}</span>
                    </p>
                  )}
                </div>
              )}

              {/* Remember Me + Forgot Password */}
              {(mode === 'login' || mode === 'signup') && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-zinc-400 cursor-pointer">
                    <input
                      type="checkbox"
                      name="rememberMe"
                      checked={formData.rememberMe}
                      onChange={handleInputChange}
                      className="w-4 h-4 rounded border-gray-300 dark:border-white/20 accent-[#C9963B]"
                    />
                    <span>{copy.rememberMeLabel}</span>
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-sm text-[#B8862D] dark:text-[#D4A853] hover:underline font-medium"
                    >
                      {copy.forgotPasswordBtn}
                    </button>
                  )}
                </div>
              )}

              {/* Explicit Form Consent for Account Registration */}
              {mode === 'signup' && (
                <div className="pt-1">
                  <label
                    htmlFor="bayan-accept-terms"
                    className="flex items-start gap-2.5 text-xs text-gray-700 dark:text-zinc-300 leading-relaxed cursor-pointer"
                  >
                    <input
                      id="bayan-accept-terms"
                      type="checkbox"
                      name="acceptedTerms"
                      checked={formData.acceptedTerms}
                      onChange={handleInputChange}
                      required
                      className="mt-0.5 w-4 h-4 rounded border-gray-300 dark:border-white/25 accent-[#C9963B] shrink-0"
                    />
                    <span>
                      {copy.termsConsentPrefix}{' '}
                      <button
                        type="button"
                        onClick={() => navigateOut('/terms', 'forward')}
                        className="font-semibold text-[#8C6114] dark:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                      >
                        {copy.termsLinkLabel}
                      </button>{' '}
                      {copy.andWord}{' '}
                      <button
                        type="button"
                        onClick={() => navigateOut('/privacy', 'forward')}
                        className="font-semibold text-[#8C6114] dark:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                      >
                        {copy.privacyLinkLabel}
                      </button>
                      .
                    </span>
                  </label>
                </div>
              )}

              {turnstileSiteKey && mode !== '2fa' && (
                <div ref={turnstileContainerRef} className="flex justify-center" />
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={
                  isSubmitting || (Boolean(turnstileSiteKey) && mode !== '2fa' && !turnstileToken)
                }
                className="bayan-cta-anticipation w-full bg-slate-900 dark:bg-[#D4A853] text-white dark:text-[#0D0F14] py-3 px-4 rounded-xl text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#E0B96B] disabled:opacity-60 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : mode === 'forgot' || mode === 'reset' || mode === '2fa' ? (
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {mode === 'login' && (isSubmitting ? copy.submitLoginBusy : copy.submitLogin)}
                  {mode === 'signup' && (isSubmitting ? copy.submitSignupBusy : copy.submitSignup)}
                  {mode === 'forgot' && (isSubmitting ? copy.submitForgotBusy : copy.submitForgot)}
                  {mode === 'reset' && (isSubmitting ? copy.submitResetBusy : copy.submitReset)}
                  {mode === '2fa' && (isSubmitting ? copy.submit2faBusy : copy.submit2fa)}
                </span>
              </button>

              {/* Authoritative Security Architecture Note */}
              <div className="pt-4 mt-4 border-t border-gray-200 dark:border-white/10 flex items-center justify-center gap-2 text-[11px] text-gray-600 dark:text-zinc-400 text-center">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{copy.securityTrustFooter}</span>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
