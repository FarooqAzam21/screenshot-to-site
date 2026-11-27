const COLOR_VALUES: Record<string, string> = {
  black: "#171716", white: "#f7f5ef", cream: "#e9e0d2", ivory: "#f5f2ec", beige: "#d9c8ac",
  sand: "#c8b79d", taupe: "#a39180", brown: "#6e5140", chocolate: "#493327", navy: "#202b3b",
  blue: "#4f6680", red: "#8b4a42", green: "#52614e", olive: "#77734d", grey: "#92918b",
  gray: "#92918b", charcoal: "#3e3e3a", stone: "#b6b0a6",
};

export function colorSwatch(color: string) {
  return COLOR_VALUES[color.trim().toLowerCase()];
}

export function formatMoney(cents: number) {
  return `PKR ${new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(cents / 100)}`;
}
