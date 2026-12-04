"use client";

import { useEffect, useRef, useState } from "react";
import {
  amountDue,
  formatNok,
  isPayable,
  TOURNAMENT_KEYS,
  type TournamentKey,
  XMAS_FEES,
} from "~/data/xmas-pricing";
import type { SelectRegistration } from "~/db/schema";
import { Button } from "../ui";
import {
  clearPayment,
  type PaymentChoice,
  type PaymentPlan,
  registerPayment,
} from "./actions";
import { paidFor, registeredFor } from "./payment-state";

interface Props {
  registration: SelectRegistration;
  onClose: () => void;
}

const TOURNAMENTS: Record<TournamentKey, { label: string; day: string }> = {
  warmup: { label: "Warmup", day: "Friday" },
  main: { label: "Main", day: "Saturday–Sunday" },
  side: { label: "Side", day: "Saturday" },
};

// Popup for registering a payment. Each tournament the player is registered
// for can be paid now, left unpaid for later (they keep their spot), or
// marked as not played (they're taken off it and not charged). Tournaments
// they aren't registered for can be added and paid on the spot. Tournaments
// that are over can't be paid any more. The total applies the package deal
// across earlier payments.
export function PaymentDialog({ registration, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const registered = registeredFor(registration);
  const paid = paidFor(registration);

  const [plan, setPlan] = useState<PaymentPlan>(() => {
    const initial = {} as PaymentPlan;
    for (const key of TOURNAMENT_KEYS) {
      if (registered[key] && !paid[key]) {
        initial[key] = isPayable(key) ? "pay" : "skip";
      } else {
        initial[key] = "leave";
      }
    }
    return initial;
  });

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const payNow = {
    warmup: plan.warmup === "pay" && !paid.warmup,
    main: plan.main === "pay" && !paid.main,
    side: plan.side === "pay" && !paid.side,
  };
  const total = amountDue(paid, payNow);
  const feesNow = TOURNAMENT_KEYS.reduce(
    (sum, key) => sum + (payNow[key] ? XMAS_FEES[key] : 0),
    0,
  );
  const discount = feesNow - total;
  const nothingToPay = !payNow.warmup && !payNow.main && !payNow.side;

  function choose(key: TournamentKey, choice: PaymentChoice) {
    setPlan((p) => ({ ...p, [key]: choice }));
  }

  async function handleUndo(key: TournamentKey) {
    if (
      !confirm(
        `Undo the ${TOURNAMENTS[key].label} payment for ${registration.firstName}?`,
      )
    ) {
      return;
    }
    setIsSaving(true);
    setError(null);
    const result = await clearPayment(registration.id, key);
    setIsSaving(false);
    if (result.success) {
      // Registered and now unpaid, so default to paying it if still possible
      choose(key, isPayable(key) ? "pay" : "skip");
    } else {
      setError(result.error ?? "Failed to undo payment");
    }
  }

  async function handleConfirm() {
    setIsSaving(true);
    setError(null);
    const result = await registerPayment(registration.id, plan);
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

        <ul className="divide-y divide-(color:--border) rounded-md border border-(color:--border)">
          {TOURNAMENT_KEYS.map((key) => (
            <TournamentRow
              key={key}
              tournamentKey={key}
              registered={registered[key]}
              paid={paid[key]}
              payable={isPayable(key)}
              choice={plan[key]}
              onChoose={(choice) => choose(key, choice)}
              onUndo={() => handleUndo(key)}
              disabled={isSaving}
            />
          ))}
        </ul>

        {discount > 0 && (
          <div className="flex justify-between px-3 text-sm text-(color:--success)">
            <span>Package discount</span>
            <span className="tabular-nums">−{formatNok(discount)}</span>
          </div>
        )}

        <div className="flex items-baseline justify-between">
          <span className="text-sm text-(color:--muted-foreground)">
            To pay now
          </span>
          <span className="text-2xl font-semibold tabular-nums">
            {formatNok(total)}
          </span>
        </div>

        {error && <p className="text-sm text-(color:--destructive)">{error}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isSaving || nothingToPay}>
            {isSaving ? "Saving…" : "✓ Payment received"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

function TournamentRow({
  tournamentKey,
  registered,
  paid,
  payable,
  choice,
  onChoose,
  onUndo,
  disabled,
}: {
  tournamentKey: TournamentKey;
  registered: boolean;
  paid: boolean;
  payable: boolean;
  choice: PaymentChoice;
  onChoose: (choice: PaymentChoice) => void;
  onUndo: () => void;
  disabled: boolean;
}) {
  const { label, day } = TOURNAMENTS[tournamentKey];
  const fee = formatNok(XMAS_FEES[tournamentKey]);
  const charged = choice === "pay" && !paid;

  let note: string;
  let options: { value: PaymentChoice; label: string; disabled?: boolean }[] =
    [];
  if (paid) {
    note = "Paid";
  } else if (registered) {
    note = payable ? "Registered" : "Registered · over";
    options = [
      { value: "pay", label: "Pay now", disabled: !payable },
      { value: "leave", label: "Not now" },
      { value: "skip", label: "Didn't play" },
    ];
  } else if (payable) {
    note = "Not registered";
    options = [
      { value: "pay", label: "Add & pay" },
      { value: "leave", label: "No" },
    ];
  } else {
    note = "Not registered · over";
  }

  return (
    <li
      className={`space-y-2 px-3 py-2.5 ${!paid && !registered && !payable ? "opacity-50" : ""}`}
    >
      <div className="flex items-baseline gap-2">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-(color:--muted-foreground)">{day}</span>
        <span
          className={`ml-auto text-sm tabular-nums ${charged ? "" : "text-(color:--muted-foreground)"} ${choice === "skip" ? "line-through" : ""}`}
        >
          {fee}
        </span>
      </div>
      <div className="flex items-center gap-2 text-xs text-(color:--muted-foreground)">
        {paid ? (
          <>
            <span className="font-medium text-(color:--success)">✓ Paid</span>
            <button
              type="button"
              onClick={onUndo}
              disabled={disabled}
              className="underline hover:text-(color:--foreground)"
            >
              Undo
            </button>
          </>
        ) : (
          <span>{note}</span>
        )}
      </div>
      {options.length > 0 && (
        <div className="flex rounded-md border border-(color:--border) p-0.5">
          {options.map((option) => (
            <Button
              key={option.value}
              size="sm"
              variant={choice === option.value ? "default" : "ghost"}
              className="h-7 flex-1"
              aria-pressed={choice === option.value}
              disabled={disabled || option.disabled}
              onClick={() => onChoose(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      )}
    </li>
  );
}
