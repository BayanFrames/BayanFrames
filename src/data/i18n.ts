import {
  AppLanguage,
  AppTheme,
  LanguageMeta,
  SUPPORTED_LANGUAGES,
  isRtlLanguage,
  isValidAppLanguage,
  getLanguageMeta,
} from './languages';
import { WEST_EUROPE_LOCALES } from './locales/westEurope';
import { EAST_EUROPE_BALKAN_LOCALES } from './locales/eastEuropeBalkan';
import { TURKIC_MALAY_LOCALES } from './locales/turkicMalay';
import { MENA_SOUTH_ASIA_LOCALES } from './locales/menaSouthAsia';
import { AFRICA_SOUTH_INDIA_LOCALES } from './locales/africaAsia';
import { EAST_ASIA_LOCALES } from './locales/eastAsia';
import { NORDIC_SLAVIC_EXTRA_LOCALES } from './locales/nordicSlavicExtra';
import { BALKAN_MED_EXTRA_LOCALES } from './locales/balkanMedExtra';
import { AFRICA_WEST_EXTRA_LOCALES } from './locales/africaWestExtra';
import { SOUTH_SE_ASIA_EXTRA_LOCALES } from './locales/southSeAsiaExtra';

export type { AppLanguage, AppTheme, LanguageMeta };
export { SUPPORTED_LANGUAGES, isRtlLanguage, isValidAppLanguage, getLanguageMeta };

export interface Translations {
  brandName: string;
  navStudio: string;
  navQuran: string;
  navTemplates: string;
  navExport: string;
  exportVideo: string;
  rendering: string;
  signIn: string;
  signOut: string;
  settings: string;
  themeLabel: string;
  themeDark: string;
  themeLight: string;
  languageLabel: string;
  langEn: string;
  langAr: string;
  langFr: string;
  editorPrefs: string;
  autoFitTiming: string;
  close: string;

  // Inspector tabs
  tabSize: string;
  tabVisual: string;
  tabQuran: string;
  tabStyle: string;
  doneNextVisual: string;
  doneNextQuran: string;
  doneNextStyle: string;
  doneGoToExport: string;

  // Size tab
  sizeHeading: string;
  sizeDesc: string;
  customResLabel: string;
  widthLabel: string;
  heightLabel: string;

  // Visual tab
  customMediaHeading: string;
  uploadCustomMedia: string;
  uploadedPrefix: string;
  includedVideos: string;
  includedPhotos: string;
  includedDesigns: string;
  atmosphereMotion: string;
  contrastScrim: string;
  backdropBlur: string;
  vignette: string;
  cameraMotion: string;
  visualFilterAll: string;
  visualFilterVideos: string;
  visualFilterPhotos: string;
  visualFilterDesigns: string;
  searchVisualsPlaceholder: string;

  // Quran tab
  fromWebsite: string;
  customText: string;
  loadSurahAyahs: string;
  browseAll114: string;
  surahLabel: string;
  fromAyah: string;
  toAyah: string;
  translationLabel: string;
  fetchingVerses: string;
  loadVersesBtn: string;
  quickBuiltIn: string;
  editingSlide: string;
  ofWord: string;
  arabicTextLabel: string;
  translationSubLabel: string;
  citationLabel: string;
  ayahTimingTitle: string;
  startSec: string;
  durationSec: string;
  endSec: string;
  timingHintCustom: string;
  timingHintReciter: string;
  recitationAudioTrack: string;
  modeReciter: string;
  modeCustomMp3: string;
  modeSilent: string;
  quranReciterLabel: string;
  syncAllAyahsBtn: string;
  measuringQari: string;
  uploadAudioBtn: string;
  audioVolume: string;

  // Style tab
  compositionLayout: string;
  arabicFontLabel: string;
  translationFontLabel: string;
  arabicSize: string;
  translationSize: string;
  textColor: string;
  accentColor: string;
  verseTransition: string;
  showTranslation: string;
  showCitation: string;
  showBismillah: string;
  showAyahMarker: string;
  cornerBrackets: string;
  bottomProgressBar: string;
  watermarkLabel: string;

  // Stage & Timeline
  safeZone: string;
  chooseReciter: string;
  markNextAyah: string;
  setAyahEnd: string;
  syncToQari: string;
  syncing: string;
  addSlide: string;

  // Quran Browser View
  quranBrowserTitle: string;
  quranBrowserDesc: string;
  defaultReciter: string;
  instantPassages: string;
  loadInStudio: string;
  appendBtn: string;
  searchSurahPlaceholder: string;
  allFilter: string;
  meccanFilter: string;
  medinanFilter: string;
  startAyah: string;
  endAyah: string;
  replaceTimelineBtn: string;

  // Templates View
  templatesTitle: string;
  templatesDesc: string;
  useTemplateBtn: string;

  // Export View (Results prominent)
  exportTitle: string;
  exportDesc: string;
  selectCoreSizes: string;
  targetSizes: string;
  selectedWord: string;
  renderSettings: string;
  resolutionQuality: string;
  fullHd: string;
  fastHd: string;
  containerFormat: string;
  slidesCount: string;
  estDuration: string;
  audioModeLabel: string;
  cancelRender: string;
  generateVideoBtn: string;
  renderedResultsTitle: string;
  readyToRenderTitle: string;
  readyToRenderDesc: string;
  downloadVideo: string;
  latestOutput: string;

  // Background Sound (non-musical real-life ambience)
  backgroundSoundBtn: string;
  backgroundSoundTitle: string;
  searchSoundPlaceholder: string;
  ambientNatureOnlyNote: string;
  ambientVolumeLabel: string;
  applySoundBtn: string;
  ambientNoneLabel: string;

  // Account & Security
  accountSecurityTitle: string;
  signedInAsLabel: string;
  activeSessionsLabel: string;
  changePasswordBtn: string;
  currentPasswordLabel: string;
  newPasswordLabel: string;
  confirmNewPasswordLabel: string;
  updatePasswordBtn: string;
  passwordUpdatedMsg: string;
  signOutAllBtn: string;
  signInToSecureMsg: string;
  twoFactorTitle: string;
  twoFactorEnabledBadge: string;
  enableTwoFactorBtn: string;
  disableTwoFactorBtn: string;
  twoFactorCodeLabel: string;
  recentActivityTitle: string;
  passwordsMismatchError: string;
  passwordChangeFailedError: string;
  twoFactorSetupFailedError: string;
  twoFactorEnabledStatus: string;
  twoFactorInvalidCodeError: string;
  twoFactorDisabledStatus: string;
  twoFactorDisableFailedError: string;
  revokeSessionsFailedError: string;
  backupRecoveryTitle: string;
  generateSecretBtn: string;
  addKeyAuthenticatorHint: string;
  verifyActivateBtn: string;
  copyBtn: string;
  copiedBtn: string;
  activeDevicesTitle: string;
  currentDeviceLabel: string;
  revokeBtn: string;
  loadingVideo: string;
  bufferingVideo: string;
  videoLoadError: string;
  invalidMediaFile: string;
  suggestionsTitle: string;
  suggestionsHint: string;
  suggestionCategoryLabel: string;
  suggestionCatFeature: string;
  suggestionCatReciter: string;
  suggestionCatDesign: string;
  suggestionCatBug: string;
  suggestionMessageLabel: string;
  suggestionMessagePlaceholder: string;
  suggestionContactLabel: string;
  suggestionContactPlaceholder: string;
  submitSuggestionBtn: string;
  submittingSuggestionBtn: string;
  suggestionSuccessMsg: string;
  suggestionTooShortError: string;
  suggestionFailedError: string;
  sentSuggestionsTitle: string;
  ownerInboxTitle: string;
  deliveredEmailBadge: string;
  savedInboxBadge: string;
  deleteSuggestionBtn: string;
  recommendedBadge: string;
  selectedInStudioBadge: string;
  selectedFormatExportNote: string;
  exportWinTitle: string;
  exportWinDesc: string;
  creditsHeading: string;
  creditsQuranSource: string;
  creditsAudioSource: string;
  creditsCaptionTitle: string;
  copyCaptionBtn: string;
  captionCopiedMsg: string;
  shareVideoBtn: string;
  retryRenderBtn: string;
  skipToContent: string;
  legalPrivacy: string;
  legalTerms: string;
  legalCookies: string;
  legalRefund: string;
  cookiePrefsBtn: string;
  suggestionConsentLabel: string;
  suggestionConsentError: string;
  downloadMyDataBtn: string;
  deleteAccountBtn: string;
  deleteAccountConfirmTitle: string;
  deleteAccountConfirmDesc: string;
  deleteAccountConfirmBtn: string;
  deleteAccountFailedError: string;
  dataExportedMsg: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;
  zoomReset: string;
  decreaseLabel: string;
  increaseLabel: string;
  ayahSelectedLabel: string;
  ayahsSelectedLabel: string;
  selectColorTitle: string;
  customisedColorBtn: string;
  chosenColorLabel: string;
  cancelBtn: string;
  setColorBtn: string;
  signInWithGoogle: string;
  signInWithApple: string;
  signInWithGithub: string;
  orContinueWithEmail: string;
  signInModalSubtitle: string;
  signUpModalSubtitle: string;
  createAccountBtn: string;
  forgotPasswordLabel: string;
  resetPasswordSentMsg: string;
  emailVerificationSentMsg: string;
  protectedWorkspaceTitle: string;
  protectedWorkspaceDesc: string;
  protectedWorkspaceCta: string;
  backToHomeBtn: string;
  signedInProviderLabel: string;
  tryAsGuestBtn: string;
  tryAsGuestHint: string;
  guestModeBadge: string;

