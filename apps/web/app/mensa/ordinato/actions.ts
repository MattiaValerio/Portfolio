"use server";

import { redirect } from "next/navigation";

import { getSecrets } from "@/lib/mensa/env";
import { getStore } from "@/lib/mensa/segnalazioni";
import { verifyOrdine } from "@/lib/mensa/tokens";

export async function segnaOrdinata(formData: FormData) {
  const id = Number(formData.get("id"));
  const t = String(formData.get("t") ?? "");
  const secrets = getSecrets();
  if (secrets && Number.isInteger(id) && (await verifyOrdine(secrets, id, t))) {
    getStore().markOrdered(id, Date.now());
    redirect(`/mensa/ordinato?id=${id}&t=${t}&fatto=1`);
  }
  redirect("/mensa/ordinato");
}
