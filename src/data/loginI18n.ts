import type { AppLanguage } from './languages';
import { getTranslations } from './i18n';
import { getHomeCopy } from './homeI18n';
import { getLegalCopy } from './legalI18n';

export interface LoginCopy {
  brandName: string;
  backToHome: string;
  backToStudio: string;
  heroTitle: string;
  heroDesc: string;
  welcomeBack: string;
  createAccount: string;
  resetPassword: string;
  setNewPassword: string;
  twoFactorTitle: string;
  tabSignIn: string;
  tabSignUp: string;
  loginSubtitle: string;
  signupSubtitle: string;
  twoFactorSubtitlePrefix: string;
  startOverLink: string;
  resetSubtitlePrefix: string;
  forgotSubtitlePrefix: string;
  returnToSignInLink: string;
  totpLabel: string;
  totpPlaceholder: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  emailLabel: string;
  passwordLabel: string;
  newPasswordLabel: string;
  passwordMinPlaceholder: string;
  passwordPlaceholder: string;
  showPasswordAria: string;
  hidePasswordAria: string;
  capsLockWarning: string;
  strengthPrefix: string;
  strengthWeak: string;
  strengthFair: string;
  strengthStrong: string;
  strengthVeryStrong: string;
  ruleMinLength: string;
  ruleMixedCase: string;
  ruleDigitOrSymbol: string;
  confirmPasswordLabel: string;
  confirmPasswordPlaceholder: string;
  passwordsMatchOk: string;
  rememberMeLabel: string;
  forgotPasswordBtn: string;
  submitLogin: string;
  submitLoginBusy: string;
  submitSignup: string;
  submitSignupBusy: string;
  submitForgot: string;
  submitForgotBusy: string;
  submitReset: string;
  submitResetBusy: string;
  submit2fa: string;
  submit2faBusy: string;
  pwWeakError: string;
  pwMismatchError: string;
  invalidEmailError: string;
  twoFactorStatusMsg: string;
  authFailedFallback: string;
  securityTrustFooter: string;
  themeDarkAria: string;
  themeLightAria: string;
  termsConsentPrefix: string;
  termsLinkLabel: string;
  andWord: string;
  privacyLinkLabel: string;
  termsConsentError: string;
  skipToContent: string;
}

const EN_LOGIN: LoginCopy = {
  brandName: 'BayanFrames',
  backToHome: 'Back to Home',
  backToStudio: 'Back to Studio',
  heroTitle: 'Verified Quranic typography & multi-format video rendering.',
  heroDesc:
    'Save your studio presets, synced surahs, and export templates in one private workspace.',
  welcomeBack: 'Welcome Back',
  createAccount: 'Create Account',
  resetPassword: 'Reset Password',
  setNewPassword: 'Set New Password',
  twoFactorTitle: 'Two-Factor Verification',
  tabSignIn: 'Sign In',
  tabSignUp: 'Create Account',
  loginSubtitle: 'Enter your credentials to continue to your studio.',
  signupSubtitle: 'Set up your private BayanFrames workspace.',
  twoFactorSubtitlePrefix: 'Verify with your 6-digit authenticator code, or',
  startOverLink: 'start over',
  resetSubtitlePrefix: 'Choose a strong new password for your account, or',
  forgotSubtitlePrefix: 'Enter your email address to request password recovery, or',
  returnToSignInLink: 'return to Sign In',
  totpLabel: 'Verification Code',
  totpPlaceholder: '6-digit verification code',
  fullNameLabel: 'Full Name',
  fullNamePlaceholder: 'Your name',
  emailLabel: 'Email Address',
  passwordLabel: 'Password',
  newPasswordLabel: 'New Password',
  passwordMinPlaceholder: 'At least 8 characters',
  passwordPlaceholder: 'Password',
  showPasswordAria: 'Show password',
  hidePasswordAria: 'Hide password',
  capsLockWarning: 'Caps Lock is on',
  strengthPrefix: 'Strength:',
  strengthWeak: 'Weak',
  strengthFair: 'Fair',
  strengthStrong: 'Strong',
  strengthVeryStrong: 'Very strong',
  ruleMinLength: '8+ characters',
  ruleMixedCase: 'Upper & lowercase',
  ruleDigitOrSymbol: 'Number or symbol',
  confirmPasswordLabel: 'Confirm Password',
  confirmPasswordPlaceholder: 'Re-enter your password',
  passwordsMatchOk: 'Passwords match',
  rememberMeLabel: 'Keep me signed in',
  forgotPasswordBtn: 'Forgot password?',
  submitLogin: 'Sign In',
  submitLoginBusy: 'Signing In...',
  submitSignup: 'Create Account',
  submitSignupBusy: 'Creating Account...',
  submitForgot: 'Request Reset',
  submitForgotBusy: 'Sending...',
  submitReset: 'Update Password',
  submitResetBusy: 'Updating Password...',
  submit2fa: 'Verify & Sign In',
  submit2faBusy: 'Verifying...',
  pwWeakError:
    'Password must be at least 8 characters and include uppercase, lowercase, and a number or symbol.',
  pwMismatchError: 'Passwords do not match.',
  invalidEmailError: 'Please enter a valid email address.',
  twoFactorStatusMsg: 'Enter the 6-digit verification code from your authenticator app.',
  authFailedFallback: 'Authentication failed. Please check your credentials.',
  securityTrustFooter: 'Encrypted connection · Private BayanFrames session',
  themeDarkAria: 'Switch to dark theme',
  themeLightAria: 'Switch to light theme',
  termsConsentPrefix: 'I agree to the',
  termsLinkLabel: 'Terms & Conditions',
  andWord: 'and',
  privacyLinkLabel: 'Privacy Policy',
  termsConsentError:
    'Please accept the Terms & Conditions and Privacy Policy to create an account.',
  skipToContent: 'Skip to sign in form',
};

