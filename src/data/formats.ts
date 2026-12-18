import { VideoFormat, VideoFormatId } from '../../types';

export const VIDEO_FORMATS: VideoFormat[] = [
  {
    id: 'reels-tiktok-shorts',
    name: 'Vertical Reel / Short',
    platforms: 'TikTok · IG Reels · YT Shorts',
    aspectRatioLabel: '9:16',
    width: 1080,
    height: 1920,
    safeZone: 'vertical-social',
  },
  {
    id: 'ig-portrait',
    name: 'Instagram Feed Portrait',
    platforms: 'Instagram · Facebook Feed',
    aspectRatioLabel: '4:5',
    width: 1080,
    height: 1350,
    safeZone: 'square',
  },
  {
    id: 'square-social',
    name: 'Square Post',
    platforms: 'Instagram · Facebook · X',
    aspectRatioLabel: '1:1',
    width: 1080,
    height: 1080,
    safeZone: 'square',
  },
  {
    id: 'youtube-landscape',
    name: 'Widescreen HD',
    platforms: 'YouTube · Facebook Video',
    aspectRatioLabel: '16:9',
    width: 1920,
    height: 1080,
    safeZone: 'landscape',
  },
  {
    id: 'facebook-wide',
    name: 'Cinema / Cover Banner',
    platforms: 'Facebook Cover · Cinema',
    aspectRatioLabel: '21:9',
    width: 1920,
    height: 820,
    safeZone: 'landscape',
  },
  {
    id: 'pinterest-pin',
    name: 'Editorial Pin',
    platforms: 'Pinterest · Vertical Storyboard',
    aspectRatioLabel: '2:3',
    width: 1000,
    height: 1500,
    safeZone: 'vertical-social',
  },
  {
    id: 'custom',
    name: 'Custom Dimensions',
    platforms: 'User-Defined Resolution',
    aspectRatioLabel: 'Custom',
    width: 1080,
    height: 1080,
    safeZone: 'none',
  },
];

export function resolveDimensions(
  formatId: VideoFormatId,
  customWidth: number,
  customHeight: number,
  qualityScale = 1
): { width: number; height: number; format: VideoFormat } {
  const found = VIDEO_FORMATS.find((f) => f.id === formatId) || VIDEO_FORMATS[0];
  const rawW = formatId === 'custom' ? Math.max(360, Math.min(3840, customWidth || 1080)) : found.width;
  const rawH = formatId === 'custom' ? Math.max(360, Math.min(3840, customHeight || 1080)) : found.height;
  // Ensure even dimensions for video codecs
  const width = Math.round((rawW * qualityScale) / 2) * 2;
  const height = Math.round((rawH * qualityScale) / 2) * 2;
  return {
    width,
    height,
    format: {
      ...found,
      width: rawW,
      height: rawH,
    },
  };
}
