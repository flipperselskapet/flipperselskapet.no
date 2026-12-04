import { XMAS_FEES, XMAS_PACKAGE_PRICE, xmasPrice } from "~/data/xmas-pricing";

// Entry fees in NOK, keyed like the registration columns. The amounts live in
// src/data/xmas-pricing.ts.
export const TOURNAMENT_PRICES = {
  warmupTournament: XMAS_FEES.warmup,
  mainTournament: XMAS_FEES.main,
  sideTournament: XMAS_FEES.side,
} as const;

// Ticking every tournament gives the package deal price.
export const PACKAGE_PRICE = XMAS_PACKAGE_PRICE;

export function registrationPrice(
  selection: {
    [K in keyof typeof TOURNAMENT_PRICES]: boolean;
  },
) {
  return xmasPrice({
    warmup: selection.warmupTournament,
    main: selection.mainTournament,
    side: selection.sideTournament,
  });
}
