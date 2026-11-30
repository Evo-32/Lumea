/** Options for the Build Your Custom Beauty Box flow (labels live in i18n under box.*) */
export const SKIN_TONES = [
  { key: 'melaninRich', color: '#3b2219' },
  { key: 'deepBronze', color: '#5c3524' },
  { key: 'caramelWarm', color: '#9b6436' },
  { key: 'oliveHoney', color: '#b98b5f' },
  { key: 'fairGolden', color: '#dcaa82' },
  { key: 'porcelainCool', color: '#f1d4bd' },
] as const;

export const BOX_STYLES = [
  { key: 'imperialViolet', tag: 'signature', color: '#5b3478', ink: '#f4d9ff' },
  { key: 'botanicalCream', tag: 'ecoLuxe', color: '#efe6d6', ink: '#6d4d7f' },
  { key: 'deepTerracotta', tag: 'ecoLuxe', color: '#7a3f2c', ink: '#f6e3d6' },
  { key: 'agaseke', tag: 'artisan', color: '#3b2348', ink: '#e9c77a' },
] as const;

export const BOX_EXTRAS = ['sprig', 'ribbon', 'seal'] as const;
