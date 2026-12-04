"use client";

import { useState } from "react";
import type { SelectRegistration } from "~/db/schema";
import {
  Button,
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui";
import { AdminRegistrationRow } from "./registration-row";

type TournamentFilter = "all" | "warmup" | "main" | "side";
type PaymentFilter = "all" | "paid" | "unpaid";

const TOURNAMENT_OPTIONS: { value: TournamentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "warmup", label: "Warmup" },
  { value: "main", label: "Main" },
  { value: "side", label: "Side" },
];

const PAYMENT_OPTIONS: { value: PaymentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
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
  if (filter === "paid") return !!r.paidAt;
  if (filter === "unpaid") return !r.paidAt;
  return true;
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

  const visible = registrations.filter(
    (r) => matchesTournament(r, tournament) && matchesPayment(r, payment),
  );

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
            {visible.map((registration) => (
              <AdminRegistrationRow
                key={registration.id}
                registration={registration}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
