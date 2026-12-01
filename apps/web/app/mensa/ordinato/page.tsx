import type { Metadata } from "next";

import { Button } from "@workspace/ui/components/button";

import { findArticolo } from "@/lib/mensa/config";
import { getSecrets } from "@/lib/mensa/env";
import { getStore } from "@/lib/mensa/segnalazioni";
import { verifyOrdine } from "@/lib/mensa/tokens";

import { segnaOrdinata } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Conferma ordine",
  robots: { index: false, follow: false },
};

type Search = Promise<{ id?: string; t?: string; fatto?: string }>;

export default async function OrdinatoPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const { id: rawId, t, fatto } = await searchParams;
  const secrets = getSecrets();
  const id = Number(rawId);
  const valido =
    secrets && Number.isInteger(id) && (await verifyOrdine(secrets, id, t));
  const seg = valido ? getStore().get(id) : undefined;

  if (!seg) {
    return (
      <main className="mx-auto max-w-md p-6">
        <p>Link non valido.</p>
      </main>
    );
  }

  const nome = findArticolo(seg.articoloId)?.nome ?? seg.articoloId;
  const giaOrdinata = seg.ordinataIl !== null || fatto === "1";

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">{nome}</h1>
      {giaOrdinata ? (
        <p>
          Ordine registrato. In mensa risulta &quot;ordinato, in arrivo&quot;.
          Grazie!
        </p>
      ) : (
        <form action={segnaOrdinata} className="flex flex-col gap-3">
          <p>Confermi di aver ordinato questo articolo?</p>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="t" value={t} />
          <Button type="submit">Ho ordinato</Button>
        </form>
      )}
    </main>
  );
}
