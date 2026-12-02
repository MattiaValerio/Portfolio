import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";

import { findArticolo, findCollega } from "@/lib/mensa/config";
import { getSecrets } from "@/lib/mensa/env";
import { getStore } from "@/lib/mensa/segnalazioni";
import { verifyOrdine } from "@/lib/mensa/tokens";

import { OrdineForm } from "./ordine-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Conferma ordine",
  robots: { index: false, follow: false },
};

type Search = Promise<{ g?: string; t?: string; fatto?: string }>;

function quando(ms: number) {
  const d = new Date(ms);
  const giorno = d.toLocaleDateString("it-IT", {
    timeZone: "Europe/Rome",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const ora = d.toLocaleTimeString("it-IT", {
    timeZone: "Europe/Rome",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${giorno}, ore ${ora}`;
}

export default async function OrdinatoPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const { g, t = "", fatto } = await searchParams;
  const secrets = getSecrets();
  const invioId = Number(g);
  const valido =
    secrets &&
    Number.isInteger(invioId) &&
    (await verifyOrdine(secrets, invioId, t));
  const voci = valido ? getStore().listByInvio(invioId, Date.now()) : [];

  if (voci.length === 0) {
    return (
      <main className="min-h-svh bg-muted/40 px-6 py-16">
        <div className="mx-auto max-w-md rounded-2xl bg-card p-10 text-center shadow-sm ring-1 ring-border">
          <h1 className="text-xl font-semibold">Link non valido</h1>
          <p className="mt-2 text-muted-foreground">
            Questo indirizzo non corrisponde a nessuna segnalazione. Usa il
            pulsante nella mail più recente.
          </p>
        </div>
      </main>
    );
  }

  const prima = voci[0]!;
  const collega = findCollega(prima.collegaId)?.nome ?? prima.collegaId;
  const appenaOrdinate = Number(fatto);

  return (
    <main className="min-h-svh bg-muted/40 px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
          Mensa · Segnalazione
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          {voci.length === 1
            ? "Manca 1 articolo in mensa"
            : `Mancano ${voci.length} articoli in mensa`}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Segnalato da <strong className="text-foreground">{collega}</strong> ·{" "}
          {quando(prima.apertaIl)}
        </p>

        {Number.isInteger(appenaOrdinate) && appenaOrdinate > 0 && (
          <div
            role="status"
            className="mt-6 flex items-start gap-3 rounded-xl bg-emerald-100 px-5 py-4 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
            <p>
              <strong>Ordine registrato</strong> per {appenaOrdinate}{" "}
              {appenaOrdinate === 1 ? "articolo" : "articoli"}. In mensa
              risultano &ldquo;ordinati, in arrivo&rdquo;.
            </p>
          </div>
        )}

        <div className="mt-8 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border">
          <h2 className="mb-1 text-lg font-semibold">Cosa hai ordinato?</h2>
          <p className="mb-5 text-sm text-muted-foreground">
            Togli la spunta agli articoli che non hai ordinato: potrai
            confermarli più tardi da questo stesso link.
          </p>
          <OrdineForm
            invioId={invioId}
            token={t}
            voci={voci.map((v) => ({
              id: v.id,
              nome: findArticolo(v.articoloId)?.nome ?? v.articoloId,
              stato: v.stato,
            }))}
          />
        </div>
      </div>
    </main>
  );
}
