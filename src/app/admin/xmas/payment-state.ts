import type { TournamentKey, TournamentSelection } from "~/data/xmas-pricing";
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

// "paid" once every tournament the player is registered for is paid.
export function paymentStatus(r: SelectRegistration): PaymentStatus {
  if (r.paidAt) return "paid";
  const paid = paidFor(r);
  return paid.warmup || paid.main || paid.side ? "partial" : "unpaid";
}
