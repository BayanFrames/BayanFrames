import { ReciterOption } from '../../types';

/**
 * Canonical Hafs/Kufi -> Madani-Last (6,214 ayahs) boundary differences across the 59 differing Surahs.
 * Verified verbatim against quran-ws/qiraat-ayah-map/data/book-boundary-primitives.json and live
 * MP3Quran timing API checks across all Warsh & Qaloon reciters (0/59 mismatches).
 *
 * - `splits`: Hafs ayah numbers that contain an internal ayah ending in Madani-Last (1 Hafs -> 2 Madani).
 * - `merges`: Hafs ayah numbers whose ending is NOT counted in Madani-Last (merged with the next Hafs ayah).
 */
export interface SurahBoundaryDiff {
  splits: readonly number[];
  merges: readonly number[];
}

export const HAFS_TO_MADANI_LAST_DIFFS: Readonly<Record<number, SurahBoundaryDiff>> = {
  1: { splits: [7], merges: [1] },
  2: { splits: [255], merges: [1, 200] },
  3: { splits: [4, 92], merges: [1, 48] },
  4: { splits: [], merges: [44] },
  5: { splits: [1, 15], merges: [] },
  6: { splits: [1, 73, 161], merges: [66] },
  7: { splits: [38, 137], merges: [1, 29] },
  8: { splits: [42], merges: [] },
  9: { splits: [70], merges: [] },
  11: { splits: [82, 86], merges: [54, 82, 118, 121] },
  13: { splits: [5, 16], merges: [23] },
  14: { splits: [1, 5, 9], merges: [19] },
  17: { splits: [], merges: [107] },
  18: { splits: [22], merges: [23, 35, 85, 89, 92, 103] },
  19: { splits: [41, 75], merges: [1] },
  20: { splits: [39, 86, 89, 123, 131], merges: [1, 41, 78, 87, 92, 106] },
  21: { splits: [], merges: [66] },
  22: { splits: [], merges: [19, 20] },
  23: { splits: [45], merges: [] },
  24: { splits: [], merges: [36, 43] },
  26: { splits: [49], merges: [1, 210] },
  27: { splits: [33, 44], merges: [] },
  28: { splits: [23], merges: [1] },
  29: { splits: [29], merges: [1] },
  30: { splits: [4], merges: [1, 2] },
  31: { splits: [], merges: [1] },
  32: { splits: [10], merges: [1] },
  35: { splits: [43], merges: [] },
  36: { splits: [], merges: [1] },
  38: { splits: [], merges: [1, 84] },
  39: { splits: [3], merges: [11, 14, 36, 39] },
  40: { splits: [18, 58], merges: [1, 53, 73] },
  41: { splits: [], merges: [1] },
  42: { splits: [], merges: [1, 2, 32] },
  43: { splits: [52], merges: [1] },
  44: { splits: [], merges: [1, 34, 43] },
  45: { splits: [], merges: [1] },
  46: { splits: [], merges: [1] },
  47: { splits: [4], merges: [] },
  52: { splits: [], merges: [1, 13] },
  53: { splits: [], merges: [28] },
  55: { splits: [35], merges: [1, 3] },
  56: { splits: [8, 9, 18, 41, 50], merges: [22, 49] },
  57: { splits: [], merges: [13] },
  58: { splits: [], merges: [20] },
  67: { splits: [9], merges: [] },
  69: { splits: [25], merges: [1] },
  71: { splits: [23, 25], merges: [] },
  73: { splits: [], merges: [1, 17] },
  74: { splits: [], merges: [40] },
  75: { splits: [], merges: [16] },
  79: { splits: [], merges: [37] },
  89: { splits: [15, 16, 23], merges: [29] },
  96: { splits: [15], merges: [] },
  99: { splits: [6], merges: [] },
  101: { splits: [], merges: [1] },
  103: { splits: [3], merges: [1] },
  106: { splits: [4], merges: [] },
  107: { splits: [], merges: [6] },
};

/**
 * Canonical relative split fractions (first part / total) for Hafs verses that share a single
 * Madani-Last ayah audio entry (e.g. `2:1` Alif-Lam-Meem + `2:2` Dhalikal-kitab).
 * Used as the initial guide before breath-valley refinement on the decoded waveform.
 */
