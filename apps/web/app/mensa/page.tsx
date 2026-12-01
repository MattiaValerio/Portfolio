import type { Metadata } from "next";
import { cookies } from "next/headers";

import { ARTICOLI, COLLEGHI, findCollega } from "@/lib/mensa/config";
import { COLLEGA_COOKIE, getSecrets } from "@/lib/mensa/env";
import { getStore } from "@/lib/mensa/segnalazioni";
import { verifyCollega } from "@/lib/mensa/tokens";

import { MensaClient } from "./mensa-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mensa",
  robots: { index: false, follow: false },
};

export default async function MensaPage() {
  const secrets = getSecrets();
  const collegaId = secrets
    ? await verifyCollega(secrets, (await cookies()).get(COLLEGA_COOKIE)?.value)
    : null;

  const now = Date.now();
  const aperte = getStore()
    .listOpen(now)
    .map((s) => ({
      articoloId: s.articoloId,
      da: findCollega(s.collegaId)?.nome ?? "Un collega",
      apertaIl: s.apertaIl,
      stato: s.stato,
      ordinataIl: s.ordinataIl,
    }));

  return (
    <>
      <style>{`html{scrollbar-width:none}html::-webkit-scrollbar{display:none}`}</style>
      <main className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-5 bg-muted/40 px-4 pt-6">
        <MensaClient
          colleghi={COLLEGHI}
          articoli={ARTICOLI.map((a) => ({ id: a.id, nome: a.nome }))}
          collegaId={collegaId}
          aperte={aperte}
          adesso={now}
        />
      </main>
    </>
  );
}
