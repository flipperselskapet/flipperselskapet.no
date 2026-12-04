import {
  isPayable,
  TOURNAMENT_KEYS,
  type TournamentKey,
  type TournamentSelection,
} from "~/data/xmas-pricing";
import type { SelectRegistration } from "~/db/schema";

export const REGISTERED_COLUMN = {
  warmup: "warmupTournament",
  main: "mainTournament",
  side: "sideTournament",
} as const satisfies Record<TournamentKey, keyof SelectRegistration>;

export const PAID_COLUMN = {
  warmup: "warmupPaidAt",
  main: "mainPaidAt",
  side: "sidePaidAt",
} as const satisfies Record<TournamentKey, keyof SelectRegistration>;

export function registeredFor(r: SelectRegistration): TournamentSelection {
  return {
    warmup: r.warmupTournament,
    main: r.mainTournament,
    side: r.sideTournament,
  };
}

export function paidFor(r: SelectRegistration): TournamentSelection {
  return {
    warmup: !!r.warmupPaidAt,
    main: !!r.mainPaidAt,
    side: !!r.sidePaidAt,
  };
}

export type PaymentStatus = "paid" | "partial" | "unpaid";

// "paid" once nothing more is owed: every tournament the player is
// registered for is either paid or over (a tournament that's over and unpaid
// wasn't played, so there's nothing to collect). "unpaid" until something
// has been paid.
export function paymentStatus(
  r: SelectRegistration,
  now = new Date(),
): PaymentStatus {
  const registered = registeredFor(r);
  const paid = paidFor(r);
  if (!TOURNAMENT_KEYS.some((key) => paid[key])) return "unpaid";
  const owes = TOURNAMENT_KEYS.some(
    (key) => registered[key] && !paid[key] && isPayable(key, now),
  );
  return owes ? "partial" : "paid";
}
