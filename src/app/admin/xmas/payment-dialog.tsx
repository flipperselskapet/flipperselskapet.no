"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatNok,
  type TournamentSelection,
  XMAS_FEES,
  XMAS_PACKAGE_PRICE,
  xmasPrice,
} from "~/data/xmas-pricing";
import type { SelectRegistration } from "~/db/schema";
import { Button } from "../ui";
import { registerPayment } from "./actions";

interface Props {
  registration: SelectRegistration;
  onClose: () => void;
}

const TOURNAMENTS = [
  { key: "warmup", label: "Warmup", day: "Friday" },
  { key: "main", label: "Main", day: "Saturday–Sunday" },
  { key: "side", label: "Side", day: "Saturday" },
] as const;

type Tournament = (typeof TOURNAMENTS)[number];
type TournamentKey = Tournament["key"];

function TournamentList({
  title,
  tournaments,
  selected,
  onToggle,
  disabled,
  strikeUnselected = false,
}: {
  title: string;
  tournaments: Tournament[];
  selected: TournamentSelection;
  onToggle: (key: TournamentKey, checked: boolean) => void;
  disabled: boolean;
  // Registered tournaments that get unticked are crossed out (being dropped);
  // unregistered ones are just greyed out until ticked.
  strikeUnselected?: boolean;
}) {
  if (tournaments.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      <h3 className="text-xs font-medium text-(color:--muted-foreground)">
        {title}
      </h3>
      <ul className="divide-y divide-(color:--border) rounded-md border border-(color:--border)">
        {tournaments.map((t) => (
          <li key={t.key}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-(color:--muted)">
              <input
                type="checkbox"
                checked={selected[t.key]}
                onChange={(e) => onToggle(t.key, e.target.checked)}
                disabled={disabled}
                className="size-4 accent-(color:--primary)"
              />
              <span className="flex-1">
                <span className="font-medium">{t.label}</span>{" "}
                <span className="text-xs text-(color:--muted-foreground)">
                  {t.day}
                </span>
              </span>
              <span
                className={`text-sm tabular-nums ${
                  selected[t.key]
                    ? ""
                    : `text-(color:--muted-foreground) ${strikeUnselected ? "line-through" : ""}`
                }`}
              >
                {formatNok(XMAS_FEES[t.key])}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Popup for registering a payment: the tournaments the player signed up for
// are pre-ticked and can be unticked if they didn't pay for them; the others
// can be ticked to sign the player up on the spot. Confirming saves the
// selection as the player's registration and shows the total (with the
// package deal applied) first.
export function PaymentDialog({ registration, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const registered: TournamentSelection = {
    warmup: registration.warmupTournament,
    main: registration.mainTournament,
    side: registration.sideTournament,
  };
  const [selected, setSelected] = useState(registered);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const total = xmasPrice(selected);
  const isPackage = selected.warmup && selected.main && selected.side;
  const packageDiscount =
    XMAS_FEES.warmup + XMAS_FEES.main + XMAS_FEES.side - XMAS_PACKAGE_PRICE;
  const nothingSelected = !selected.warmup && !selected.main && !selected.side;

  function toggle(key: TournamentKey, checked: boolean) {
    setSelected((s) => ({ ...s, [key]: checked }));
  }

  async function handleConfirm() {
    setIsSaving(true);
    setError(null);
    const result = await registerPayment(registration.id, selected);
    setIsSaving(false);
    if (result.success) {
      onClose();
    } else {
      setError(result.error ?? "Failed to register payment");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="m-auto w-full max-w-sm rounded-xl border border-(color:--border) bg-(color:--card) p-0 text-(color:--foreground) shadow-lg backdrop:bg-black/50"
    >
      <div className="space-y-4 p-6">
        <div className="space-y-1">
          <h2 className="font-semibold leading-none tracking-tight">
            Register payment
          </h2>
          <p className="text-sm text-(color:--muted-foreground)">
            {registration.firstName} {registration.lastName}
          </p>
        </div>

        <TournamentList
          title="Registered"
          tournaments={TOURNAMENTS.filter((t) => registered[t.key])}
          selected={selected}
          onToggle={toggle}
          disabled={isSaving}
          strikeUnselected
        />

        <TournamentList
          title="Not registered – add on the spot"
          tournaments={TOURNAMENTS.filter((t) => !registered[t.key])}
          selected={selected}
          onToggle={toggle}
          disabled={isSaving}
        />

        {isPackage && (
          <div className="flex justify-between px-3 text-sm text-(color:--success)">
            <span>Package discount (all three)</span>
            <span className="tabular-nums">−{formatNok(packageDiscount)}</span>
          </div>
        )}

        <div className="flex items-baseline justify-between">
          <span className="text-sm text-(color:--muted-foreground)">Total</span>
          <span className="text-2xl font-semibold tabular-nums">
            {formatNok(total)}
          </span>
        </div>

        {error && <p className="text-sm text-(color:--destructive)">{error}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isSaving || nothingSelected}
          >
            {isSaving ? "Saving…" : "✓ Payment received"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
