"use client";

import { useState } from "react";
import type { SelectRegistration } from "~/db/schema";
import { Badge, Button, Input, TableCell, TableRow } from "../ui";
import {
  clearPayment,
  markDeleted,
  toggleVerified,
  updateIfpaNumber,
} from "./actions";
import { PaymentDialog } from "./payment-dialog";
import { paidFor, paymentStatus } from "./payment-state";

interface Props {
  registration: SelectRegistration;
  // Place on the waiting list, for players who aren't verified
  waitlistPosition?: number;
}

export function AdminRegistrationRow({
  registration,
  waitlistPosition,
}: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const [isEditingIfpa, setIsEditingIfpa] = useState(false);
  const [ifpaNumber, setIfpaNumber] = useState(registration.ifpaNumber || "");
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const name = `${registration.firstName} ${registration.lastName}`;

  async function handleToggleVerified() {
    if (
      registration.verifiedAt &&
      !confirm(
        `Unverify ${name}? They will be removed from the public player list.`,
      )
    ) {
      return;
    }
    setIsLoading(true);
    await toggleVerified(registration.id);
    setIsLoading(false);
  }

  const status = paymentStatus(registration);
  const paid = paidFor(registration);

  async function handlePaymentButton() {
    if (status !== "paid") {
      setIsPaymentOpen(true);
      return;
    }
    if (
      !confirm(
        `Mark ${name} as not paid? This clears the payment for every tournament. Tournaments marked as not played are not added back.`,
      )
    ) {
      return;
    }
    setIsLoading(true);
    await clearPayment(registration.id);
    setIsLoading(false);
  }

  async function handleDelete() {
    if (!confirm(`Are you sure you want to delete ${name}?`)) {
      return;
    }

    setIsLoading(true);
    await markDeleted(registration.id);
    setIsLoading(false);
  }

  async function handleSaveIfpa() {
    setIsLoading(true);
    const result = await updateIfpaNumber(registration.id, ifpaNumber.trim());
    setIsLoading(false);

    if (result.success) {
      setIsEditingIfpa(false);
    } else {
      alert(result.error || "Failed to update IFPA number");
    }
  }

  function handleCancelIfpa() {
    setIfpaNumber(registration.ifpaNumber || "");
    setIsEditingIfpa(false);
  }

  const tournaments: { label: string; paid: boolean }[] = [];
  if (registration.warmupTournament)
    tournaments.push({ label: "Warmup", paid: paid.warmup });
  if (registration.mainTournament)
    tournaments.push({ label: "Main", paid: paid.main });
  if (registration.sideTournament)
    tournaments.push({ label: "Side", paid: paid.side });

  // Paid tournaments are shown in green
  const paidBadge = "border-(color:--success) text-(color:--success)";

  const ifpaEditor = isEditingIfpa ? (
    <div className="flex gap-1">
      <Input
        type="text"
        value={ifpaNumber}
        onChange={(e) => setIfpaNumber(e.target.value)}
        className="h-8 w-24"
        placeholder="IFPA #"
        disabled={isLoading}
      />
      <Button
        size="icon"
        onClick={handleSaveIfpa}
        disabled={isLoading}
        title="Save"
      >
        ✓
      </Button>
      <Button
        size="icon"
        variant="outline"
        onClick={handleCancelIfpa}
        disabled={isLoading}
        title="Cancel"
      >
        ✕
      </Button>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      <span className="tabular-nums">
        {registration.ifpaNumber || (
          <span className="text-(color:--muted-foreground)">N/A</span>
        )}
      </span>
      <Button
        size="icon"
        variant="ghost"
        // Negative margin so the tap target doesn't make the line taller
        className="-my-2"
        onClick={() => setIsEditingIfpa(true)}
        title="Edit IFPA number"
      >
        ✎
      </Button>
    </div>
  );

  const tournamentBadges = (
    <div className="flex flex-wrap gap-1">
      {tournaments.map((t) => (
        <Badge
          key={t.label}
          variant="outline"
          className={t.paid ? paidBadge : undefined}
        >
          {t.paid && "✓ "}
          {t.label}
        </Badge>
      ))}
    </div>
  );

  // Tighter version for phones, kept on one line
  const compactTournamentBadges = (
    <div className="flex flex-nowrap gap-0.5">
      {tournaments.map((t) => (
        <Badge
          key={t.label}
          variant="outline"
          className={`px-1.5! ${t.paid ? paidBadge : ""}`}
          title={t.paid ? "Paid" : "Not paid"}
        >
          {t.label}
        </Badge>
      ))}
    </div>
  );

  const statusBadges = (
    <div className="flex flex-wrap gap-1">
      {registration.verifiedAt && <Badge>✓ Verified</Badge>}
      {status === "paid" && (
        <Badge variant="outline" className="text-(color:--success)">
          ✓ Paid
        </Badge>
      )}
      {status === "partial" && <Badge variant="outline">Partially paid</Badge>}
      {!registration.verifiedAt && status === "unpaid" && (
        <Badge variant="secondary">Pending</Badge>
      )}
    </div>
  );

  // Below lg the row collapses to two columns: name with IFPA and events
  // underneath, and the actions stacked on the right, so the table fits on a
  // phone without sideways scrolling. Status is left out there; the button
  // labels (Unverify / Unpaid) and green paid badges already show it.
  return (
    <TableRow>
      {/* Name (+ IFPA and events on narrow screens) */}
      <TableCell className="pr-2 pl-4 align-top lg:pr-4 lg:pl-6 lg:align-middle">
        {/* On phones the top line sits level with Register payment and the
            badges with the small buttons below it */}
        <div className="pt-1.5 leading-5 font-medium lg:pt-0">
          {waitlistPosition !== undefined && (
            <span className="mr-1.5 font-normal text-(color:--muted-foreground) tabular-nums">
              #{waitlistPosition}
            </span>
          )}
          {registration.firstName} {registration.lastName}
        </div>
        <div className="hidden text-xs text-(color:--muted-foreground) lg:block">
          ID: {registration.id} | Registered:{" "}
          {new Date(registration.createdAt).toLocaleDateString()}
        </div>
        <div className="mt-1.5 flex flex-col gap-1.5 lg:hidden">
          <div className="flex h-5 items-center gap-1 text-xs text-(color:--muted-foreground)">
            <span>IFPA</span>
            {ifpaEditor}
          </div>
          {compactTournamentBadges}
        </div>
      </TableCell>

      {/* Contact */}
      <TableCell className="hidden lg:table-cell">
        <div>{registration.email}</div>
        <div className="text-xs text-(color:--muted-foreground)">
          {registration.phone}
        </div>
      </TableCell>

      {/* IFPA */}
      <TableCell className="hidden lg:table-cell">{ifpaEditor}</TableCell>

      {/* Tournaments */}
      <TableCell className="hidden lg:table-cell">{tournamentBadges}</TableCell>

      {/* Status */}
      <TableCell className="hidden lg:table-cell">{statusBadges}</TableCell>

      {/* Actions */}
      <TableCell className="w-0 pr-4 pl-2 align-top lg:pr-6 lg:pl-4 lg:align-middle">
        <div className="flex flex-col items-stretch gap-2">
          {/* Registering payments is the main job here, so it comes first */}
          <Button
            size={status === "paid" ? "sm" : "lg"}
            variant={status === "paid" ? "outline" : "default"}
            onClick={handlePaymentButton}
            disabled={isLoading}
          >
            {status === "paid" ? "Unpaid" : "Register payment"}
          </Button>

          <div className="flex gap-1">
            <Button
              size="sm"
              variant={registration.verifiedAt ? "outline" : "secondary"}
              className="flex-1"
              onClick={handleToggleVerified}
              disabled={isLoading}
            >
              {registration.verifiedAt ? "Unverify" : "Verify"}
            </Button>

            <Button
              size="sm"
              variant="destructive"
              className="flex-1"
              onClick={handleDelete}
              disabled={isLoading}
            >
              Delete
            </Button>
          </div>
        </div>
        {isPaymentOpen && (
          <PaymentDialog
            registration={registration}
            onClose={() => setIsPaymentOpen(false)}
          />
        )}
      </TableCell>
    </TableRow>
  );
}