const AR_LOGIN: LoginCopy = {
  brandName: 'فريمز بيان',
  backToHome: 'العودة إلى الرئيسية',
  backToStudio: 'العودة إلى الاستوديو',
  heroTitle: 'خطوط قرآنية موثقة وتصدير فيديو متعدد الصيغ.',
  heroDesc:
    'احفظ قوالب الاستوديو وتلاواتك المنسقة وإعدادات التصدير في مساحة عمل خاصة وآمنة.',
  welcomeBack: 'مرحباً بعودتك',
  createAccount: 'إنشاء حساب',
  resetPassword: 'إعادة تعيين كلمة المرور',
  setNewPassword: 'تعيين كلمة مرور جديدة',
  twoFactorTitle: 'التحقق بخطوتين',
  tabSignIn: 'تسجيل الدخول',
  tabSignUp: 'إنشاء حساب',
  loginSubtitle: 'أدخل بياناتك للمتابعة إلى مساحة عملك.',
  signupSubtitle: 'أنشئ مساحة عملك الخاصة في فريمز بيان.',
  twoFactorSubtitlePrefix: 'تحقق برمز المصادقة المكون من 6 أرقام، أو',
  startOverLink: 'البدء من جديد',
  resetSubtitlePrefix: 'اختر كلمة مرور جديدة قوية لحسابك، أو',
  forgotSubtitlePrefix: 'أدخل بريدك الإلكتروني لطلب استعادة كلمة المرور، أو',
  returnToSignInLink: 'العودة إلى تسجيل الدخول',
  totpLabel: 'رمز التحقق',
  totpPlaceholder: 'رمز التحقق المكون من 6 أرقام',
  fullNameLabel: 'الاسم الكامل',
  fullNamePlaceholder: 'اسمك الكامل',
  emailLabel: 'البريد الإلكتروني',
  passwordLabel: 'كلمة المرور',
  newPasswordLabel: 'كلمة المرور الجديدة',
  passwordMinPlaceholder: '8 أحرف على الأقل',
  passwordPlaceholder: 'كلمة المرور',
  showPasswordAria: 'إظهار كلمة المرور',
  hidePasswordAria: 'إخفاء كلمة المرور',
  capsLockWarning: 'مفتاح الأحرف الكبيرة (Caps Lock) مفعّل',
  strengthPrefix: 'القوة:',
  strengthWeak: 'ضعيفة',
  strengthFair: 'متوسطة',
  strengthStrong: 'قوية',
  strengthVeryStrong: 'قوية جداً',
  ruleMinLength: '8 أحرف فأكثر',
  ruleMixedCase: 'أحرف كبيرة وصغيرة',
  ruleDigitOrSymbol: 'رقم أو رمز',
  confirmPasswordLabel: 'تأكيد كلمة المرور',
  confirmPasswordPlaceholder: 'أعد إدخال كلمة المرور',
  passwordsMatchOk: 'كلمتا المرور متطابقتان',
  rememberMeLabel: 'البقاء مسجّل الدخول',
  forgotPasswordBtn: 'نسيت كلمة المرور؟',
  submitLogin: 'تسجيل الدخول',
  submitLoginBusy: 'جارٍ تسجيل الدخول...',
  submitSignup: 'إنشاء حساب',
  submitSignupBusy: 'جارٍ إنشاء الحساب...',
  submitForgot: 'إرسال طلب الاستعادة',
  submitForgotBusy: 'جارٍ الإرسال...',
  submitReset: 'تحديث كلمة المرور',
  submitResetBusy: 'جارٍ التحديث...',
  submit2fa: 'تحقق وسجّل الدخول',
  submit2faBusy: 'جارٍ التحقق...',
  pwWeakError:
    'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل وتحتوي على أحرف كبيرة وصغيرة ورقم أو رمز.',
  pwMismatchError: 'كلمتا المرور غير متطابقتين.',
  invalidEmailError: 'يُرجى إدخال بريد إلكتروني صحيح.',
  twoFactorStatusMsg: 'أدخل رمز التحقق المكون من 6 أرقام من تطبيق المصادقة الخاص بك.',
  authFailedFallback: 'فشل تسجيل الدخول. يُرجى التحقق من بياناتك.',
  securityTrustFooter: 'اتصال مشفّر · جلسة خاصة لـ فريمز بيان',
  themeDarkAria: 'التبديل إلى الوضع الداكن',
  themeLightAria: 'التبديل إلى الوضع الفاتح',
  termsConsentPrefix: 'أوافق على',
  termsLinkLabel: 'الشروط والأحكام',
  andWord: 'و',
  privacyLinkLabel: 'سياسة الخصوصية',
  termsConsentError: 'يُرجى الموافقة على الشروط والأحكام وسياسة الخصوصية لإنشاء الحساب.',
  skipToContent: 'التخطي إلى نموذج الدخول',
};

