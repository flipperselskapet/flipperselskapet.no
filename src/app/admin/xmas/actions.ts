"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  isPayable,
  TOURNAMENT_KEYS,
  type TournamentKey,
} from "~/data/xmas-pricing";
import { db } from "~/db";
import { type InsertRegistration, registrations } from "~/db/schema";
import { checkAdminAuth } from "../login-actions";
import {
  PAID_COLUMN,
  paidFor,
  REGISTERED_COLUMN,
  registeredFor,
} from "./payment-state";

export async function toggleVerified(id: number) {
  if (!(await checkAdminAuth())) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    // Get current value
    const [current] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, id))
      .limit(1);

    if (!current) {
      return { success: false, error: "Registration not found" };
    }

    // Toggle the value - set to current time if null, or null if set
    await db
      .update(registrations)
      .set({ verifiedAt: current.verifiedAt ? null : new Date() })
      .where(eq(registrations.id, id));

    // Revalidate all affected pages
    revalidatePath("/admin/xmas");
    revalidatePath("/xmas/players");
    revalidatePath("/xmas");
    return { success: true };
  } catch (error) {
    console.error("Error toggling verified status:", error);
    return { success: false, error: "Failed to update verification status" };
  }
}

// Clears the payment for one tournament, or for all of them when no
// tournament is given.
export async function clearPayment(id: number, tournament?: TournamentKey) {
  if (!(await checkAdminAuth())) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const cleared = tournament ? [tournament] : TOURNAMENT_KEYS;
    const updated = await db
      .update(registrations)
      .set({
        paidAt: null,
        ...Object.fromEntries(cleared.map((key) => [PAID_COLUMN[key], null])),
      })
      .where(eq(registrations.id, id))
      .returning({ id: registrations.id });

    if (updated.length === 0) {
      return { success: false, error: "Registration not found" };
    }

    // Paid status doesn't affect public pages
    revalidatePath("/admin/xmas");
    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Error clearing payment:", error);
    return { success: false, error: "Failed to update payment status" };
  }
}

// What to do with each tournament when registering a payment:
// - pay: pay for it now (signs the player up first if they weren't)
// - skip: they didn't play, so take them off it without charging
// - leave: no change (not paying now, or not registered and not adding it)
export type PaymentChoice = "pay" | "skip" | "leave";
export type PaymentPlan = Record<TournamentKey, PaymentChoice>;

// Registers a payment for some of a player's tournaments. The rest keep
// their spot unpaid unless marked as skipped. `paidAt` is set once every
// tournament the player is still registered for is paid.
export async function registerPayment(id: number, plan: PaymentPlan) {
  if (!(await checkAdminAuth())) {
    return { success: false, error: "Unauthorized" };
  }

  if (!TOURNAMENT_KEYS.some((key) => plan[key] === "pay")) {
    return { success: false, error: "Select at least one tournament to pay" };
  }

  try {
    const [current] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, id))
      .limit(1);

    if (!current) {
      return { success: false, error: "Registration not found" };
    }

    const now = new Date();
    const changes: Partial<InsertRegistration> = {};
    const registered = registeredFor(current);
    const paid = paidFor(current);

    for (const key of TOURNAMENT_KEYS) {
      if (plan[key] === "pay" && !paid[key]) {
        if (!isPayable(key, now)) {
          return {
            success: false,
            error: `${key} is over and can't be paid for any more`,
          };
        }
        registered[key] = true;
        paid[key] = true;
        changes[REGISTERED_COLUMN[key]] = true;
        changes[PAID_COLUMN[key]] = now;
      } else if (plan[key] === "skip" && registered[key] && !paid[key]) {
        registered[key] = false;
        changes[REGISTERED_COLUMN[key]] = false;
      }
    }

    const fullyPaid = TOURNAMENT_KEYS.every(
      (key) => !registered[key] || paid[key],
    );
    changes.paidAt = fullyPaid ? (current.paidAt ?? now) : null;

    await db.update(registrations).set(changes).where(eq(registrations.id, id));

    // Tournament changes show up on the public pages
    revalidatePath("/admin/xmas");
    revalidatePath("/admin");
    revalidatePath("/xmas/players");
    revalidatePath("/xmas");
    return { success: true };
  } catch (error) {
    console.error("Error registering payment:", error);
    return { success: false, error: "Failed to register payment" };
  }
}

export async function markDeleted(id: number) {
  if (!(await checkAdminAuth())) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    // Soft delete by setting deletedAt timestamp
    await db
      .update(registrations)
      .set({ deletedAt: new Date() })
      .where(eq(registrations.id, id));

    // Revalidate all affected pages
    revalidatePath("/admin/xmas");
    revalidatePath("/xmas/players");
    revalidatePath("/xmas");
    return { success: true };
  } catch (error) {
    console.error("Error deleting registration:", error);
    return { success: false, error: "Failed to delete registration" };
  }
}

export async function updateIfpaNumber(id: number, ifpaNumber: string) {
  if (!(await checkAdminAuth())) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    // Get current registration
    const [current] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, id))
      .limit(1);

    if (!current) {
      return { success: false, error: "Registration not found" };
    }

    // Update IFPA number (empty string becomes null)
    await db
      .update(registrations)
      .set({ ifpaNumber: ifpaNumber || null })
      .where(eq(registrations.id, id));

    // Revalidate affected pages
    revalidatePath("/admin/xmas");
    revalidatePath("/xmas/players");
    return { success: true };
  } catch (error) {
    console.error("Error updating IFPA number:", error);
    return { success: false, error: "Failed to update IFPA number" };
  }
}
