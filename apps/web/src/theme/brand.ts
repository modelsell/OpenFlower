// The application shares the homepage's champagne gold and warm charcoal palette.
export const BRAND_THEME = {
  primary: '#edcf83',
  hover: '#f6dda0',
  pressed: '#d7b667',
  soft: 'rgba(237,207,131, 0.12)',
  onPrimary: '#171610',
  background: '#10100f',
  surface: '#181816',
  control: '#121211',
  text: '#f4f2eb',
} as const

export const BRAND_THEME_DEFAULTS = {
  primaryColor: BRAND_THEME.primary,
  primaryDarkColor: BRAND_THEME.primary,
  primarySecondColor: BRAND_THEME.soft,
  primaryHoverColor: BRAND_THEME.hover,
  primaryPressedColor: BRAND_THEME.pressed,
  primarySupplColor: BRAND_THEME.primary,
}
