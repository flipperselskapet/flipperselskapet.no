// XMAS entry fees in NOK. Shown on /xmas and used by the admin panel to
// work out what each player owes.
export const XMAS_FEES = {
  warmup: 250,
  main: 350,
  side: 250,
  leftovers: 250,
} as const;

// Warmup + Main + Side together.
export const XMAS_PACKAGE_PRICE = 750;

export interface TournamentSelection {
  warmup: boolean;
  main: boolean;
  side: boolean;
}

export function xmasPrice({ warmup, main, side }: TournamentSelection) {
  if (warmup && main && side) {
    return XMAS_PACKAGE_PRICE;
  }
  return (
    (warmup ? XMAS_FEES.warmup : 0) +
    (main ? XMAS_FEES.main : 0) +
    (side ? XMAS_FEES.side : 0)
  );
}

export function formatNok(amount: number) {
  return `${amount.toLocaleString("nb-NO")} NOK`;
}