  // Ambient sound filters
  soundFilterAll: string;
  soundFilterWeather: string;
  soundFilterWater: string;
  soundFilterNature: string;

  // Auth modal fields & errors
  authFullNameLabel: string;
  authFullNamePlaceholder: string;
  authEmailLabel: string;
  authPasswordLabel: string;
  authBackToSignIn: string;
  authErrPopupClosed: string;
  authErrPopupBlocked: string;
  authErrOperationNotAllowed: string;
  authErrUnauthorizedDomain: string;
  authErrAccountExists: string;
  authErrInvalidCredential: string;
  authErrEmailInUse: string;
  authErrWeakPassword: string;
  authErrInvalidEmail: string;
  authErrTooManyRequests: string;
  authErrGeneric: string;
}

const EN: Translations = {
  brandName: 'BayanFrames',
  navStudio: 'Studio',
  navQuran: 'Quran Library',
  navTemplates: 'Templates',
  navExport: 'Batch Export',
  exportVideo: 'Export Video',
  rendering: 'Rendering...',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  settings: 'Settings',
  themeLabel: 'Appearance',
  themeDark: 'Dark',
  themeLight: 'Light',
  languageLabel: 'Language',
  langEn: 'English',
  langAr: 'العربية',
  langFr: 'Français',
  editorPrefs: 'Timing & Sync',
  autoFitTiming: 'Auto-fit slide durations to Qari audio',
  close: 'Close',

  tabSize: 'Size',
  tabVisual: 'Visual',
  tabQuran: 'Quran',
  tabStyle: 'Style',
  doneNextVisual: 'Done · Next: Visual',
  doneNextQuran: 'Done · Next: Quran',
  doneNextStyle: 'Done · Next: Style',
  doneGoToExport: 'Done · Export Video',

  sizeHeading: 'Platform & Aspect Ratio',
  sizeDesc: 'Switch canvas dimensions anytime — typography and framing adapt automatically.',
  customResLabel: 'Custom Resolution (px)',
  widthLabel: 'Width',
  heightLabel: 'Height',

  customMediaHeading: 'Custom Photo or Video',
  uploadCustomMedia: 'Upload Custom Photo or Video',
  uploadedPrefix: 'Uploaded',
  includedVideos: 'Included Motion Videos',
  includedPhotos: 'Included Photography',
  includedDesigns: 'Included Animated Designs',
  atmosphereMotion: 'Atmosphere & Motion',
  contrastScrim: 'Contrast Scrim',
  backdropBlur: 'Backdrop Blur',
  vignette: 'Vignette',
  cameraMotion: 'Camera Motion',
  visualFilterAll: 'All',
  visualFilterVideos: 'Videos',
  visualFilterPhotos: 'Photos',
  visualFilterDesigns: 'Designs',
  searchVisualsPlaceholder: 'Search videos, photos, designs...',

  fromWebsite: 'From Website',
  customText: 'Custom Text',
  loadSurahAyahs: 'Load Surah & Ayahs',
  browseAll114: 'Browse All 114',
  surahLabel: 'Surah',
  fromAyah: 'From Ayah',
  toAyah: 'To Ayah',
  translationLabel: 'Translation',
  fetchingVerses: 'Fetching Verses...',
  loadVersesBtn: 'Load Verses to Video',
  quickBuiltIn: 'Quick Built-In Passages',
  editingSlide: 'Editing Slide',
  ofWord: 'of',
  arabicTextLabel: 'Arabic Text (RTL)',
  translationSubLabel: 'Translation / Subtitle',
  citationLabel: 'Citation / Reference',
  ayahTimingTitle: 'Timing',
  startSec: 'Start (s)',
  durationSec: 'Duration (s)',
  endSec: 'End (s)',
  timingHintCustom: 'Play your audio and press M (or Mark Next Ayah) to snap boundaries live.',
  timingHintReciter: 'Adjust duration/end time manually or sync automatically to the reciter below.',
  recitationAudioTrack: 'Recitation & Audio Track',
  modeReciter: 'Reciter',
  modeCustomMp3: 'Custom MP3',
  modeSilent: 'Silent',
  quranReciterLabel: 'Quran Reciter (Qari)',
  syncAllAyahsBtn: 'Sync All Ayahs to Qari Audio',
  measuringQari: 'Measuring Qari Timings...',
  uploadAudioBtn: 'Upload Audio (.mp3, .wav, .m4a)',
  audioVolume: 'Audio Volume',

  compositionLayout: 'Composition Layout',
  arabicFontLabel: 'Arabic Calligraphy Font',
  translationFontLabel: 'Translation Font',
  arabicSize: 'Arabic Size',
  translationSize: 'Translation Size',
  textColor: 'Text Color',
  accentColor: 'Accent & Ornament Color',
  verseTransition: 'Verse Transition',
  showTranslation: 'Show Translation',
  showCitation: 'Show Surah Citation',
  showBismillah: 'Show Bismillah Header',
  showAyahMarker: 'Show End-of-Ayah Marker ﴿١﴾',
  cornerBrackets: 'Corner Frame Brackets',
  bottomProgressBar: 'Bottom Progress Bar',
  watermarkLabel: 'Channel Watermark (optional)',

  safeZone: 'Safe Zone',
  chooseReciter: 'Choose Reciter',
  markNextAyah: 'Mark Next Ayah (M)',
  setAyahEnd: 'Set Ayah End (M)',
  syncToQari: 'Sync to Qari',
  syncing: 'Syncing...',
  addSlide: 'Add Slide',

  quranBrowserTitle: 'Quran Verse & Recitation Library',
  quranBrowserDesc:
    'Browse all 114 Surahs with Uthmani Arabic script, verified translations, and synchronized Qari recitations, or start from curated passages.',
  defaultReciter: 'Default Reciter',
  instantPassages: 'Instant Built-In Passages',
  loadInStudio: 'Load in Studio',
  appendBtn: 'Append',
  searchSurahPlaceholder: 'Search Surah by name or number (1–114)...',
  allFilter: 'All',
  meccanFilter: 'Meccan',
  medinanFilter: 'Medinan',
  startAyah: 'Start Ayah',
  endAyah: 'End Ayah',
  replaceTimelineBtn: 'Replace Timeline & Open Studio',

  templatesTitle: 'Starter Video Templates',
  templatesDesc:
    'Ready-made compositions calibrated for TikTok, Instagram Reels, Square Feeds, and 16:9 YouTube. Load any template and customize its Quran passage, background, or export dimensions.',
  useTemplateBtn: 'Use Template',

  exportTitle: 'Video Results & Multi-Size Export',
  exportDesc:
    'Generate downloadable videos across one or multiple social media sizes with synchronized audio, and preview every rendered result immediately.',
  selectCoreSizes: 'Select All Core Sizes (9:16, 4:5, 1:1, 16:9)',
  targetSizes: 'Target Video Sizes',
  selectedWord: 'selected',
  renderSettings: 'Render Settings',
  resolutionQuality: 'Resolution Quality',
  fullHd: 'Full HD (1080p+)',
  fastHd: 'Fast (720p)',
  containerFormat: 'Container Format',
  slidesCount: 'Slides',
  estDuration: 'Total Duration',
  audioModeLabel: 'Audio Mode',
  cancelRender: 'Cancel Render',
  generateVideoBtn: 'Generate Video',
  renderedResultsTitle: 'Generated Video Results',
  readyToRenderTitle: 'Your Rendered Video Results Will Appear Here',
  readyToRenderDesc:
    'Choose your target sizes on the left and click Generate Video to preview and download your finished videos.',
  downloadVideo: 'Download Video',
  latestOutput: 'Latest Output',

  backgroundSoundBtn: 'Background sound',
  backgroundSoundTitle: 'Background sound',
  searchSoundPlaceholder: 'Rain, Birds, Thunder...',
  ambientNatureOnlyNote: 'Natural real-life ambience only · No music',
  ambientVolumeLabel: 'Nature Sound Volume',
  applySoundBtn: 'Apply Sound',
  ambientNoneLabel: 'No',

  accountSecurityTitle: 'Account & Security',
  signedInAsLabel: 'Signed in as',
  activeSessionsLabel: 'Active sessions',
  changePasswordBtn: 'Change Password',
  currentPasswordLabel: 'Current Password',
  newPasswordLabel: 'New Password',
  confirmNewPasswordLabel: 'Confirm New Password',
  updatePasswordBtn: 'Update Password',
  passwordUpdatedMsg: 'Password updated and other sessions signed out.',
  signOutAllBtn: 'Sign Out All Devices',
  signInToSecureMsg: 'Sign in to manage your password and active sessions.',
  twoFactorTitle: 'Two-Factor Authentication (2FA)',
  twoFactorEnabledBadge: '2FA Protected',
  enableTwoFactorBtn: 'Enable 2FA Authenticator',
  disableTwoFactorBtn: 'Disable 2FA',
  twoFactorCodeLabel: '6-digit Authenticator Code',
  recentActivityTitle: 'Recent Security Activity',
  passwordsMismatchError: 'New passwords do not match.',
  passwordChangeFailedError: 'Unable to update password.',
  twoFactorSetupFailedError: 'Unable to initialize 2FA.',
  twoFactorEnabledStatus: '2FA enabled! Save your single-use recovery codes below.',
  twoFactorInvalidCodeError: 'Invalid 6-digit verification code.',
  twoFactorDisabledStatus: 'Two-factor authentication has been disabled.',
  twoFactorDisableFailedError: 'Unable to disable 2FA.',
  revokeSessionsFailedError: 'Unable to revoke sessions.',
  backupRecoveryTitle: 'Backup Recovery Codes (Save offline — shown once)',
  generateSecretBtn: 'Generate Secret',
  addKeyAuthenticatorHint: 'Add this key in Google Authenticator / 1Password / Authy:',
  verifyActivateBtn: 'Verify & Activate',
  copyBtn: 'Copy',
  copiedBtn: 'Copied',
  activeDevicesTitle: 'Active Devices',
  currentDeviceLabel: 'Current',
  revokeBtn: 'Revoke',
  loadingVideo: 'Loading video...',
  bufferingVideo: 'Buffering video...',
  videoLoadError: 'Unable to load background video.',
  invalidMediaFile: 'Unsupported or corrupted media file.',
  suggestionsTitle: 'User Suggestions',
  suggestionsHint: 'Share an idea, reciter request, or improvement for BayanFrames.',
  suggestionCategoryLabel: 'Topic',
  suggestionCatFeature: 'Feature',
  suggestionCatReciter: 'Reciter',
  suggestionCatDesign: 'Design',
  suggestionCatBug: 'Issue',
  suggestionMessageLabel: 'Your suggestion',
  suggestionMessagePlaceholder: 'Tell us what you would like to see or improve...',
  suggestionContactLabel: 'Email or name (optional)',
  suggestionContactPlaceholder: 'optional@email.com',
  submitSuggestionBtn: 'Send Suggestion',
  submittingSuggestionBtn: 'Sending...',
  suggestionSuccessMsg: 'JazakAllahu Khayran! Your suggestion was sent.',
  suggestionTooShortError: 'Please write at least 5 characters.',
  suggestionFailedError: 'Unable to send suggestion right now.',
  sentSuggestionsTitle: 'Your Sent Suggestions',
  ownerInboxTitle: 'Visitor Suggestions Inbox',
  deliveredEmailBadge: 'Emailed',
  savedInboxBadge: 'Saved',
  deleteSuggestionBtn: 'Remove',
  recommendedBadge: 'Recommended',
  selectedInStudioBadge: 'Your Studio Choice',
  selectedFormatExportNote:
    'Pre-selected from your Studio size — check extra formats anytime to batch export.',
  exportWinTitle: 'Render complete — ready to publish',
  exportWinDesc: 'Your recitation video is rendered and ready for download below.',
  creditsHeading: 'Verified Sources & Attribution',
  creditsQuranSource: 'Mushaf & Text: Quran.com API v4 (KFGQPC Uthmani) & AlQuran Cloud',
  creditsAudioSource: 'Recitations: Islamic Network · EveryAyah · MP3Quran.net',
  creditsCaptionTitle: 'Video Description & Credits Template',
  copyCaptionBtn: 'Copy Caption & Credits',
  captionCopiedMsg: 'Credits copied!',
  shareVideoBtn: 'Share',
  retryRenderBtn: 'Retry Render',
  skipToContent: 'Skip to main content',
  legalPrivacy: 'Privacy Policy',
  legalTerms: 'Terms & Conditions',
  legalCookies: 'Cookie Policy',
  legalRefund: 'Refund & Free Access',
  cookiePrefsBtn: 'Cookie Preferences',
  suggestionConsentLabel: 'I consent to BayanFrames storing and reviewing this feedback per the Privacy Policy.',
  suggestionConsentError: 'Please confirm consent before submitting your feedback.',
  downloadMyDataBtn: 'Download My Data (JSON)',
  deleteAccountBtn: 'Delete Account',
  deleteAccountConfirmTitle: 'Permanently delete your account?',
  deleteAccountConfirmDesc: 'Enter your current password to permanently erase your account, sessions, and feedback.',
  deleteAccountConfirmBtn: 'Confirm Permanent Deletion',
  deleteAccountFailedError: 'Unable to delete account. Verify your password and try again.',
  dataExportedMsg: 'Your personal data JSON file has been downloaded.',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomFit: 'Fit',
  zoomReset: 'Reset zoom to fit',
  decreaseLabel: 'Decrease',
  increaseLabel: 'Increase',
  ayahSelectedLabel: 'ayah',
  ayahsSelectedLabel: 'ayahs',
  selectColorTitle: 'Select color',
  customisedColorBtn: 'Customise',
  chosenColorLabel: 'Chosen color',
  cancelBtn: 'Cancel',
  setColorBtn: 'Set',
  signInWithGoogle: 'Sign in with Google',
  signInWithApple: 'Sign in with Apple',
  signInWithGithub: 'Sign in with GitHub',
  orContinueWithEmail: 'or continue with email',
  signInModalSubtitle: 'Sign in to unlock the BayanFrames Studio and AI features.',
  signUpModalSubtitle: 'Create your BayanFrames account to access Studio & AI tools.',
  createAccountBtn: 'Create Account',
  forgotPasswordLabel: 'Forgot password?',
  resetPasswordSentMsg: 'Password reset link sent to your email address.',
  emailVerificationSentMsg: 'Account created! A verification email has been sent to your inbox.',
  protectedWorkspaceTitle: 'Sign in to access BayanFrames Studio',
  protectedWorkspaceDesc: 'The main workspace and AI-assisted features are protected. Sign in with Google, Apple, GitHub, or email to continue.',
  protectedWorkspaceCta: 'Sign In to Continue',
  backToHomeBtn: 'Back to Home',
  signedInProviderLabel: 'Connected via',
  tryAsGuestBtn: 'Try as Guest',
  tryAsGuestHint: 'Create and export locally in your browser — sign in anytime to sync your account.',
  guestModeBadge: 'Guest',
  soundFilterAll: 'All',
  soundFilterWeather: 'Rain & Wind',
  soundFilterWater: 'Water & Sea',
  soundFilterNature: 'Forest & Night',
  authFullNameLabel: 'Full Name',
  authFullNamePlaceholder: 'Your name',
  authEmailLabel: 'Email Address',
  authPasswordLabel: 'Password',
  authBackToSignIn: 'Back to Sign In',
  authErrPopupClosed: 'Sign-in popup was closed before completing authentication.',
  authErrPopupBlocked: 'Popup was blocked by your browser. Please allow popups and try again.',
  authErrOperationNotAllowed: 'This sign-in provider is not enabled yet in Firebase Console (Authentication → Sign-in method).',
  authErrUnauthorizedDomain: 'This domain is not yet allowlisted under Firebase Authentication → Settings → Authorized domains.',
  authErrAccountExists: 'An account already exists with this email under a different sign-in provider.',
  authErrInvalidCredential: 'Invalid email address or password.',
  authErrEmailInUse: 'An account with this email already exists.',
  authErrWeakPassword: 'Password should be at least 6 characters long.',
  authErrInvalidEmail: 'Please enter a valid email address.',
  authErrTooManyRequests: 'Too many attempts. Please wait a moment and try again.',
  authErrGeneric: 'Authentication failed. Please try again.',
};

