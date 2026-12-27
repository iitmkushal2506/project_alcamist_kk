export interface VividTheme {
  id: string;
  label: string;
  bg: string;
  gradient: string;
  text: '#FFFFFF' | '#0B0B0F';
  mutedText: string;
  chipBg: string;
  chipBorder: string;
  buttonBg: string;
  buttonText: string;
  glow: string;
}

const CRYSTAL_THEME: VividTheme = {
  id: 'crystal',
  label: 'Crystal',
  bg: '#1F5BFF',
  gradient: 'radial-gradient(circle at 50% 42%, #4A7DFF 0%, #1F5BFF 58%, #0E3DCC 100%)',
  text: '#FFFFFF',
  mutedText: 'rgba(255,255,255,0.86)',
  chipBg: 'rgba(255,255,255,0.16)',
  chipBorder: 'rgba(255,255,255,0.34)',
  buttonBg: '#FFFFFF',
  buttonText: '#0B0B0F',
  glow: 'rgba(182, 240, 0, 0.28)',
};

export const VIVID_THEMES: Record<string, VividTheme> = {
  crystal: CRYSTAL_THEME,
  // Kept as alias for any historic cart items or order snapshots labelled "Natural"
  natural: CRYSTAL_THEME,
  aloe: {
    id: 'aloe',
    label: 'Aloe Vera',
    bg: '#00875A',
    gradient: 'radial-gradient(circle at 50% 42%, #19A978 0%, #00875A 58%, #006644 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.88)',
    chipBg: 'rgba(255,255,255,0.16)',
    chipBorder: 'rgba(255,255,255,0.36)',
    buttonBg: '#FFFFFF',
    buttonText: '#0B0B0F',
    glow: 'rgba(182, 240, 0, 0.34)',
  },
  turmeric: {
    id: 'turmeric',
    label: 'Turmeric',
    bg: '#FF8A00',
    gradient: 'radial-gradient(circle at 50% 42%, #FFAD33 0%, #FF8A00 58%, #E07000 100%)',
    text: '#0B0B0F',
    mutedText: 'rgba(11,11,15,0.8)',
    chipBg: 'rgba(11,11,15,0.1)',
    chipBorder: 'rgba(11,11,15,0.28)',
    buttonBg: '#0B0B0F',
    buttonText: '#FFFFFF',
    glow: 'rgba(255, 255, 255, 0.52)',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    bg: '#D61F69',
    gradient: 'radial-gradient(circle at 50% 42%, #F04D8E 0%, #D61F69 58%, #A3134E 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.88)',
    chipBg: 'rgba(255,255,255,0.16)',
    chipBorder: 'rgba(255,255,255,0.36)',
    buttonBg: '#FFFFFF',
    buttonText: '#0B0B0F',
    glow: 'rgba(255, 255, 255, 0.36)',
  },
  charcoal: {
    id: 'charcoal',
    label: 'Charcoal',
    bg: '#6B2BD9',
    gradient: 'radial-gradient(circle at 50% 42%, #8A4EF0 0%, #6B2BD9 58%, #4F1AAA 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.88)',
    chipBg: 'rgba(255,255,255,0.16)',
    chipBorder: 'rgba(255,255,255,0.34)',
    buttonBg: '#FFFFFF',
    buttonText: '#0B0B0F',
    glow: 'rgba(255, 255, 255, 0.32)',
  },
  'body-bar': {
    id: 'body-bar',
    label: 'Body Deo Bar',
    bg: '#FF4D5A',
    gradient: 'radial-gradient(circle at 50% 42%, #FF727D 0%, #FF4D5A 58%, #E32F3D 100%)',
    text: '#0B0B0F',
    mutedText: 'rgba(11,11,15,0.82)',
    chipBg: 'rgba(11,11,15,0.1)',
    chipBorder: 'rgba(11,11,15,0.28)',
    buttonBg: '#0B0B0F',
    buttonText: '#FFFFFF',
    glow: 'rgba(255, 255, 255, 0.5)',
  },
  'spray-deo': {
    id: 'spray-deo',
    label: 'Alum Spray Deo',
    bg: '#00C2B8',
    gradient: 'radial-gradient(circle at 50% 42%, #2AE0D6 0%, #00C2B8 58%, #009B93 100%)',
    text: '#0B0B0F',
    mutedText: 'rgba(11,11,15,0.82)',
    chipBg: 'rgba(11,11,15,0.1)',
    chipBorder: 'rgba(11,11,15,0.28)',
    buttonBg: '#0B0B0F',
    buttonText: '#FFFFFF',
    glow: 'rgba(255, 255, 255, 0.54)',
  },
  'mouth-paste': {
    id: 'mouth-paste',
    label: 'Mouth Paste',
    bg: '#00C2B8',
    gradient: 'radial-gradient(circle at 50% 42%, #2AE0D6 0%, #00C2B8 58%, #009B93 100%)',
    text: '#0B0B0F',
    mutedText: 'rgba(11,11,15,0.82)',
    chipBg: 'rgba(11,11,15,0.1)',
    chipBorder: 'rgba(11,11,15,0.28)',
    buttonBg: '#0B0B0F',
    buttonText: '#FFFFFF',
    glow: 'rgba(255, 255, 255, 0.54)',
  },
};

export function getVividTheme(category: string, variantTitle = ''): VividTheme {
  const key = variantTitle.trim().toLowerCase();
  if (key.includes('aloe')) return VIVID_THEMES.aloe!;
  if (key.includes('turmeric')) return VIVID_THEMES.turmeric!;
  if (key.includes('rose')) return VIVID_THEMES.rose!;
  if (key.includes('charcoal')) return VIVID_THEMES.charcoal!;
  if (key.includes('crystal') || key.includes('natural')) return VIVID_THEMES.crystal!;
  if (category === 'body-bar') return VIVID_THEMES['body-bar']!;
  if (category === 'spray-deo') return VIVID_THEMES['spray-deo']!;
  if (category === 'mouth-paste') return VIVID_THEMES['mouth-paste']!;
  return VIVID_THEMES.crystal!;
}

export const HERO_ROLL_ON_SWATCHES = [
  { key: 'aloe', sku: 'ALC-RO-ALOE-60', shortLabel: 'Aloe Vera', theme: VIVID_THEMES.aloe! },
  { key: 'turmeric', sku: 'ALC-RO-TUR-60', shortLabel: 'Turmeric', theme: VIVID_THEMES.turmeric! },
  { key: 'crystal', sku: 'ALC-RO-NAT-60', shortLabel: 'Crystal', theme: VIVID_THEMES.crystal! },
  { key: 'rose', sku: 'ALC-RO-ROS-60', shortLabel: 'Rose', theme: VIVID_THEMES.rose! },
  { key: 'charcoal', sku: 'ALC-RO-CHA-60', shortLabel: 'Charcoal', theme: VIVID_THEMES.charcoal! },
] as const;