const MERGE_FIRST_PART_WEIGHTS: Readonly<Record<string, number>> = {
  // Surahs where ayah 1 is Muqatta'at (~3–5s) merged with ayah 2 (~10–18s)
  '2:1': 0.24,
  '3:1': 0.28,
  '7:1': 0.22,
  '19:1': 0.38,
  '20:1': 0.22,
  '26:1': 0.26,
  '28:1': 0.28,
  '29:1': 0.22,
  '30:1': 0.32,
  '30:2': 0.48,
  '31:1': 0.28,
  '32:1': 0.32,
  '36:1': 0.24,
  '38:1': 0.32,
  '40:1': 0.32,
  '41:1': 0.28,
  '42:1': 0.26,
  '42:2': 0.34,
  '43:1': 0.28,
  '44:1': 0.24,
  '45:1': 0.28,
  '46:1': 0.28,
  '55:1': 0.42,
  '107:6': 0.56,
};

export interface MadaniAyahMapping {
  /** First Madani-Last ayah index (1-based) containing this Hafs ayah */
  madaniStart: number;
  /** Last Madani-Last ayah index (1-based) containing this Hafs ayah */
  madaniEnd: number;
  /**
   * Present when this Hafs ayah shares a Madani-Last ayah with neighbor(s) (merge).
   * `hafsGroup` lists the consecutive Hafs ayah numbers sharing that single Madani-Last ayah.
   */
  mergeGroup?: {
    hafsAyahs: number[];
    indexInGroup: number;
    defaultRange: [number, number];
  };
  /** True for Al-Fatihah 1:1 (Bismillah), which sits in the pre-roll before Madani ayah 1 */
  isFatihahBismillahPreroll?: boolean;
}

/**
 * Returns the canonical Madani-Last total ayah count for a Surah.
 */
export function getMadaniLastSurahCount(surahNumber: number, hafsTotalAyahs: number): number {
  const diff = HAFS_TO_MADANI_LAST_DIFFS[surahNumber];
  if (!diff) return hafsTotalAyahs;
  return hafsTotalAyahs + diff.splits.length - diff.merges.length;
}

/**
 * Returns whether a reciter's underlying audio source uses Madani-Last (6,214 ayahs)
 * verse numbering instead of Hafs/Kufi (6,236 ayahs).
 *
 * Verified empirically across all 124 reciters in RECITERS:
 * - EveryAyah `ea_warsh_abdulbasit`: Madani-Last (`001001` = Al-Hamdu lillah, no `2:286`, no `107:7`).
 * - EveryAyah `ea_warsh_dosary` & `ea_warsh_jazaery`: Hafs-indexed.
 * - MP3Quran Warsh & Qaloon (all 9 reciters): 100% Madani-Last (0/59 mismatches).
 * - MP3Quran Al-Douri (269) & Al-Soosi (65): hybrid per Surah — Madani-Last when API count matches
 *   Madani-Last, Hafs when API count matches Hafs (e.g. S19, S26, S30, S35, S58, S67, S73, S74, S99).
 */
export function isMadaniNumberedReciter(
  reciter: ReciterOption | undefined,
  surahNumber?: number,
  hafsTotalAyahs?: number,
  mp3QuranMaxAyah?: number
): boolean {
  if (!reciter) return false;
  if (reciter.id === 'ea_warsh_abdulbasit') return true;
  if (reciter.source !== 'mp3quran-timed') return false;

  const isWarshOrQaloon =
    reciter.riwayah === "Warsh 'an Nafi'" || reciter.riwayah === "Qaloon 'an Nafi'";
  if (isWarshOrQaloon) return true;

  const isAbuAmr =
    reciter.riwayah === "Al-Douri 'an Abi Amr" || reciter.riwayah === "Al-Soosi 'an Abi Amr";
  if (isAbuAmr) {
    if (
      typeof surahNumber === 'number' &&
      typeof hafsTotalAyahs === 'number' &&
      typeof mp3QuranMaxAyah === 'number' &&
      mp3QuranMaxAyah > 0
    ) {
      const madaniTotal = getMadaniLastSurahCount(surahNumber, hafsTotalAyahs);
      return mp3QuranMaxAyah === madaniTotal && mp3QuranMaxAyah !== hafsTotalAyahs;
    }
    return false;
  }

  return false;
}

/**
 * Computes the exact Hafs -> Madani-Last ayah mapping table for an entire Surah.
 */