const FR_LOGIN: LoginCopy = {
  brandName: 'BayanFrames',
  backToHome: "Retour à l'accueil",
  backToStudio: 'Retour au Studio',
  heroTitle: 'Calligraphie coranique vérifiée et rendu vidéo multi-format.',
  heroDesc:
    "Enregistrez vos préréglages, sourates synchronisées et modèles d'export dans un espace privé.",
  welcomeBack: 'Bon retour',
  createAccount: 'Créer un compte',
  resetPassword: 'Réinitialiser le mot de passe',
  setNewPassword: 'Définir un nouveau mot de passe',
  twoFactorTitle: 'Vérification en deux étapes',
  tabSignIn: 'Connexion',
  tabSignUp: 'Créer un compte',
  loginSubtitle: 'Saisissez vos identifiants pour accéder à votre studio.',
  signupSubtitle: 'Configurez votre espace de travail privé BayanFrames.',
  twoFactorSubtitlePrefix: 'Vérifiez avec votre code à 6 chiffres, ou',
  startOverLink: 'recommencer',
  resetSubtitlePrefix: 'Choisissez un nouveau mot de passe fort, ou',
  forgotSubtitlePrefix: 'Entrez votre e-mail pour réinitialiser le mot de passe, ou',
  returnToSignInLink: 'retourner à la connexion',
  totpLabel: 'Code de vérification',
  totpPlaceholder: 'Code de vérification à 6 chiffres',
  fullNameLabel: 'Nom complet',
  fullNamePlaceholder: 'Votre nom',
  emailLabel: 'Adresse e-mail',
  passwordLabel: 'Mot de passe',
  newPasswordLabel: 'Nouveau mot de passe',
  passwordMinPlaceholder: 'Au moins 8 caractères',
  passwordPlaceholder: 'Mot de passe',
  showPasswordAria: 'Afficher le mot de passe',
  hidePasswordAria: 'Masquer le mot de passe',
  capsLockWarning: 'Verr. Maj activé',
  strengthPrefix: 'Force :',
  strengthWeak: 'Faible',
  strengthFair: 'Moyenne',
  strengthStrong: 'Forte',
  strengthVeryStrong: 'Très forte',
  ruleMinLength: '8+ caractères',
  ruleMixedCase: 'Majuscule et minuscule',
  ruleDigitOrSymbol: 'Chiffre ou symbole',
  confirmPasswordLabel: 'Confirmer le mot de passe',
  confirmPasswordPlaceholder: 'Ressaisissez votre mot de passe',
  passwordsMatchOk: 'Les mots de passe correspondent',
  rememberMeLabel: 'Rester connecté',
  forgotPasswordBtn: 'Mot de passe oublié ?',
  submitLogin: 'Se connecter',
  submitLoginBusy: 'Connexion...',
  submitSignup: 'Créer un compte',
  submitSignupBusy: 'Création...',
  submitForgot: 'Demander la réinitialisation',
  submitForgotBusy: 'Envoi...',
  submitReset: 'Mettre à jour',
  submitResetBusy: 'Mise à jour...',
  submit2fa: 'Vérifier et se connecter',
  submit2faBusy: 'Vérification...',
  pwWeakError:
    'Le mot de passe doit contenir au moins 8 caractères avec majuscule, minuscule et chiffre ou symbole.',
  pwMismatchError: 'Les mots de passe ne correspondent pas.',
  invalidEmailError: 'Veuillez saisir une adresse e-mail valide.',
  twoFactorStatusMsg: 'Entrez le code de vérification à 6 chiffres de votre application.',
  authFailedFallback: "Échec de l'authentification. Veuillez vérifier vos identifiants.",
  securityTrustFooter: 'Connexion chiffrée · Session privée BayanFrames',
  themeDarkAria: 'Passer au thème sombre',
  themeLightAria: 'Passer au thème clair',
  termsConsentPrefix: "J'accepte les",
  termsLinkLabel: "Conditions d'utilisation",
  andWord: 'et la',
  privacyLinkLabel: 'Politique de confidentialité',
  termsConsentError: 'Veuillez accepter les conditions et la politique de confidentialité.',
  skipToContent: 'Aller au formulaire',
};

interface ExtraLoginStrings {
  welcomeBack: string;
  resetPassword: string;
  twoFactorTitle: string;
  confirmPasswordLabel: string;
  rememberMeLabel: string;
  pwMismatchError: string;
  termsConsentPrefix: string;
  andWord: string;
  submitForgot: string;
  submitReset: string;
  securityTrustFooter: string;
}