const AR: Translations = {
  brandName: 'فريمز بيان',
  navStudio: 'الاستوديو',
  navQuran: 'مكتبة القرآن',
  navTemplates: 'القوالب',
  navExport: 'التصدير والنتائج',
  exportVideo: 'تصدير الفيديو',
  rendering: 'جاري الإنشاء...',
  signIn: 'تسجيل الدخول',
  signOut: 'خروج',
  settings: 'الإعدادات',
  themeLabel: 'المظهر',
  themeDark: 'داكن',
  themeLight: 'فاتح',
  languageLabel: 'اللغة',
  langEn: 'English',
  langAr: 'العربية',
  langFr: 'Français',
  editorPrefs: 'التوقيت والمزامنة',
  autoFitTiming: 'مزامنة مدة الشرائح تلقائياً مع صوت القارئ',
  close: 'إغلاق',

  tabSize: 'المقاس',
  tabVisual: 'الخلفية',
  tabQuran: 'القرآن',
  tabStyle: 'التنسيق',
  doneNextVisual: 'تم · التالي: الخلفية',
  doneNextQuran: 'تم · التالي: القرآن',
  doneNextStyle: 'تم · التالي: التنسيق',
  doneGoToExport: 'تم · تصدير الفيديو',

  sizeHeading: 'المنصة ونسبة العرض',
  sizeDesc: 'بدّل أبعاد الفيديو في أي وقت — يتكيّف الخط والتنسيق تلقائياً.',
  customResLabel: 'أبعاد مخصصة (بكسل)',
  widthLabel: 'العرض',
  heightLabel: 'الارتفاع',

  customMediaHeading: 'صورة أو فيديو مخصص',
  uploadCustomMedia: 'رفع صورة أو فيديو خاص بك',
  uploadedPrefix: 'تم الرفع',
  includedVideos: 'فيديوهات خلفية جاهزة',
  includedPhotos: 'صور جاهزة مضمّنة',
  includedDesigns: 'تصاميم متحركة مضمّنة',
  atmosphereMotion: 'الإضاءة والحركة',
  contrastScrim: 'تعتيم الخلفية للوضوح',
  backdropBlur: 'ضبابية الخلفية',
  vignette: 'تظليل الحواف',
  cameraMotion: 'حركة الكاميرا',
  visualFilterAll: 'الكل',
  visualFilterVideos: 'فيديو',
  visualFilterPhotos: 'صور',
  visualFilterDesigns: 'تصاميم',
  searchVisualsPlaceholder: 'ابحث في الفيديوهات والصور والتصاميم...',

  fromWebsite: 'من الموقع',
  customText: 'نص مخصص',
  loadSurahAyahs: 'جلب سورة وآيات',
  browseAll114: 'تصفح 114 سورة',
  surahLabel: 'السورة',
  fromAyah: 'من الآية',
  toAyah: 'إلى الآية',
  translationLabel: 'الترجمة',
  fetchingVerses: 'جاري جلب الآيات...',
  loadVersesBtn: 'إضافة الآيات إلى الفيديو',
  quickBuiltIn: 'مختارات جاهزة وسريعة',
  editingSlide: 'تعديل الشريحة',
  ofWord: 'من',
  arabicTextLabel: 'النص القرآني / العربي',
  translationSubLabel: 'الترجمة أو الشرح',
  citationLabel: 'اسم السورة ورقم الآية',
  ayahTimingTitle: 'التوقيت',
  startSec: 'البداية (ث)',
  durationSec: 'المدة (ث)',
  endSec: 'النهاية (ث)',
  timingHintCustom: 'شغّل الصوت واضغط M (أو تحديد الآية التالية) لضبط الانتقال مباشرة.',
  timingHintReciter: 'عدّل المدة أو وقت النهاية يدوياً، أو زامنها تلقائياً مع صوت القارئ.',
  recitationAudioTrack: 'التلاوة والمسار الصوتي',
  modeReciter: 'قارئ',
  modeCustomMp3: 'ملف صوتي',
  modeSilent: 'صامت',
  quranReciterLabel: 'اختر القارئ',
  syncAllAyahsBtn: 'مزامنة جميع الآيات مع القارئ',
  measuringQari: 'جاري قياس مدة التلاوة...',
  uploadAudioBtn: 'رفع ملف صوتي (MP3 / WAV / M4A)',
  audioVolume: 'مستوى الصوت',

  compositionLayout: 'تخطيط التصميم',
  arabicFontLabel: 'الخط العربي',
  translationFontLabel: 'خط الترجمة',
  arabicSize: 'حجم الخط العربي',
  translationSize: 'حجم الترجمة',
  textColor: 'لون النص',
  accentColor: 'لون الزخرفة والمرجع',
  verseTransition: 'حركة انتقال الآيات',
  showTranslation: 'إظهار الترجمة',
  showCitation: 'إظهار اسم السورة والآية',
  showBismillah: 'إظهار البسملة أعلى النص',
  showAyahMarker: 'إظهار علامة نهاية الآية ﴿١﴾',
  cornerBrackets: 'إطار الزوايا الهندسي',
  bottomProgressBar: 'شريط التقدم السفلي',
  watermarkLabel: 'توقيع القناة (اختياري)',

  safeZone: 'المنطقة الآمنة',
  chooseReciter: 'اختر القارئ',
  markNextAyah: 'تحديد الآية التالية (M)',
  setAyahEnd: 'تحديد نهاية الآية (M)',
  syncToQari: 'مزامنة القارئ',
  syncing: 'جاري المزامنة...',
  addSlide: 'إضافة شريحة',

  quranBrowserTitle: 'مكتبة القرآن الكريم والتلاوات',
  quranBrowserDesc:
    'تصفح جميع السور الـ 114 بالرسم العثماني والترجمات المعتمدة مع التلاوات الصوتية، أو ابدأ من المختارات الجاهزة.',
  defaultReciter: 'القارئ الافتراضي',
  instantPassages: 'مقاطع جاهزة فورية',
  loadInStudio: 'فتح في الاستوديو',
  appendBtn: 'إضافة للتسلسل',
  searchSurahPlaceholder: 'ابحث باسم السورة أو رقمها (1–114)...',
  allFilter: 'الكل',
  meccanFilter: 'مكية',
  medinanFilter: 'مدنية',
  startAyah: 'بداية من الآية',
  endAyah: 'نهاية عند الآية',
  replaceTimelineBtn: 'استبدال الشرائح والعودة للاستوديو',

  templatesTitle: 'قوالب الفيديو الجاهزة',
  templatesDesc:
    'تصاميم معايرة مسبقاً لتيك توك وإنستغرام ويوتيوب. اختر أي قالب وعدّل الآيات أو الخلفية أو المقاس.',
  useTemplateBtn: 'استخدام القالب',

  exportTitle: 'النتائج والتصدير متعدد المقاسات',
  exportDesc:
    'أنشئ فيديوهات قابلة للتحميل لمختلف منصات التواصل الاجتماعي دفعة واحدة وشاهد النتائج فور اكتمالها.',
  selectCoreSizes: 'تحديد المقاسات الأساسية (9:16، 4:5، 1:1، 16:9)',
  targetSizes: 'المقاسات المطلوبة',
  selectedWord: 'محدد',
  renderSettings: 'إعدادات الجودة والصيغة',
  resolutionQuality: 'دقة الفيديو',
  fullHd: 'دقة عالية (1080p+)',
  fastHd: 'سريع (720p)',
  containerFormat: 'صيغة الملف',
  slidesCount: 'عدد الشرائح',
  estDuration: 'المدة الإجمالية',
  audioModeLabel: 'مصدر الصوت',
  cancelRender: 'إلغاء الإنشاء',
  generateVideoBtn: 'إنشاء الفيديو',
  renderedResultsTitle: 'نتائج الفيديو الجاهزة',
  readyToRenderTitle: 'ستظهر نتائج الفيديو المُنشأة هنا بوضوح',
  readyToRenderDesc:
    'اختر المقاسات المطلوبة ثم اضغط على إنشاء الفيديو لمعاينة النتيجة وتحميلها مباشرة.',
  downloadVideo: 'تحميل الفيديو',
  latestOutput: 'أحدث نتيجة',

  backgroundSoundBtn: 'صوت الخلفية',
  backgroundSoundTitle: 'صوت الخلفية الطبيعي',
  searchSoundPlaceholder: 'مطر، طيور، رعد...',
  ambientNatureOnlyNote: 'مؤثرات طبيعية واقعية فقط · بدون موسيقى',
  ambientVolumeLabel: 'مستوى صوت الطبيعة',
  applySoundBtn: 'تطبيق الصوت',
  ambientNoneLabel: 'بدون',

  accountSecurityTitle: 'الحساب والأمان',
  signedInAsLabel: 'مسجّل باسم',
  activeSessionsLabel: 'الجلسات النشطة',
  changePasswordBtn: 'تغيير كلمة المرور',
  currentPasswordLabel: 'كلمة المرور الحالية',
  newPasswordLabel: 'كلمة المرور الجديدة',
  confirmNewPasswordLabel: 'تأكيد كلمة المرور الجديدة',
  updatePasswordBtn: 'تحديث كلمة المرور',
  passwordUpdatedMsg: 'تم تحديث كلمة المرور وإنهاء الجلسات الأخرى.',
  signOutAllBtn: 'تسجيل الخروج من جميع الأجهزة',
  signInToSecureMsg: 'سجّل الدخول لإدارة كلمة المرور والجلسات النشطة.',
  twoFactorTitle: 'المصادقة الثنائية (2FA)',
  twoFactorEnabledBadge: 'محمي بالمصادقة الثنائية',
  enableTwoFactorBtn: 'تفعيل تطبيق المصادقة 2FA',
  disableTwoFactorBtn: 'تعطيل المصادقة الثنائية',
  twoFactorCodeLabel: 'رمز التحقق المكون من 6 أرقام',
  recentActivityTitle: 'نشاط الأمان الأخير',
  passwordsMismatchError: 'كلمتا المرور الجديدتان غير متطابقتين.',
  passwordChangeFailedError: 'تعذّر تحديث كلمة المرور.',
  twoFactorSetupFailedError: 'تعذّر بدء إعداد المصادقة الثنائية.',
  twoFactorEnabledStatus: 'تم تفعيل المصادقة الثنائية! احفظ رموز الاسترداد أحادية الاستخدام أدناه.',
  twoFactorInvalidCodeError: 'رمز التحقق المكون من 6 أرقام غير صحيح.',
  twoFactorDisabledStatus: 'تم تعطيل المصادقة الثنائية.',
  twoFactorDisableFailedError: 'تعذّر تعطيل المصادقة الثنائية.',
  revokeSessionsFailedError: 'تعذّر إنهاء الجلسات.',
  backupRecoveryTitle: 'رموز الاسترداد الاحتياطية (احفظها بأمان — تُعرض مرة واحدة)',
  generateSecretBtn: 'إنشاء مفتاح سري',
  addKeyAuthenticatorHint: 'أضف هذا المفتاح في تطبيق Google Authenticator أو 1Password أو Authy:',
  verifyActivateBtn: 'تحقق وتفعيل',
  copyBtn: 'نسخ',
  copiedBtn: 'تم النسخ',
  activeDevicesTitle: 'الأجهزة النشطة',
  currentDeviceLabel: 'الحالي',
  revokeBtn: 'إنهاء',
  loadingVideo: 'جاري تحميل الفيديو...',
  bufferingVideo: 'جاري تهيئة البث...',
  videoLoadError: 'تعذر تحميل فيديو الخلفية.',
  invalidMediaFile: 'ملف الوسائط غير مدعوم أو تالف.',
  suggestionsTitle: 'اقتراحات الزوار',
  suggestionsHint: 'شاركنا فكرة، طلب قارئ، أو أي اقتراح لتحسين فريمز بيان.',
  suggestionCategoryLabel: 'الموضوع',
  suggestionCatFeature: 'ميزة',
  suggestionCatReciter: 'قارئ',
  suggestionCatDesign: 'تصميم',
  suggestionCatBug: 'مشكلة',
  suggestionMessageLabel: 'اقتراحك',
  suggestionMessagePlaceholder: 'اكتب اقتراحك أو اسم القارئ أو التحسين المطلوب...',
  suggestionContactLabel: 'البريد الإلكتروني أو الاسم (اختياري)',
  suggestionContactPlaceholder: 'اختياري للتواصل معك',
  submitSuggestionBtn: 'إرسال الاقتراح',
  submittingSuggestionBtn: 'جاري الإرسال...',
  suggestionSuccessMsg: 'جزاك الله خيراً! تم إرسال اقتراحك بنجاح.',
  suggestionTooShortError: 'يرجى كتابة 5 أحرف على الأقل.',
  suggestionFailedError: 'تعذّر إرسال الاقتراح حالياً.',
  sentSuggestionsTitle: 'اقتراحاتك المرسلة',
  ownerInboxTitle: 'صندوق اقتراحات الزوار',
  deliveredEmailBadge: 'أُرسل بالبريد',
  savedInboxBadge: 'محفوظ',
  deleteSuggestionBtn: 'حذف',
  recommendedBadge: 'موصى به',
  selectedInStudioBadge: 'اختيارك في الاستوديو',
  selectedFormatExportNote:
    'محدّد تلقائياً حسب مقاسك في الاستوديو — يمكنك تحديد مقاسات إضافية للتصدير معاً.',
  exportWinTitle: 'اكتمل التصدير — الفيديو جاهز للنشر',
  exportWinDesc: 'تم تجهيز فيديو التلاوة بنجاح ويمكنك معاينته وتحميله الآن.',
  creditsHeading: 'المصادر المعتمدة والحقوق',
  creditsQuranSource: 'المصحف والنص: واجهة Quran.com v4 (مصحف المدينة) وAlQuran Cloud',
  creditsAudioSource: 'التلاوات الصوتية: Islamic Network · EveryAyah · MP3Quran.net',
  creditsCaptionTitle: 'قالب وصف الفيديو والإسناد',
  copyCaptionBtn: 'نسخ الوصف والإسناد',
  captionCopiedMsg: 'تم النسخ!',
  shareVideoBtn: 'مشاركة',
  retryRenderBtn: 'إعادة المحاولة',
  skipToContent: 'التخطي إلى المحتوى الرئيسي',
  legalPrivacy: 'سياسة الخصوصية',
  legalTerms: 'الشروط والأحكام',
  legalCookies: 'سياسة ملفات الارتباط',
  legalRefund: 'سياسة المجانية والاسترداد',
  cookiePrefsBtn: 'تفضيلات ملفات الارتباط',
  suggestionConsentLabel: 'أوافق على حفظ ومراجعة اقتراحي وفقاً لسياسة الخصوصية.',
  suggestionConsentError: 'يرجى تأكيد الموافقة على الخصوصية قبل إرسال الاقتراح.',
  downloadMyDataBtn: 'تنزيل بياناتي (JSON)',
  deleteAccountBtn: 'حذف الحساب نهائياً',
  deleteAccountConfirmTitle: 'هل تريد حذف حسابك نهائياً؟',
  deleteAccountConfirmDesc: 'أدخل كلمة المرور الحالية لمسح حسابك وجلساتك ومقترحاتك نهائياً.',
  deleteAccountConfirmBtn: 'تأكيد الحذف النهائي',
  deleteAccountFailedError: 'تعذّر حذف الحساب. تحقق من كلمة المرور وحاول مجدداً.',
  dataExportedMsg: 'تم تنزيل ملف بياناتك الشخصية بصيغة JSON.',
  zoomIn: 'تكبير',
  zoomOut: 'تصغير',
  zoomFit: 'ملاءمة',
  zoomReset: 'إعادة ضبط التكبير',
  decreaseLabel: 'إنقاص',
  increaseLabel: 'زيادة',
  ayahSelectedLabel: 'آية',
  ayahsSelectedLabel: 'آيات',
  selectColorTitle: 'اختر اللون',
  customisedColorBtn: 'تخصيص',
  chosenColorLabel: 'اللون المختار',
  cancelBtn: 'إلغاء',
  setColorBtn: 'تعيين',
  signInWithGoogle: 'تسجيل الدخول عبر Google',
  signInWithApple: 'تسجيل الدخول عبر Apple',
  signInWithGithub: 'تسجيل الدخول عبر GitHub',
  orContinueWithEmail: 'أو المتابعة بالبريد الإلكتروني',
  signInModalSubtitle: 'سجّل الدخول لفتح الاستوديو وميزات الذكاء الاصطناعي.',
  signUpModalSubtitle: 'أنشئ حسابك في فريمز بيان للوصول إلى الاستوديو والميزات الذكية.',
  createAccountBtn: 'إنشاء حساب',
  forgotPasswordLabel: 'نسيت كلمة المرور؟',
  resetPasswordSentMsg: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.',
  emailVerificationSentMsg: 'تم إنشاء الحساب وإرسال رسالة التحقق إلى بريدك الإلكتروني.',
  protectedWorkspaceTitle: 'سجّل الدخول للوصول إلى الاستوديو',
  protectedWorkspaceDesc: 'واجهة العمل الرئيسية وميزات الذكاء الاصطناعي محمية. سجّل الدخول عبر Google أو Apple أو GitHub أو البريد الإلكتروني للمتابعة.',
  protectedWorkspaceCta: 'تسجيل الدخول للمتابعة',
  backToHomeBtn: 'العودة إلى الرئيسية',
  signedInProviderLabel: 'متصل عبر',
  tryAsGuestBtn: 'التجربة كضيف',
  tryAsGuestHint: 'صمّم وصدّر محلياً من متصفحك، ويمكنك تسجيل الدخول في أي وقت لحفظ حسابك.',
  guestModeBadge: 'ضيف',
  soundFilterAll: 'الكل',
  soundFilterWeather: 'أمطار ورياح',
  soundFilterWater: 'مياه وبحار',
  soundFilterNature: 'غابات وليل',
  authFullNameLabel: 'الاسم الكامل',
  authFullNamePlaceholder: 'اسمك',
  authEmailLabel: 'البريد الإلكتروني',
  authPasswordLabel: 'كلمة المرور',
  authBackToSignIn: 'العودة إلى تسجيل الدخول',
  authErrPopupClosed: 'تم إلغاء نافذة تسجيل الدخول قبل إكمال العملية.',
  authErrPopupBlocked: 'قام المتصفح بحظر النافذة المنبثقة. يُرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.',
  authErrOperationNotAllowed: 'هذا المزوّد غير مفعّل بعد في Firebase Console (Authentication → Sign-in method).',
  authErrUnauthorizedDomain: 'هذا النطاق غير مضاف في Authorized domains داخل إعدادات مصادقة Firebase.',
  authErrAccountExists: 'يوجد حساب مسجّل بنفس البريد الإلكتروني عبر مزوّد مختلف. سجّل الدخول بالمزوّد الأول.',
  authErrInvalidCredential: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  authErrEmailInUse: 'هذا البريد الإلكتروني مسجّل بالفعل.',
  authErrWeakPassword: 'كلمة المرور ضعيفة جداً (يجب أن لا تقل عن 6 أحرف).',
  authErrInvalidEmail: 'يُرجى إدخال بريد إلكتروني صحيح.',
  authErrTooManyRequests: 'محاولات كثيرة متتالية. يُرجى الانتظار قليلاً ثم المحاولة.',
  authErrGeneric: 'تعذّر تسجيل الدخول. يُرجى المحاولة مجدداً.',
};

