"use server";

import { redirect } from "next/navigation";

import { getSecrets } from "@/lib/mensa/env";
import { getStore } from "@/lib/mensa/segnalazioni";
import { verifyOrdine } from "@/lib/mensa/tokens";

/** Acquisti conferma di aver ordinato le voci spuntate di un invio. */
export async function segnaOrdinate(formData: FormData) {
  const invioId = Number(formData.get("g"));
  const t = String(formData.get("t") ?? "");
  const secrets = getSecrets();
  if (
    !secrets ||
    !Number.isInteger(invioId) ||
    !(await verifyOrdine(secrets, invioId, t))
  ) {
    redirect("/mensa/ordinato");
  }

  const voci = formData
    .getAll("voce")
    .map(Number)
    .filter((n) => Number.isInteger(n));
  const ordinate = getStore().markOrderedMany(voci, invioId, Date.now());
  redirect(`/mensa/ordinato?g=${invioId}&t=${t}&fatto=${ordinate}`);
}
