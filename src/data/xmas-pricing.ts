// XMAS entry fees in NOK, and the last day each tournament can be paid for.
// Shown on /xmas and the registration form, and used by the admin panel to
// work out what each player owes.
export const XMAS_FEES = {
  warmup: 250,
  main: 350,
  side: 250,
  leftovers: 250,
} as const;

// Warmup + Main + Side together.
export const XMAS_PACKAGE_PRICE = 750;

export const TOURNAMENT_KEYS = ["warmup", "main", "side"] as const;
export type TournamentKey = (typeof TOURNAMENT_KEYS)[number];
export type TournamentSelection = Record<TournamentKey, boolean>;

// Last day (Oslo time) a tournament can be paid for or added on the spot.
// Main runs over Saturday and Sunday.
export const XMAS_LAST_PAYMENT_DAY: Record<TournamentKey, string> = {
  warmup: "2026-12-04",
  side: "2026-12-05",
  main: "2026-12-06",
};

const osloDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Oslo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Whether an unpaid tournament is still owed. Once it's over, unpaid
// registrations aren't owed, but a late payment can still be registered.
export function isPayable(key: TournamentKey, now = new Date()) {
  return osloDay.format(now) <= XMAS_LAST_PAYMENT_DAY[key];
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

// What to charge now for `payNow`, given what was paid for earlier. The
// package deal counts across payments: paying for Warmup on Friday and Main +
// Side on Saturday still adds up to the package price.
export function amountDue(
  alreadyPaid: TournamentSelection,
  payNow: TournamentSelection,
) {
  const after = {
    warmup: alreadyPaid.warmup || payNow.warmup,
    main: alreadyPaid.main || payNow.main,
    side: alreadyPaid.side || payNow.side,
  };
  return xmasPrice(after) - xmasPrice(alreadyPaid);
}

export function formatNok(amount: number) {
  return `${amount.toLocaleString("nb-NO")} NOK`;
}