const FR: Translations = {
  brandName: 'BayanFrames',
  navStudio: 'Studio',
  navQuran: 'Bibliothèque Coran',
  navTemplates: 'Modèles',
  navExport: 'Exportation',
  exportVideo: 'Exporter la vidéo',
  rendering: 'Rendu en cours...',
  signIn: 'Connexion',
  signOut: 'Déconnexion',
  settings: 'Paramètres',
  themeLabel: 'Apparence',
  themeDark: 'Sombre',
  themeLight: 'Clair',
  languageLabel: 'Langue',
  langEn: 'English',
  langAr: 'العربية',
  langFr: 'Français',
  editorPrefs: 'Temps & Synchronisation',
  autoFitTiming: 'Adapter automatiquement la durée au récitant',
  close: 'Fermer',

  tabSize: 'Format',
  tabVisual: 'Visuel',
  tabQuran: 'Coran',
  tabStyle: 'Style',
  doneNextVisual: 'Terminé · Suivant : Visuel',
  doneNextQuran: 'Terminé · Suivant : Coran',
  doneNextStyle: 'Terminé · Suivant : Style',
  doneGoToExport: 'Terminé · Exporter la vidéo',

  sizeHeading: 'Plateforme & Format',
  sizeDesc: 'Changez les dimensions à tout moment — la typographie et le cadrage s’adaptent automatiquement.',
  customResLabel: 'Résolution personnalisée (px)',
  widthLabel: 'Largeur',
  heightLabel: 'Hauteur',

  customMediaHeading: 'Photo ou vidéo personnalisée',
  uploadCustomMedia: 'Importer une photo ou vidéo',
  uploadedPrefix: 'Importé',
  includedVideos: 'Vidéos naturelles incluses',
  includedPhotos: 'Photos incluses',
  includedDesigns: 'Designs animés inclus',
  atmosphereMotion: 'Atmosphère & Mouvement',
  contrastScrim: 'Voile de contraste',
  backdropBlur: 'Flou d’arrière-plan',
  vignette: 'Vignettage',
  cameraMotion: 'Mouvement de caméra',
  visualFilterAll: 'Tous',
  visualFilterVideos: 'Vidéos',
  visualFilterPhotos: 'Photos',
  visualFilterDesigns: 'Designs',
  searchVisualsPlaceholder: 'Rechercher vidéos, photos, designs...',

  fromWebsite: 'Depuis le catalogue',
  customText: 'Texte libre',
  loadSurahAyahs: 'Charger Sourate & Versets',
  browseAll114: 'Parcourir les 114',
  surahLabel: 'Sourate',
  fromAyah: 'Du verset',
  toAyah: 'Au verset',
  translationLabel: 'Traduction',
  fetchingVerses: 'Chargement des versets...',
  loadVersesBtn: 'Ajouter les versets à la vidéo',
  quickBuiltIn: 'Passages intégrés rapides',
  editingSlide: 'Édition de la séquence',
  ofWord: 'sur',
  arabicTextLabel: 'Texte arabe (RTL)',
  translationSubLabel: 'Traduction / Sous-titre',
  citationLabel: 'Référence de la sourate',
  ayahTimingTitle: 'Minutage',
  startSec: 'Début (s)',
  durationSec: 'Durée (s)',
  endSec: 'Fin (s)',
  timingHintCustom: 'Lancez l’audio et appuyez sur M (ou Verset suivant) pour caler les transitions en direct.',
  timingHintReciter: 'Ajustez la durée manuellement ou synchronisez automatiquement avec le récitant ci-dessous.',
  recitationAudioTrack: 'Récitation & Piste audio',
  modeReciter: 'Récitant',
  modeCustomMp3: 'MP3 perso',
  modeSilent: 'Muet',
  quranReciterLabel: 'Récitant du Coran (Qari)',
  syncAllAyahsBtn: 'Synchroniser tous les versets',
  measuringQari: 'Mesure des temps du récitant...',
  uploadAudioBtn: 'Importer un audio (.mp3, .wav, .m4a)',
  audioVolume: 'Volume audio',

  compositionLayout: 'Mise en page',
  arabicFontLabel: 'Calligraphie arabe',
  translationFontLabel: 'Police de traduction',
  arabicSize: 'Taille arabe',
  translationSize: 'Taille traduction',
  textColor: 'Couleur du texte',
  accentColor: 'Couleur d’accent & ornements',
  verseTransition: 'Transition des versets',
  showTranslation: 'Afficher la traduction',
  showCitation: 'Afficher la référence',
  showBismillah: 'Afficher la Basmala',
  showAyahMarker: 'Afficher le marqueur de fin ﴿١﴾',
  cornerBrackets: 'Coins géométriques',
  bottomProgressBar: 'Barre de progression',
  watermarkLabel: 'Filigrane de chaîne (optionnel)',

  safeZone: 'Zone de sécurité',
  chooseReciter: 'Choisir un récitant',
  markNextAyah: 'Verset suivant (M)',
  setAyahEnd: 'Fin du verset (M)',
  syncToQari: 'Synchro récitant',
  syncing: 'Synchronisation...',
  addSlide: 'Ajouter',

  quranBrowserTitle: 'Bibliothèque du Coran & Récitations',
  quranBrowserDesc:
    'Parcourez les 114 sourates avec le script othmani, des traductions vérifiées et des récitations synchronisées, ou partez des passages sélectionnés.',
  defaultReciter: 'Récitant par défaut',
  instantPassages: 'Passages rapides prêts à l’emploi',
  loadInStudio: 'Ouvrir au Studio',
  appendBtn: 'Ajouter',
  searchSurahPlaceholder: 'Rechercher une sourate par nom ou numéro (1–114)...',
  allFilter: 'Toutes',
  meccanFilter: 'Mecquoises',
  medinanFilter: 'Médinoises',
  startAyah: 'Verset de début',
  endAyah: 'Verset de fin',
  replaceTimelineBtn: 'Remplacer la timeline & ouvrir le Studio',

  templatesTitle: 'Modèles vidéo prêts à l’emploi',
  templatesDesc:
    'Compositions calibrées pour TikTok, Instagram Reels, formats carrés et YouTube 16:9. Chargez un modèle et personnalisez le passage, l’arrière-plan ou le format.',
  useTemplateBtn: 'Utiliser ce modèle',

  exportTitle: 'Résultats & Exportation multi-formats',
  exportDesc:
    'Générez des vidéos téléchargeables pour un ou plusieurs formats sociaux avec audio synchronisé, et prévisualisez immédiatement chaque rendu.',
  selectCoreSizes: 'Tout sélectionner (9:16, 4:5, 1:1, 16:9)',
  targetSizes: 'Formats cibles',
  selectedWord: 'sélectionné(s)',
  renderSettings: 'Paramètres de rendu',
  resolutionQuality: 'Qualité de résolution',
  fullHd: 'Full HD (1080p+)',
  fastHd: 'Rapide (720p)',
  containerFormat: 'Format de fichier',
  slidesCount: 'Séquences',
  estDuration: 'Durée totale',
  audioModeLabel: 'Source audio',
  cancelRender: 'Annuler le rendu',
  generateVideoBtn: 'Générer la vidéo',
  renderedResultsTitle: 'Vidéos générées',
  readyToRenderTitle: 'Vos vidéos générées apparaîtront ici',
  readyToRenderDesc:
    'Choisissez vos formats cibles à gauche puis cliquez sur Générer la vidéo pour prévisualiser et télécharger vos vidéos.',
  downloadVideo: 'Télécharger la vidéo',
  latestOutput: 'Dernier rendu',

  backgroundSoundBtn: 'Son d’ambiance',
  backgroundSoundTitle: 'Son d’ambiance',
  searchSoundPlaceholder: 'Pluie, Oiseaux, Orage...',
  ambientNatureOnlyNote: 'Ambiances naturelles réelles uniquement · Sans musique',
  ambientVolumeLabel: 'Volume des sons de la nature',
  applySoundBtn: 'Appliquer le son',
  ambientNoneLabel: 'Aucun',

  accountSecurityTitle: 'Compte & Sécurité',
  signedInAsLabel: 'Connecté en tant que',
  activeSessionsLabel: 'Sessions actives',
  changePasswordBtn: 'Changer le mot de passe',
  currentPasswordLabel: 'Mot de passe actuel',
  newPasswordLabel: 'Nouveau mot de passe',
  confirmNewPasswordLabel: 'Confirmer le nouveau mot de passe',
  updatePasswordBtn: 'Mettre à jour',
  passwordUpdatedMsg: 'Mot de passe mis à jour et autres sessions déconnectées.',
  signOutAllBtn: 'Déconnecter tous les appareils',
  signInToSecureMsg: 'Connectez-vous pour gérer votre mot de passe et vos sessions actives.',
  twoFactorTitle: 'Double authentification (2FA)',
  twoFactorEnabledBadge: 'Protégé par 2FA',
  enableTwoFactorBtn: 'Activer l’authentification 2FA',
  disableTwoFactorBtn: 'Désactiver la 2FA',
  twoFactorCodeLabel: 'Code à 6 chiffres',
  recentActivityTitle: 'Activité de sécurité récente',
  passwordsMismatchError: 'Les nouveaux mots de passe ne correspondent pas.',
  passwordChangeFailedError: 'Impossible de mettre à jour le mot de passe.',
  twoFactorSetupFailedError: "Impossible d'initialiser la 2FA.",
  twoFactorEnabledStatus: '2FA activée ! Enregistrez vos codes de secours ci-dessous.',
  twoFactorInvalidCodeError: 'Code de vérification à 6 chiffres invalide.',
  twoFactorDisabledStatus: "L'authentification à deux facteurs a été désactivée.",
  twoFactorDisableFailedError: 'Impossible de désactiver la 2FA.',
  revokeSessionsFailedError: 'Impossible de révoquer les sessions.',
  backupRecoveryTitle: 'Codes de secours (Conserver hors ligne — affichés une fois)',
  generateSecretBtn: 'Générer la clé',
  addKeyAuthenticatorHint: 'Ajoutez cette clé dans Google Authenticator / 1Password / Authy :',
  verifyActivateBtn: 'Vérifier et activer',
  copyBtn: 'Copier',
  copiedBtn: 'Copié',
  activeDevicesTitle: 'Appareils actifs',
  currentDeviceLabel: 'Actuel',
  revokeBtn: 'Révoquer',
  loadingVideo: 'Chargement de la vidéo...',
  bufferingVideo: 'Mise en mémoire tampon...',
  videoLoadError: 'Impossible de charger la vidéo d’arrière-plan.',
  invalidMediaFile: 'Fichier média non pris en charge ou corrompu.',
  suggestionsTitle: 'Suggestions',
  suggestionsHint: 'Partagez une idée, un récitant souhaité ou une amélioration.',
  suggestionCategoryLabel: 'Sujet',
  suggestionCatFeature: 'Idée',
  suggestionCatReciter: 'Récitant',
  suggestionCatDesign: 'Design',
  suggestionCatBug: 'Problème',
  suggestionMessageLabel: 'Votre suggestion',
  suggestionMessagePlaceholder: 'Décrivez ce que vous aimeriez voir ou améliorer...',
  suggestionContactLabel: 'E-mail ou nom (optionnel)',
  suggestionContactPlaceholder: 'optionnel@email.com',
  submitSuggestionBtn: 'Envoyer la suggestion',
  submittingSuggestionBtn: 'Envoi...',
  suggestionSuccessMsg: 'Merci ! Votre suggestion a bien été envoyée.',
  suggestionTooShortError: 'Veuillez écrire au moins 5 caractères.',
  suggestionFailedError: 'Impossible d’envoyer la suggestion pour le moment.',
  sentSuggestionsTitle: 'Vos suggestions envoyées',
  ownerInboxTitle: 'Boîte des suggestions visiteurs',
  deliveredEmailBadge: 'Envoyé par e-mail',
  savedInboxBadge: 'Enregistré',
  deleteSuggestionBtn: 'Supprimer',
  recommendedBadge: 'Recommandé',
  selectedInStudioBadge: 'Votre choix Studio',
  selectedFormatExportNote:
    'Présélectionné selon votre format Studio — cochez d’autres tailles pour exporter ensemble.',
  exportWinTitle: 'Rendu terminé — prêt à publier',
  exportWinDesc: 'Votre vidéo de récitation est prête à être prévisualisée et téléchargée.',
  creditsHeading: 'Sources vérifiées & Crédits',
  creditsQuranSource: 'Coran & Texte : API Quran.com v4 (Mushaf Othmânî) & AlQuran Cloud',
  creditsAudioSource: 'Récitations : Islamic Network · EveryAyah · MP3Quran.net',
  creditsCaptionTitle: 'Modèle de description & crédits',
  copyCaptionBtn: 'Copier la description',
  captionCopiedMsg: 'Copié !',
  shareVideoBtn: 'Partager',
  retryRenderBtn: 'Réessayer',
  skipToContent: 'Aller au contenu principal',
  legalPrivacy: 'Confidentialité',
  legalTerms: 'Conditions d’utilisation',
  legalCookies: 'Cookies',
  legalRefund: 'Accès gratuit & Remboursement',
  cookiePrefsBtn: 'Préférences cookies',
  suggestionConsentLabel: 'J’accepte que BayanFrames enregistre et examine ce message selon la Politique de confidentialité.',
  suggestionConsentError: 'Veuillez confirmer votre consentement avant d’envoyer.',
  downloadMyDataBtn: 'Télécharger mes données (JSON)',
  deleteAccountBtn: 'Supprimer le compte',
  deleteAccountConfirmTitle: 'Supprimer définitivement votre compte ?',
  deleteAccountConfirmDesc: 'Entrez votre mot de passe actuel pour effacer définitivement votre compte, vos sessions et vos messages.',
  deleteAccountConfirmBtn: 'Confirmer la suppression',
  deleteAccountFailedError: 'Impossible de supprimer le compte. Vérifiez votre mot de passe.',
  dataExportedMsg: 'Votre fichier de données personnelles (JSON) a été téléchargé.',
  zoomIn: 'Zoomer',
  zoomOut: 'Dézoomer',
  zoomFit: 'Ajuster',
  zoomReset: 'Réinitialiser le zoom',
  decreaseLabel: 'Diminuer',
  increaseLabel: 'Augmenter',
  ayahSelectedLabel: 'verset',
  ayahsSelectedLabel: 'versets',
  selectColorTitle: 'Choisir la couleur',
  customisedColorBtn: 'Personnaliser',
  chosenColorLabel: 'Couleur choisie',
  cancelBtn: 'Annuler',
  setColorBtn: 'Appliquer',
  signInWithGoogle: 'Continuer avec Google',
  signInWithApple: 'Continuer avec Apple',
  signInWithGithub: 'Continuer avec GitHub',
  orContinueWithEmail: 'ou continuer par e-mail',
  signInModalSubtitle: 'Connectez-vous pour accéder au Studio et aux fonctionnalités IA.',
  signUpModalSubtitle: 'Créez votre compte BayanFrames pour accéder au Studio et aux outils IA.',
  createAccountBtn: 'Créer un compte',
  forgotPasswordLabel: 'Mot de passe oublié ?',
  resetPasswordSentMsg: 'Un lien de réinitialisation a été envoyé à votre adresse e-mail.',
  emailVerificationSentMsg: 'Compte créé ! Un e-mail de vérification a été envoyé.',
  protectedWorkspaceTitle: 'Connectez-vous pour accéder au Studio',
  protectedWorkspaceDesc: 'L’espace principal et les fonctionnalités IA sont protégés. Connectez-vous avec Google, Apple, GitHub ou par e-mail pour continuer.',
  protectedWorkspaceCta: 'Se connecter pour continuer',
  backToHomeBtn: 'Retour à l’accueil',
  signedInProviderLabel: 'Connecté via',
  tryAsGuestBtn: 'Essayer en tant qu’invité',
  tryAsGuestHint: 'Créez et exportez localement dans votre navigateur — connectez-vous à tout moment.',
  guestModeBadge: 'Invité',
  soundFilterAll: 'Tout',
  soundFilterWeather: 'Pluie & Vent',
  soundFilterWater: 'Eau & Mer',
  soundFilterNature: 'Forêt & Nuit',
  authFullNameLabel: 'Nom complet',
  authFullNamePlaceholder: 'Votre nom',
  authEmailLabel: 'Adresse e-mail',
  authPasswordLabel: 'Mot de passe',
  authBackToSignIn: 'Retour à la connexion',
  authErrPopupClosed: 'La fenêtre de connexion a été fermée avant la fin.',
  authErrPopupBlocked: 'Le navigateur a bloqué la fenêtre contextuelle. Autorisez les popups et réessayez.',
  authErrOperationNotAllowed: 'Ce fournisseur n’est pas encore activé dans Firebase Console (Authentication → Sign-in method).',
  authErrUnauthorizedDomain: 'Ce domaine n’est pas autorisé dans Firebase Console (Authentication → Settings → Authorized domains).',
  authErrAccountExists: 'Un compte existe déjà avec cet e-mail via un autre fournisseur.',
  authErrInvalidCredential: 'Adresse e-mail ou mot de passe incorrect.',
  authErrEmailInUse: 'Cette adresse e-mail est déjà utilisée.',
  authErrWeakPassword: 'Le mot de passe doit contenir au moins 6 caractères.',
  authErrInvalidEmail: 'Veuillez saisir une adresse e-mail valide.',
  authErrTooManyRequests: 'Trop de tentatives. Veuillez patienter avant de réessayer.',
  authErrGeneric: 'Échec de l’authentification. Veuillez réessayer.',
};

const TRANSLATIONS_BY_LANG: Record<AppLanguage, Translations> = {
  en: EN,
  ar: AR,
  fr: FR,
  ...WEST_EUROPE_LOCALES,
  ...EAST_EUROPE_BALKAN_LOCALES,
  ...TURKIC_MALAY_LOCALES,
  ...MENA_SOUTH_ASIA_LOCALES,
  ...AFRICA_SOUTH_INDIA_LOCALES,
  ...EAST_ASIA_LOCALES,
  ...NORDIC_SLAVIC_EXTRA_LOCALES,
  ...BALKAN_MED_EXTRA_LOCALES,
  ...AFRICA_WEST_EXTRA_LOCALES,
  ...SOUTH_SE_ASIA_EXTRA_LOCALES,
};

export function getTranslations(lang: AppLanguage): Translations {
  return TRANSLATIONS_BY_LANG[lang] || EN;
}
