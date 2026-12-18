import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Loader2, Plus, ArrowLeft, ArrowRight } from 'lucide-react';
import { QuranSlide } from '../../types';
import {
  BUILTIN_COLLECTION,
  SURAH_INDEX,
  SurahSummary,
  TRANSLATION_EDITIONS,
  buildAudioUrl,
  buildReciterSelectOptions,
  fetchSurahVerses,
  formatSlideReferenceLabel,
  resolveSlidesAudioForReciter,
} from '../data/quranLibrary';
import { AppLanguage, Translations, getLanguageMeta, isRtlLanguage } from '../data/i18n';
import { ScrollFadeList } from './ScrollFadeList';
import { ScrollFadeSelect, ScrollFadeSelectOption } from './ScrollFadeSelect';
import { SlidingSegmentedControl } from './MotionPrimitives';
import { AyahStepper } from './AyahStepper';

interface QuranBrowserViewProps {
  currentReciterId: string;
  onSelectVerses: (slides: QuranSlide[], mode: 'replace' | 'append', projectTitle?: string) => void;
  onUpdateReciter: (reciterId: string) => void;
  language: AppLanguage;
  t: Translations;
}

export const QuranBrowserView: React.FC<QuranBrowserViewProps> = ({
  currentReciterId,
  onSelectVerses,
  onUpdateReciter,
  language,
  t,
}) => {
  const isRtl = isRtlLanguage(language);
  const DirectionArrow = isRtl ? ArrowLeft : ArrowRight;
  const resolveDefaultEdition = (lang: AppLanguage) => {
    const candidate = getLanguageMeta(lang).defaultQuranEditionId;
    return TRANSLATION_EDITIONS.some((ed) => ed.id === candidate) ? candidate : 'en.sahih';
  };
  const [query, setQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'All' | 'Meccan' | 'Medinan'>('All');
  const [activeSurah, setActiveSurah] = useState<SurahSummary>(SURAH_INDEX[0]);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(SURAH_INDEX[0].numberOfAyahs);
  const manualTranslationRef = useRef(false);
  const [translationId, setTranslationId] = useState(() => resolveDefaultEdition(language));
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!manualTranslationRef.current) {
      setTranslationId(resolveDefaultEdition(language));
    }
  }, [language]);

  const reciterOptions = useMemo<ScrollFadeSelectOption[]>(
    () => buildReciterSelectOptions(),
    []
  );

  const translationOptions = useMemo<ScrollFadeSelectOption[]>(
    () =>
      TRANSLATION_EDITIONS.map((ed) => ({
        value: ed.id,
        label: ed.name,
        badge: ed.language,
        searchText: `${ed.name} ${ed.language} ${ed.id}`,
      })),
    []
  );

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SURAH_INDEX.filter((s) => {
      if (revelationFilter !== 'All' && s.revelationType !== revelationFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q) ||
        String(s.number) === q
      );
    });
  }, [query, revelationFilter]);

  const handleSurahPick = (surah: SurahSummary) => {
    setActiveSurah(surah);
    setFromAyah(1);
    setToAyah(Math.min(6, surah.numberOfAyahs));
    setErrorMsg(null);
  };

  const handleLoadRange = async (mode: 'replace' | 'append') => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { slides } = await fetchSurahVerses(
        activeSurah.number,
        fromAyah,
        toAyah,
        translationId,
        currentReciterId
      );
      onSelectVerses(slides, mode, `Surah ${activeSurah.englishName}`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load verses.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadBuiltin = async (colId: string, mode: 'replace' | 'append') => {
    const col = BUILTIN_COLLECTION.find((c) => c.id === colId);
    if (!col || loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const surahMeta = SURAH_INDEX.find(
        (s) => s.number === col.verses[0]?.surahNumber
      );
      const rawSlides: QuranSlide[] = col.verses.map((v, idx) => ({
        id: `${col.id}-${v.ayahNumber}-${Date.now()}-${idx}`,
        surahNumber: v.surahNumber,
        surahNameArabic: surahMeta?.name,
        surahNameEnglish: surahMeta?.englishName,
        ayahNumber: v.ayahNumber,
        arabicText: v.arabicText,
        translationText: v.translationText,
        referenceLabel: formatSlideReferenceLabel(
          surahMeta?.englishName || 'Quran',
          v.surahNumber,
          v.ayahNumber,
          v.arabicText
        ),
        durationSec: Math.max(
          4,
          Math.min(28, Math.round(v.arabicText.split(/\s+/).length * 0.65 + 2.5))
        ),
        audioUrl: buildAudioUrl(v.globalAyahNumber, currentReciterId, v.surahNumber, v.ayahNumber),
      }));
      const slides = await resolveSlidesAudioForReciter(rawSlides, currentReciterId);
      onSelectVerses(slides, mode, col.title);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load verses.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F5F7] dark:bg-[#0D0F14] p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="border-b border-slate-200 dark:border-white/10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {t.quranBrowserTitle}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 max-w-2xl">
              {t.quranBrowserDesc}
            </p>
          </div>
          <div className="w-full md:w-72 space-y-1">
            <span className="text-[11px] text-slate-600 dark:text-zinc-400">
              {t.defaultReciter}
            </span>
            <ScrollFadeSelect
              value={currentReciterId}
              options={reciterOptions}
              onChange={onUpdateReciter}
              ariaLabel={t.defaultReciter}
              searchPlaceholder={t.chooseReciter}
              align="end"
            />
          </div>
        </div>

        {/* Curated Instant Passages */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
            {t.instantPassages}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BUILTIN_COLLECTION.map((col, idx) => (
              <div
                key={col.id}
                style={{ '--stagger-delay': `${Math.min(idx, 5) * 35}ms` } as React.CSSProperties}
                className="bayan-stagger-item p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {col.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400">
                    {col.surahLabel} · {col.verses.length} slides
                  </div>
                  <p
                    dir="rtl"
                    className="text-base font-arabic-uthmanic text-slate-800 dark:text-zinc-200 leading-[2] py-1 line-clamp-1 pt-1"
                  >
                    {col.verses[0]?.arabicText}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleLoadBuiltin(col.id, 'replace')}
                    className="bayan-cta-anticipation flex-1 py-2 px-3 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] disabled:opacity-60 text-xs font-semibold"
                  >
                    {t.loadInStudio}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleLoadBuiltin(col.id, 'append')}
                    className="bayan-squash-press py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/5 disabled:opacity-60 text-xs font-medium"
                  >
                    {t.appendBtn}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* All 114 Surahs Browser + Range Loader */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Surah Directory */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchSurahPlaceholder}
                  className="w-full ps-9 pe-12 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/15 focus:border-[#C9963B] dark:focus:border-[#D4A853] outline-none text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150"
                />
                <span className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono-tabular text-slate-400 dark:text-zinc-500 pointer-events-none">
                  {filteredSurahs.length}
                </span>
              </div>

              <SlidingSegmentedControl
                value={revelationFilter}
                onChange={setRevelationFilter}
                ariaLabel={t.allFilter}
                className="inline-grid p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10 shrink-0"
                buttonClassName="px-2.5 py-1 text-xs font-medium rounded-md"
                indicatorClassName="bg-white dark:bg-[#1B202C] shadow-sm rounded-md"
                options={[
                  { id: 'All', label: t.allFilter },
                  { id: 'Meccan', label: t.meccanFilter },
                  { id: 'Medinan', label: t.medinanFilter },
                ]}
              />
            </div>

            <ScrollFadeList
              items={filteredSurahs}
              getKey={(surah) => String(surah.number)}
              selectedKey={String(activeSurah.number)}
              onSelectItem={handleSurahPick}
              maxFadeHeight={72}
              className="relative overflow-hidden bg-white dark:bg-[#14171F] [--scroll-fade-list-bg:#ffffff] dark:[--scroll-fade-list-bg:#14171F] [--scrollbar-gutter-width:8px]"
              scrollClassName="max-h-[420px] overflow-y-auto overscroll-contain [scrollbar-gutter:stable]"
              listClassName="p-2 space-y-1"
              itemClassName={undefined}
              renderItem={(surah) => (
                <>
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-8 h-8 rounded-md bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10 flex items-center justify-center text-xs font-mono-tabular text-[#B8862D] dark:text-[#D4A853] shrink-0">
                      {surah.number}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {surah.englishName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                        {surah.englishNameTranslation} · {surah.numberOfAyahs} Ayahs ·{' '}
                        {surah.revelationType}
                      </div>
                    </div>
                  </div>
                  <span
                    dir="rtl"
                    className="text-lg font-arabic-uthmanic text-slate-800 dark:text-zinc-200 shrink-0"
                  >
                    {surah.name}
                  </span>
                </>
              )}
            />
          </div>

          {/* Right: Selected Surah Range Importer */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] p-5 space-y-5 shadow-sm">
            <div className="border-b border-slate-200 dark:border-white/10 pb-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono-tabular text-[#B8862D] dark:text-[#D4A853]">
                  Surah {activeSurah.number} / 114
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
                  {activeSurah.englishName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {activeSurah.englishNameTranslation} · {activeSurah.numberOfAyahs} Ayahs
                </p>
              </div>
              <div
                dir="rtl"
                className="text-2xl font-arabic-uthmanic text-slate-900 dark:text-zinc-100"
              >
                {activeSurah.name}
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <AyahStepper
                  label={t.startAyah}
                  value={fromAyah}
                  min={1}
                  max={activeSurah.numberOfAyahs}
                  onChange={(nextFrom) => {
                    setFromAyah(nextFrom);
                    if (toAyah < nextFrom) {
                      setToAyah(nextFrom);
                    }
                  }}
                  decreaseLabel={t.decreaseLabel}
                  increaseLabel={t.increaseLabel}
                />
                <AyahStepper
                  label={t.endAyah}
                  value={toAyah}
                  min={1}
                  max={activeSurah.numberOfAyahs}
                  onChange={(nextTo) => {
                    setToAyah(nextTo);
                    if (fromAyah > nextTo) {
                      setFromAyah(nextTo);
                    }
                  }}
                  decreaseLabel={t.decreaseLabel}
                  increaseLabel={t.increaseLabel}
                />
              </div>
              <div className="flex items-center justify-end px-0.5 text-xs font-mono-tabular text-[#8C6114] dark:text-[#D4A853] font-medium">
                {Math.max(1, toAyah - fromAyah + 1)}{' '}
                {Math.max(1, toAyah - fromAyah + 1) === 1
                  ? t.ayahSelectedLabel
                  : t.ayahsSelectedLabel}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-slate-600 dark:text-zinc-400">
                {t.translationLabel}
              </span>
              <ScrollFadeSelect
                value={translationId}
                options={translationOptions}
                onChange={(val) => {
                  manualTranslationRef.current = true;
                  setTranslationId(val);
                }}
                ariaLabel={t.translationLabel}
                searchPlaceholder={t.translationLabel}
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-200">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleLoadRange('replace')}
                className="bayan-cta-anticipation group flex-1 py-2.5 px-4 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] disabled:opacity-60 text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRtl ? (
                  <>
                    <span>{t.replaceTimelineBtn}</span>
                    <DirectionArrow className="w-4 h-4 bayan-cta-arrow" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <DirectionArrow className="w-4 h-4 bayan-cta-arrow" aria-hidden="true" />
                    <span>{t.replaceTimelineBtn}</span>
                  </>
                )}
                {loading && <span>{t.replaceTimelineBtn}</span>}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleLoadRange('append')}
                className="bayan-squash-press py-2.5 px-4 rounded-lg border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/5 disabled:opacity-60 text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>{t.appendBtn}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