const EXTRA_LOGIN_STRINGS: Partial<Record<AppLanguage, ExtraLoginStrings>> = {
  id: { welcomeBack: 'Selamat Datang Kembali', resetPassword: 'Atur Ulang Kata Sandi', twoFactorTitle: 'Verifikasi Dua Faktor', confirmPasswordLabel: 'Konfirmasi Kata Sandi', rememberMeLabel: 'Tetap masuk', pwMismatchError: 'Kata sandi tidak cocok.', termsConsentPrefix: 'Saya menyetujui', andWord: 'dan', submitForgot: 'Kirim Tautan Atur Ulang', submitReset: 'Perbarui Kata Sandi', securityTrustFooter: 'Koneksi terenkripsi · Sesi pribadi BayanFrames' },
  es: { welcomeBack: 'Bienvenido de nuevo', resetPassword: 'Restablecer contraseña', twoFactorTitle: 'Verificación en dos pasos', confirmPasswordLabel: 'Confirmar contraseña', rememberMeLabel: 'Mantener sesión iniciada', pwMismatchError: 'Las contraseñas no coinciden.', termsConsentPrefix: 'Acepto los', andWord: 'y la', submitForgot: 'Solicitar restablecimiento', submitReset: 'Actualizar contraseña', securityTrustFooter: 'Conexión cifrada · Sesión privada BayanFrames' },
  de: { welcomeBack: 'Willkommen zurück', resetPassword: 'Passwort zurücksetzen', twoFactorTitle: 'Zwei-Faktor-Verifizierung', confirmPasswordLabel: 'Passwort bestätigen', rememberMeLabel: 'Angemeldet bleiben', pwMismatchError: 'Passwörter stimmen nicht überein.', termsConsentPrefix: 'Ich akzeptiere die', andWord: 'und die', submitForgot: 'Zurücksetzen anfordern', submitReset: 'Passwort aktualisieren', securityTrustFooter: 'Verschlüsselte Verbindung · Private BayanFrames-Sitzung' },
  pt: { welcomeBack: 'Bem-vindo de volta', resetPassword: 'Redefinir senha', twoFactorTitle: 'Verificação em duas etapas', confirmPasswordLabel: 'Confirmar senha', rememberMeLabel: 'Manter conectado', pwMismatchError: 'As senhas não coincidem.', termsConsentPrefix: 'Concordo com os', andWord: 'e a', submitForgot: 'Solicitar redefinição', submitReset: 'Atualizar senha', securityTrustFooter: 'Conexão criptografada · Sessão privada BayanFrames' },
  it: { welcomeBack: 'Bentornato', resetPassword: 'Reimposta password', twoFactorTitle: 'Verifica in due passaggi', confirmPasswordLabel: 'Conferma password', rememberMeLabel: 'Resta connesso', pwMismatchError: 'Le password non corrispondono.', termsConsentPrefix: 'Accetto i', andWord: 'e l’', submitForgot: 'Richiedi ripristino', submitReset: 'Aggiorna password', securityTrustFooter: 'Connessione crittografata · Sessione privata BayanFrames' },
  nl: { welcomeBack: 'Welkom terug', resetPassword: 'Wachtwoord resetten', twoFactorTitle: 'Tweestapsverificatie', confirmPasswordLabel: 'Bevestig wachtwoord', rememberMeLabel: 'Aangemeld blijven', pwMismatchError: 'Wachtwoorden komen niet overeen.', termsConsentPrefix: 'Ik ga akkoord met de', andWord: 'en het', submitForgot: 'Reset aanvragen', submitReset: 'Wachtwoord bijwerken', securityTrustFooter: 'Versleutelde verbinding · Privésessie BayanFrames' },
  tr: { welcomeBack: 'Tekrar Hoş Geldiniz', resetPassword: 'Şifreyi Sıfırla', twoFactorTitle: 'İki Adımlı Doğrulama', confirmPasswordLabel: 'Şifreyi Onayla', rememberMeLabel: 'Oturumu açık tut', pwMismatchError: 'Şifreler eşleşmiyor.', termsConsentPrefix: 'Şunları kabul ediyorum:', andWord: 've', submitForgot: 'Sıfırlama İste', submitReset: 'Şifreyi Güncelle', securityTrustFooter: 'Şifreli bağlantı · Özel BayanFrames oturumu' },
  ms: { welcomeBack: 'Selamat Kembali', resetPassword: 'Tetapkan Semula Kata Laluan', twoFactorTitle: 'Pengesahan Dua Faktor', confirmPasswordLabel: 'Sahkan Kata Laluan', rememberMeLabel: 'Kekal log masuk', pwMismatchError: 'Kata laluan tidak sepadan.', termsConsentPrefix: 'Saya bersetuju dengan', andWord: 'dan', submitForgot: 'Mohon Tetapan Semula', submitReset: 'Kemas Kini Kata Laluan', securityTrustFooter: 'Sambungan disulitkan · Sesi peribadi BayanFrames' },
  ur: { welcomeBack: 'خوش آمدید', resetPassword: 'پاس ورڈ ری سیٹ کریں', twoFactorTitle: 'دو مرحلہ تصدیق', confirmPasswordLabel: 'پاس ورڈ کی تصدیق کریں', rememberMeLabel: 'لاگ ان رہیں', pwMismatchError: 'پاس ورڈ مماثل نہیں ہیں۔', termsConsentPrefix: 'میں متفق ہوں', andWord: 'اور', submitForgot: 'ری سیٹ کی درخواست کریں', submitReset: 'پاس ورڈ اپ ڈیٹ کریں', securityTrustFooter: 'انکرپٹڈ کنکشن · نجی سیشن' },
  fa: { welcomeBack: 'خوش آمدید', resetPassword: 'بازنشانی گذرواژه', twoFactorTitle: 'تایید دو مرحله‌ای', confirmPasswordLabel: 'تایید گذرواژه', rememberMeLabel: 'مرا وارد نگه دار', pwMismatchError: 'گذرواژه‌ها مطابقت ندارند.', termsConsentPrefix: 'با موارد زیر موافقم:', andWord: 'و', submitForgot: 'درخواست بازنشانی', submitReset: 'به‌روزرسانی گذرواژه', securityTrustFooter: 'اتصال رمزنگاری‌شده · نشست خصوصی' },
  ru: { welcomeBack: 'С возвращением', resetPassword: 'Сброс пароля', twoFactorTitle: 'Двухфакторная проверка', confirmPasswordLabel: 'Подтвердите пароль', rememberMeLabel: 'Оставаться в системе', pwMismatchError: 'Пароли не совпадают.', termsConsentPrefix: 'Я принимаю', andWord: 'и', submitForgot: 'Запросить сброс', submitReset: 'Обновить пароль', securityTrustFooter: 'Зашифрованное соединение · Сессия BayanFrames' },
  bn: { welcomeBack: 'স্বাগতম', resetPassword: 'পাসওয়ার্ড রিসেট করুন', twoFactorTitle: 'দুই-ধাপের যাচাইকরণ', confirmPasswordLabel: 'পাসওয়ার্ড নিশ্চিত করুন', rememberMeLabel: 'সাইন ইন থাকুন', pwMismatchError: 'পাসওয়ার্ড মিলছে না।', termsConsentPrefix: 'আমি সম্মত', andWord: 'এবং', submitForgot: 'রিসেট অনুরোধ করুন', submitReset: 'পাসওয়ার্ড আপডেট করুন', securityTrustFooter: 'এনক্রিপ্টেড সংযোগ · ব্যক্তিগত BayanFrames সেশন' },
  hi: { welcomeBack: 'वापसी पर स्वागत है', resetPassword: 'पासवर्ड रीसेट करें', twoFactorTitle: 'दो-चरणीय सत्यापन', confirmPasswordLabel: 'पासवर्ड की पुष्टि करें', rememberMeLabel: 'साइन इन रहें', pwMismatchError: 'पासवर्ड मेल नहीं खाते।', termsConsentPrefix: 'मैं सहमत हूँ', andWord: 'और', submitForgot: 'रीसेट का अनुरोध करें', submitReset: 'पासवर्ड अपडेट करें', securityTrustFooter: 'एन्क्रिप्टेड कनेक्शन · निजी BayanFrames सत्र' },
  zh: { welcomeBack: '欢迎回来', resetPassword: '重置密码', twoFactorTitle: '双重验证', confirmPasswordLabel: '确认密码', rememberMeLabel: '保持登录', pwMismatchError: '两次输入的密码不一致。', termsConsentPrefix: '我同意', andWord: '和', submitForgot: '请求重置', submitReset: '更新密码', securityTrustFooter: '加密连接 · 私密 BayanFrames 会话' },
  ja: { welcomeBack: 'おかえりなさい', resetPassword: 'パスワードをリセット', twoFactorTitle: '2段階認証', confirmPasswordLabel: 'パスワードの確認', rememberMeLabel: 'ログイン状態を維持', pwMismatchError: 'パスワードが一致しません。', termsConsentPrefix: '同意します:', andWord: 'および', submitForgot: 'リセットをリクエスト', submitReset: 'パスワードを更新', securityTrustFooter: '暗号化接続 · プライベートセッション' },
  ko: { welcomeBack: '다시 오신 것을 환영합니다', resetPassword: '비밀번호 재설정', twoFactorTitle: '2단계 인증', confirmPasswordLabel: '비밀번호 확인', rememberMeLabel: '로그인 상태 유지', pwMismatchError: '비밀번호가 일치하지 않습니다.', termsConsentPrefix: '동의합니다:', andWord: '및', submitForgot: '재설정 요청', submitReset: '비밀번호 업데이트', securityTrustFooter: '암호화된 연결 · 비공개 세션' },
  no: { welcomeBack: 'Velkommen tilbake', resetPassword: 'Tilbakestill passord', twoFactorTitle: 'Tofaktorverifisering', confirmPasswordLabel: 'Bekreft passord', rememberMeLabel: 'Forbli innlogget', pwMismatchError: 'Passordene stemmer ikke overens.', termsConsentPrefix: 'Jeg godtar', andWord: 'og', submitForgot: 'Be om tilbakestilling', submitReset: 'Oppdater passord', securityTrustFooter: 'Kryptert tilkobling · Privat BayanFrames-økt' },
  da: { welcomeBack: 'Velkommen tilbage', resetPassword: 'Nulstil adgangskode', twoFactorTitle: 'Tofaktorbekræftelse', confirmPasswordLabel: 'Bekræft adgangskode', rememberMeLabel: 'Forbliv logget ind', pwMismatchError: 'Adgangskoderne stemmer ikke overens.', termsConsentPrefix: 'Jeg accepterer', andWord: 'og', submitForgot: 'Anmod om nulstilling', submitReset: 'Opdater adgangskode', securityTrustFooter: 'Krypteret forbindelse · Privat BayanFrames-session' },
  fi: { welcomeBack: 'Tervetuloa takaisin', resetPassword: 'Nollaa salasana', twoFactorTitle: 'Kaksivaiheinen vahvistus', confirmPasswordLabel: 'Vahvista salasana', rememberMeLabel: 'Pysy kirjautuneena', pwMismatchError: 'Salasanat eivät täsmää.', termsConsentPrefix: 'Hyväksyn', andWord: 'ja', submitForgot: 'Pyydä nollausta', submitReset: 'Päivitä salasana', securityTrustFooter: 'Salattu yhteys · Yksityinen BayanFrames-istunto' },
  cs: { welcomeBack: 'Vítejte zpět', resetPassword: 'Obnovit heslo', twoFactorTitle: 'Dvoufaktorové ověření', confirmPasswordLabel: 'Potvrdit heslo', rememberMeLabel: 'Zůstat přihlášen', pwMismatchError: 'Hesla se neshodují.', termsConsentPrefix: 'Souhlasím s', andWord: 'a', submitForgot: 'Požádat o obnovení', submitReset: 'Aktualizovat heslo', securityTrustFooter: 'Šifrované připojení · Soukromá relace BayanFrames' },
  uk: { welcomeBack: 'З поверненням', resetPassword: 'Скинути пароль', twoFactorTitle: 'Двофакторна перевірка', confirmPasswordLabel: 'Підтвердіть пароль', rememberMeLabel: 'Залишатися в системі', pwMismatchError: 'Паролі не збігаються.', termsConsentPrefix: 'Я приймаю', andWord: 'та', submitForgot: 'Надіслати запит', submitReset: 'Оновити пароль', securityTrustFooter: 'Зашифроване з’єднання · Приватна сесія BayanFrames' },
  bg: { welcomeBack: 'Добре дошли отново', resetPassword: 'Нулиране на парола', twoFactorTitle: 'Двуфакторна проверка', confirmPasswordLabel: 'Потвърдете паролата', rememberMeLabel: 'Запомни ме', pwMismatchError: 'Паролите не съвпадат.', termsConsentPrefix: 'Приемам', andWord: 'и', submitForgot: 'Заяви нулиране', submitReset: 'Обнови паролата', securityTrustFooter: 'Шифрована връзка · Частна сесия BayanFrames' },
  hr: { welcomeBack: 'Dobro došli natrag', resetPassword: 'Poništi lozinku', twoFactorTitle: 'Dvofaktorska provjera', confirmPasswordLabel: 'Potvrdi lozinku', rememberMeLabel: 'Ostani prijavljen', pwMismatchError: 'Lozinke se ne podudaraju.', termsConsentPrefix: 'Prihvaćam', andWord: 'i', submitForgot: 'Zatraži poništenje', submitReset: 'Ažuriraj lozinku', securityTrustFooter: 'Šifrirana veza · Privatna BayanFrames sesija' },
  sr: { welcomeBack: 'Добро дошли назад', resetPassword: 'Ресетуј лозинку', twoFactorTitle: 'Двофакторска провера', confirmPasswordLabel: 'Потврди лозинку', rememberMeLabel: 'Остани пријављен', pwMismatchError: 'Лозинке се не поклапају.', termsConsentPrefix: 'Прихватам', andWord: 'и', submitForgot: 'Затражи ресетовање', submitReset: 'Ажурирај лозинку', securityTrustFooter: 'Шифрована веза · Приватна BayanFrames сесија' },
  el: { welcomeBack: 'Καλώς ήρθατε ξανά', resetPassword: 'Επαναφορά κωδικού', twoFactorTitle: 'Έλεγχος δύο παραγόντων', confirmPasswordLabel: 'Επιβεβαίωση κωδικού', rememberMeLabel: 'Παραμονή σε σύνδεση', pwMismatchError: 'Οι κωδικοί δεν ταιριάζουν.', termsConsentPrefix: 'Αποδέχομαι τους', andWord: 'και την', submitForgot: 'Αίτημα επαναφοράς', submitReset: 'Ενημέρωση κωδικού', securityTrustFooter: 'Κρυπτογραφημένη σύνδεση · Ιδιωτική συνεδρία' },
  hu: { welcomeBack: 'Üdvözöljük újra', resetPassword: 'Jelszó visszaállítása', twoFactorTitle: 'Kétfaktoros hitelesítés', confirmPasswordLabel: 'Jelszó megerősítése', rememberMeLabel: 'Maradjak bejelentkezve', pwMismatchError: 'A jelszavak nem egyeznek.', termsConsentPrefix: 'Elfogadom a', andWord: 'és az', submitForgot: 'Visszaállítás kérése', submitReset: 'Jelszó frissítése', securityTrustFooter: 'Titkosított kapcsolat · Privát BayanFrames munkamenet' },
  sd: { welcomeBack: 'ڀلي ڪري آيا', resetPassword: 'پاسورڊ ٻيهر سيٽ ڪريو', twoFactorTitle: 'ٻہ مرحلو تصديق', confirmPasswordLabel: 'پاسورڊ جي تصديق ڪريو', rememberMeLabel: 'لاگ ان رهو', pwMismatchError: 'پاسورڊ هڪجهڙا ناهن.', termsConsentPrefix: 'مان متفق آهيان', andWord: '۽', submitForgot: 'ري سيٽ جي درخواست', submitReset: 'پاسورڊ اپڊيٽ ڪريو', securityTrustFooter: 'انڪرپٽڊ رابطو · خانگي BayanFrames سيشن' },
  dv: { welcomeBack: 'އަލުން މަރުޙަބާ', resetPassword: 'ޕާސްވޯޑް ރީސެޓްކުރޭ', twoFactorTitle: 'ޓޫ-ފެކްޓަރ ވެރިފިކޭޝަން', confirmPasswordLabel: 'ޕާސްވޯޑް ޔަޤީންކުރޭ', rememberMeLabel: 'ސައިން އިންވެފައި ބަހައްޓާ', pwMismatchError: 'ޕާސްވޯޑްތައް އެއްގޮތެއް ނޫން.', termsConsentPrefix: 'އެއްބަސްވަން', andWord: 'އަދި', submitForgot: 'ރީސެޓަށް އެދޭ', submitReset: 'ޕާސްވޯޑް އަޕްޑޭޓްކުރޭ', securityTrustFooter: 'އެންކްރިޕްޓެޑް ގުޅުން · ޕްރައިވެޓް BayanFrames ސެޝަން' },
  am: { welcomeBack: 'እንኳን በደህና ተመለሱ', resetPassword: 'የይለፍ ቃል ዳግም አስጀምር', twoFactorTitle: 'ባለሁለት-ደረጃ ማረጋገጫ', confirmPasswordLabel: 'የይለፍ ቃል አረጋግጥ', rememberMeLabel: 'እንደገባሁ አቆይ', pwMismatchError: 'የይለፍ ቃሎቹ አይዛመዱም።', termsConsentPrefix: 'እስማማለሁ', andWord: 'እና', submitForgot: 'ዳግም ማስጀመሪያ ጠይቅ', submitReset: 'የይለፍ ቃል አዘምን', securityTrustFooter: 'የተመሰጠረ ግንኙነት · የግል BayanFrames ክፍለ-ጊዜ' },
  om: { welcomeBack: 'Baga Nagaan Deebitan', resetPassword: 'Jecha Iccitii Haaromsi', twoFactorTitle: 'Mirkaneessa Sadarkaa Lamaa', confirmPasswordLabel: 'Jecha Iccitii Mirkaneessi', rememberMeLabel: 'Seensumaan tursi', pwMismatchError: 'Jechoonni iccitii wal hin simne.', termsConsentPrefix: 'Nan walii gala', andWord: 'fi', submitForgot: 'Haaromsa Gaafadhu', submitReset: 'Jecha Iccitii Haaromsi', securityTrustFooter: 'Walqunnamtii iccitii · BayanFrames Dhuunfaa' },
  yo: { welcomeBack: 'Kaabọ Pada', resetPassword: 'Tun Ọrọ Aṣina Ṣe', twoFactorTitle: 'Ìdánilójú Onípele Méjì', confirmPasswordLabel: 'Jẹ́rìísí Ọrọ Aṣina', rememberMeLabel: 'Jẹ́ kí n wà ní wíwọlé', pwMismatchError: 'Àwọn ọrọ aṣina kò bá ara wọn mu.', termsConsentPrefix: 'Mo faramọ́', andWord: 'àti', submitForgot: 'Beere fún ìtúnṣe', submitReset: 'Ṣàtúnṣe Ọrọ Aṣina', securityTrustFooter: 'Ìsopọ̀ tó ní ààbò · Àkókò BayanFrames Àdáni' },
  ig: { welcomeBack: 'Nnọọ Azụ', resetPassword: 'Tọgharịa Okwuntụghe', twoFactorTitle: 'Nkwenye Nzọụkwụ Abụọ', confirmPasswordLabel: 'Kwenye Okwuntụghe', rememberMeLabel: 'Debe m na nbanye', pwMismatchError: 'Okwuntụghe adabaghị.', termsConsentPrefix: 'Ekwenyere m na', andWord: 'na', submitForgot: 'Rịọ Ntọgharị', submitReset: 'Melite Okwuntụghe', securityTrustFooter: 'Njikọ ezoro ezo · Oge BayanFrames Nzuzo' },
  ff: { welcomeBack: 'A jaɓɓaama kadi', resetPassword: 'Artir Finnde', twoFactorTitle: 'Tabitinol Dabi Ɗiɗi', confirmPasswordLabel: 'Tabitin Finnde', rememberMeLabel: 'Heɗo e seŋorde', pwMismatchError: 'Finndeeji ɗii nanndaani.', termsConsentPrefix: 'Mi jaɓii', andWord: 'e', submitForgot: 'Ɗaɓɓit Artirde', submitReset: 'Hesɗitin Finnde', securityTrustFooter: 'Jokkondiral suuɗangal · BayanFrames Keeriindi' },
  wo: { welcomeBack: 'Dalal-jamm', resetPassword: 'Defaraat Baatu Jàll', twoFactorTitle: 'Wóoral gu ñaari yoon', confirmPasswordLabel: 'Wóoral Baatu Jàll', rememberMeLabel: 'Dugg ba tey', pwMismatchError: 'Baatu jàll yi yemooñu.', termsConsentPrefix: 'Nangu naa', andWord: 'ak', submitForgot: 'Laaj Defaraat', submitReset: 'Yeesal Baatu Jàll', securityTrustFooter: 'Jokkondiral mu wóor · BayanFrames Sutura' },
  ug: { welcomeBack: 'قايتىپ كەلگىنىڭىزگە مەرھابا', resetPassword: 'مەخپىي نومۇرنى قايتا بېكىتىش', twoFactorTitle: 'ئىككى باسقۇچلۇق دەلىللەش', confirmPasswordLabel: 'مەخپىي نومۇرنى جەزملەڭ', rememberMeLabel: 'كىرىش ھالىتىنى ساقلاش', pwMismatchError: 'مەخپىي نومۇرلار ماس كەلمىدى.', termsConsentPrefix: 'مەن قوشۇلىمەن:', andWord: 'ۋە', submitForgot: 'قايتا بېكىتىشنى تەلەپ قىلىش', submitReset: 'مەخپىي نومۇرنى يېڭىلاش', securityTrustFooter: 'شىفىرلانغان ئۇلىنىش · شەخسىي BayanFrames' },
  pa: { welcomeBack: 'ਜੀ ਆਇਆਂ ਨੂੰ', resetPassword: 'ਪਾਸਵਰਡ ਰੀਸੈਟ ਕਰੋ', twoFactorTitle: 'ਦੋ-ਪੜਾਵੀ ਪੁਸ਼ਟੀ', confirmPasswordLabel: 'ਪਾਸਵਰਡ ਪੱਕਾ ਕਰੋ', rememberMeLabel: 'ਸਾਈਨ ਇਨ ਰਹੋ', pwMismatchError: 'ਪਾਸਵਰਡ ਮੇਲ ਨਹੀਂ ਖਾਂਦੇ।', termsConsentPrefix: 'ਮੈਂ ਸਹਿਮਤ ਹਾਂ', andWord: 'ਅਤੇ', submitForgot: 'ਰੀਸੈਟ ਬੇਨਤੀ ਭੇਜੋ', submitReset: 'ਪਾਸਵਰਡ ਅੱਪਡੇਟ ਕਰੋ', securityTrustFooter: 'ਐਨਕ੍ਰਿਪਟਡ ਕਨੈਕਸ਼ਨ · ਨਿੱਜੀ BayanFrames ਸੈਸ਼ਨ' },
  si: { welcomeBack: 'ආයුබෝවන්, නැවත පැමිණීම සාදරයෙන් පිළිගනිමු', resetPassword: 'මුරපදය යළි සකසන්න', twoFactorTitle: 'ද්වි-සාධක සත්‍යාපනය', confirmPasswordLabel: 'මුරපදය තහවුරු කරන්න', rememberMeLabel: 'පිවිස සිටින්න', pwMismatchError: 'මුරපද නොගැලපේ.', termsConsentPrefix: 'මම එකඟ වෙමි', andWord: 'සහ', submitForgot: 'යළි සැකසුම ඉල්ලන්න', submitReset: 'මුරපදය යාවත්කාලීන කරන්න', securityTrustFooter: 'සංකේතාත්මක සබැඳිය · පෞද්ගලික BayanFrames සැසිය' },
  my: { welcomeBack: 'ပြန်လည် ကြိုဆိုပါသည်', resetPassword: 'စကားဝှက် ပြန်လည်သတ်မှတ်ရန်', twoFactorTitle: 'နှစ်ဆင့်ခံ အတည်ပြုချက်', confirmPasswordLabel: 'စကားဝှက် အတည်ပြုပါ', rememberMeLabel: 'ဝင်ရောက်ထားမည်', pwMismatchError: 'စကားဝှက်များ မတူညီပါ။', termsConsentPrefix: 'သဘောတူပါသည်', andWord: 'နှင့်', submitForgot: 'ပြန်လည်သတ်မှတ်ရန် တောင်းဆိုမည်', submitReset: 'စကားဝှက် အသစ်ပြောင်းမည်', securityTrustFooter: 'ကုဒ်ဝှက်ထားသော ချိတ်ဆက်မှု · သီးသန့် BayanFrames' },
  vi: { welcomeBack: 'Chào mừng trở lại', resetPassword: 'Đặt lại mật khẩu', twoFactorTitle: 'Xác minh hai bước', confirmPasswordLabel: 'Xác nhận mật khẩu', rememberMeLabel: 'Duy trì đăng nhập', pwMismatchError: 'Mật khẩu không khớp.', termsConsentPrefix: 'Tôi đồng ý với', andWord: 'và', submitForgot: 'Yêu cầu đặt lại', submitReset: 'Cập nhật mật khẩu', securityTrustFooter: 'Kết nối mã hóa · Phiên riêng tư BayanFrames' },
  tl: { welcomeBack: 'Maligayang Pagbabalik', resetPassword: 'I-reset ang Password', twoFactorTitle: 'Two-Factor Verification', confirmPasswordLabel: 'Kumpirmahin ang Password', rememberMeLabel: 'Manatiling naka-sign in', pwMismatchError: 'Hindi tugma ang mga password.', termsConsentPrefix: 'Sumasang-ayon ako sa', andWord: 'at', submitForgot: 'Humiling ng Reset', submitReset: 'I-update ang Password', securityTrustFooter: 'Naka-encrypt na koneksyon · Pribadong sesyon ng BayanFrames' },
};

