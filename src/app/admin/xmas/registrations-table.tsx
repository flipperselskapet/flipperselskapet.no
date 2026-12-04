"use client";

import { useState } from "react";
import type { SelectRegistration } from "~/db/schema";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui";
import { type PaymentStatus, paymentStatus } from "./payment-state";
import { AdminRegistrationRow } from "./registration-row";

type TournamentFilter = "all" | "warmup" | "main" | "side";
type PaymentFilter = "all" | PaymentStatus;

const TOURNAMENT_OPTIONS: { value: TournamentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "warmup", label: "Warmup" },
  { value: "main", label: "Main" },
  { value: "side", label: "Side" },
];

const PAYMENT_OPTIONS: { value: PaymentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "partial", label: "Partly" },
  { value: "unpaid", label: "Not paid" },
];

function matchesTournament(r: SelectRegistration, filter: TournamentFilter) {
  switch (filter) {
    case "warmup":
      return r.warmupTournament;
    case "main":
      return r.mainTournament;
    case "side":
      return r.sideTournament;
    default:
      return true;
  }
}

function matchesPayment(r: SelectRegistration, filter: PaymentFilter) {
  return filter === "all" || paymentStatus(r) === filter;
}

function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-(color:--muted-foreground)">
        {label}
      </span>
      <div className="inline-flex rounded-md border border-(color:--border) p-0.5">
        {options.map((option) => (
          <Button
            key={option.value}
            size="sm"
            variant={value === option.value ? "secondary" : "ghost"}
            className="h-7"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function RegistrationsTable({
  registrations,
}: {
  registrations: SelectRegistration[];
}) {
  const [tournament, setTournament] = useState<TournamentFilter>("all");
  const [payment, setPayment] = useState<PaymentFilter>("all");

  // Unverified players are on the waiting list, numbered in sign-up order
  // (registrations arrive oldest first). Positions ignore the filters.
  const waitlistPositions = new Map(
    registrations
      .filter((r) => !r.verifiedAt)
      .map((r, index) => [r.id, index + 1]),
  );

  const visible = registrations.filter(
    (r) => matchesTournament(r, tournament) && matchesPayment(r, payment),
  );

  const accepted = visible.filter((r) => r.verifiedAt);
  const waiting = visible.filter((r) => !r.verifiedAt);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-6 pb-4">
        <FilterGroup
          label="Tournament"
          options={TOURNAMENT_OPTIONS}
          value={tournament}
          onChange={setTournament}
        />
        <FilterGroup
          label="Payment"
          options={PAYMENT_OPTIONS}
          value={payment}
          onChange={setPayment}
        />
        <span className="text-xs text-(color:--muted-foreground) sm:ml-auto">
          Showing {visible.length} of {registrations.length}
        </span>
      </div>

      {visible.length === 0 ? (
        <p className="px-6 py-12 text-center text-sm text-(color:--muted-foreground)">
          No registrations match these filters
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4 lg:pl-6">Name</TableHead>
              <TableHead className="hidden lg:table-cell">Contact</TableHead>
              <TableHead className="hidden lg:table-cell">IFPA</TableHead>
              <TableHead className="hidden lg:table-cell">
                Tournaments
              </TableHead>
              <TableHead className="hidden lg:table-cell">Status</TableHead>
              <TableHead className="pr-4 lg:pr-6">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accepted.map((registration) => (
              <AdminRegistrationRow
                key={registration.id}
                registration={registration}
              />
            ))}
            {waiting.length > 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="bg-(color:--muted) py-2 pl-4 text-xs font-medium text-(color:--muted-foreground) lg:pl-6"
                >
                  Waiting list · {waiting.length} not verified
                </TableCell>
              </TableRow>
            )}
            {waiting.map((registration) => (
              <AdminRegistrationRow
                key={registration.id}
                registration={registration}
                waitlistPosition={waitlistPositions.get(registration.id)}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
