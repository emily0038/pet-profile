// Visual styles a user can pick for a custom section (Pro template).
// The public look lives in components/templates/pro/styles.css
// (.custom-section--<id>); `swatch` is only the small preview in the editor.

export type CustomSectionStyle = 'default' | 'green' | 'holiday' | 'spotlight';

export interface CustomSectionStyleOption {
  id: CustomSectionStyle;
  label: string;
  description: string;
  swatch: {
    background: string;
    heading: string; // heading bar color in the swatch
    text: string; // body line color in the swatch
  };
}

export const DEFAULT_CUSTOM_SECTION_STYLE: CustomSectionStyle = 'default';

export const CUSTOM_SECTION_STYLES: CustomSectionStyleOption[] = [
  {
    id: 'default',
    label: 'Default',
    description: 'Warm cream background',
    swatch: { background: '#fffcf8', heading: '#2d5f4f', text: '#b9c3c0' },
  },
  {
    id: 'green',
    label: 'Green',
    description: 'Bold band, like Service Area',
    swatch: { background: '#2d5f4f', heading: '#ffffff', text: 'rgba(255,255,255,0.55)' },
  },
  {
    id: 'holiday',
    label: 'Holiday',
    description: 'Soft evergreen and red accents',
    swatch: {
      background:
        'radial-gradient(circle at 10% 15%, rgba(31,107,74,0.35) 0, rgba(31,107,74,0) 55%), radial-gradient(circle at 92% 90%, rgba(178,42,52,0.3) 0, rgba(178,42,52,0) 55%), #fffaf5',
      heading: '#1f5a3f',
      text: '#c9bfb8',
    },
  },
  {
    id: 'spotlight',
    label: 'Spotlight',
    description: 'Text on a raised white card',
    swatch: { background: '#faf7f4', heading: '#2d5f4f', text: '#b9c3c0' },
  },
];

export function normalizeCustomSectionStyle(value: string | null | undefined): CustomSectionStyle {
  return CUSTOM_SECTION_STYLES.some((option) => option.id === value)
    ? (value as CustomSectionStyle)
    : DEFAULT_CUSTOM_SECTION_STYLE;
}