export function getLoginCopy(lang: AppLanguage): LoginCopy {
  if (lang === 'en') return EN_LOGIN;
  if (lang === 'ar') return AR_LOGIN;
  if (lang === 'fr') return FR_LOGIN;

  const t = getTranslations(lang);
  const h = getHomeCopy(lang);
  const l = getLegalCopy(lang);
  const x = EXTRA_LOGIN_STRINGS[lang];

  return {
    ...EN_LOGIN,
    brandName: t.brandName,
    backToHome: t.backToHomeBtn,
    backToStudio: t.navStudio,
    heroTitle: h.heroTitle,
    heroDesc: t.protectedWorkspaceDesc,
    welcomeBack: x?.welcomeBack || t.signIn,
    createAccount: t.createAccountBtn,
    resetPassword: x?.resetPassword || t.forgotPasswordLabel,
    setNewPassword: x?.resetPassword || t.forgotPasswordLabel,
    twoFactorTitle: x?.twoFactorTitle || '2FA',
    tabSignIn: t.signIn,
    tabSignUp: t.createAccountBtn,
    loginSubtitle: t.signInModalSubtitle,
    signupSubtitle: t.signUpModalSubtitle,
    fullNameLabel: t.authFullNameLabel,
    fullNamePlaceholder: t.authFullNamePlaceholder,
    emailLabel: t.authEmailLabel,
    passwordLabel: t.authPasswordLabel,
    confirmPasswordLabel: x?.confirmPasswordLabel || t.authPasswordLabel,
    rememberMeLabel: x?.rememberMeLabel || EN_LOGIN.rememberMeLabel,
    forgotPasswordBtn: t.forgotPasswordLabel,
    submitLogin: t.signIn,
    submitLoginBusy: t.signIn,
    submitSignup: t.createAccountBtn,
    submitSignupBusy: t.createAccountBtn,
    submitForgot: x?.submitForgot || t.forgotPasswordLabel,
    submitReset: x?.submitReset || EN_LOGIN.submitReset,
    pwWeakError: t.authErrWeakPassword,
    pwMismatchError: x?.pwMismatchError || EN_LOGIN.pwMismatchError,
    invalidEmailError: t.authErrInvalidEmail,
    authFailedFallback: t.authErrGeneric,
    securityTrustFooter: x?.securityTrustFooter || `${h.navSecurity} · ${t.brandName}`,
    themeDarkAria: t.themeDark,
    themeLightAria: t.themeLight,
    termsConsentPrefix: x?.termsConsentPrefix || '•',
    termsLinkLabel: l.tabs.terms,
    andWord: x?.andWord || '&',
    privacyLinkLabel: l.tabs.privacy,
  };
}
