// ─── Design tokens ────────────────────────────────────────────────────────────
//
// BorderRadius scale: 8 · 12 · 16 · 20 · 24
// Spacing scale:      4 · 8 · 12 · 16 · 20 · 24 · 32 · 48
//
// Primary button: bg #C7A86C / text #0D3A35 / always gold in both themes

export const R = {
  xs:   8,
  sm:   12,
  md:   16,
  lg:   20,
  xl:   24,
  pill: 999,
} as const;

export const S_SPACING = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  20,
  xxl: 24,
  "3xl": 32,
  "4xl": 48,
} as const;

// Primary CTA — gold, always, both themes
export const BTN_PRIMARY = {
  backgroundColor: "#C7A86C",
  borderRadius:    R.md,
  paddingVertical: 16,
  alignItems:      "center" as const,
};

export const BTN_PRIMARY_TEXT = {
  color:      "#0D3A35",
  fontWeight: "800" as const,
  fontSize:   17,
};

// Secondary — transparent border
export const BTN_SECONDARY = {
  borderRadius:    R.md,
  paddingVertical: 16,
  alignItems:      "center" as const,
  borderWidth:     1,
};