function buildSurahHafsToMadaniMap(
  surahNumber: number,
  hafsTotalAyahs: number
): Map<number, MadaniAyahMapping> {
  const diff = HAFS_TO_MADANI_LAST_DIFFS[surahNumber];
  const splitSet = new Set(diff?.splits ?? []);
  const mergeSet = new Set(diff?.merges ?? []);

  const result = new Map<number, MadaniAyahMapping>();
  const madaniToHafsGroup = new Map<number, number[]>();

  let currentMadani = 1;

  for (let a = 1; a <= hafsTotalAyahs; a++) {
    // Special case: Al-Fatihah 1:1 (Bismillah) is NOT counted as a separate verse in Madani-Last;
    // it precedes Madani ayah 1 (`Al-Hamdu lillah`).
    if (surahNumber === 1 && a === 1) {
      result.set(1, {
        madaniStart: 1,
        madaniEnd: 1,
        isFatihahBismillahPreroll: true,
      });
      continue;
    }

    const startM = currentMadani;
    const hasSplit = splitSet.has(a);
    const hasMerge = mergeSet.has(a);

    let endM = startM;
    if (hasSplit) {
      endM = startM + 1;
      currentMadani = endM;
    }

    // Track which Hafs ayah(s) share the endM Madani ayah slot
    const existingGroup = madaniToHafsGroup.get(endM);
    if (existingGroup) {
      existingGroup.push(a);
    } else {
      madaniToHafsGroup.set(endM, [a]);
    }

    result.set(a, {
      madaniStart: startM,
      madaniEnd: endM,
    });

    if (!hasMerge) {
      currentMadani += 1;
    }
  }

  // Attach proportional default merge fractions for any Madani ayah shared by 2+ Hafs ayahs
  for (const [hafsAyah, mapping] of result.entries()) {
    if (mapping.isFatihahBismillahPreroll) continue;
    const group = madaniToHafsGroup.get(mapping.madaniEnd);
    if (group && group.length > 1) {
      const idx = group.indexOf(hafsAyah);
      const count = group.length;
      let startFrac = idx / count;
      let endFrac = (idx + 1) / count;

      if (count === 2) {
        const wKey = `${surahNumber}:${group[0]}`;
        const customFirst = MERGE_FIRST_PART_WEIGHTS[wKey];
        if (typeof customFirst === 'number' && customFirst > 0.08 && customFirst < 0.92) {
          startFrac = idx === 0 ? 0 : customFirst;
          endFrac = idx === 0 ? customFirst : 1;
        }
      } else if (count === 3 && surahNumber === 30 && group[0] === 1) {
        // Surah Ar-Rum 30:1 (الم), 30:2 (غلبت الروم), 30:3 (في أدنى الأرض...)
        const cuts = [0, 0.24, 0.56, 1];
        startFrac = cuts[idx];
        endFrac = cuts[idx + 1];
      } else if (count === 3 && surahNumber === 42 && group[0] === 1) {
        // Surah Ash-Shura 42:1 (حم), 42:2 (عسق), 42:3 (كذلك يوحي...)
        const cuts = [0, 0.16, 0.38, 1];
        startFrac = cuts[idx];
        endFrac = cuts[idx + 1];
      }

      mapping.mergeGroup = {
        hafsAyahs: [...group],
        indexInGroup: idx,
        defaultRange: [startFrac, endFrac],
      };
    }
  }

  return result;
}

const surahMapCache = new Map<string, Map<number, MadaniAyahMapping>>();

export function mapHafsAyahToMadani(
  surahNumber: number,
  hafsAyah: number,
  hafsTotalAyahs: number
): MadaniAyahMapping | null {
  if (surahNumber < 1 || surahNumber > 114 || hafsAyah < 1 || hafsAyah > hafsTotalAyahs) {
    return null;
  }
  const cacheKey = `${surahNumber}:${hafsTotalAyahs}`;
  let table = surahMapCache.get(cacheKey);
  if (!table) {
    table = buildSurahHafsToMadaniMap(surahNumber, hafsTotalAyahs);
    surahMapCache.set(cacheKey, table);
  }
  return table.get(hafsAyah) ?? null;
}

/**
 * Counts spoken Arabic characters (stripping tashkeel/diacritics & stop signs) to compute
 * realistic proportional weights when splitting a merged Madani ayah across consecutive slides.
 */
export function estimateArabicSpokenWeight(arabicText: string): number {
  if (!arabicText) return 1;
  // Strip diacritics, Quranic annotation marks, ayah ornaments, and whitespace
  const baseLetters = arabicText
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED﴿﴾\u06DD\s]/g, '')
    .trim();
  return Math.max(1, baseLetters.length);
}
