"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { cn } from "@workspace/ui/lib/utils";

import { segnaOrdinate } from "./actions";

type Voce = {
  id: number;
  nome: string;
  stato: "aperta" | "ordinata" | "chiusa" | "scaduta";
};

const BADGE: Record<Voce["stato"], { testo: string; classe: string }> = {
  aperta: {
    testo: "Da ordinare",
    classe:
      "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  },
  ordinata: {
    testo: "Già ordinato",
    classe: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
  },
  chiusa: {
    testo: "Arrivato",
    classe:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  scaduta: {
    testo: "Scaduta",
    classe: "bg-muted text-muted-foreground",
  },
};

export function OrdineForm({
  invioId,
  token,
  voci,
}: {
  invioId: number;
  token: string;
  voci: Voce[];
}) {
  const ordinabili = voci.filter((v) => v.stato === "aperta");
  const [scelte, setScelte] = useState<number[]>(ordinabili.map((v) => v.id));

  const toggle = (id: number) =>
    setScelte((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const tutte = scelte.length === ordinabili.length;

  return (
    <form action={segnaOrdinate} className="flex flex-col gap-6">
      <input type="hidden" name="g" value={invioId} />
      <input type="hidden" name="t" value={token} />

      <div className="overflow-hidden rounded-xl ring-1 ring-border">
        <table className="w-full text-left">
          <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="w-14 px-5 py-3">
                {ordinabili.length > 1 && (
                  <input
                    type="checkbox"
                    aria-label="Seleziona tutti"
                    checked={tutte}
                    onChange={() =>
                      setScelte(tutte ? [] : ordinabili.map((v) => v.id))
                    }
                    className="size-4 cursor-pointer accent-primary"
                  />
                )}
              </th>
              <th className="px-2 py-3 font-medium">Articolo</th>
              <th className="px-5 py-3 text-right font-medium">Stato</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {voci.map((v) => {
              const ordinabile = v.stato === "aperta";
              const attiva = scelte.includes(v.id);
              return (
                <tr
                  key={v.id}
                  className={cn(
                    ordinabile && "cursor-pointer hover:bg-muted/40",
                    !ordinabile && "text-muted-foreground",
                  )}
                  onClick={ordinabile ? () => toggle(v.id) : undefined}
                >
                  <td className="px-5 py-4">
                    {ordinabile ? (
                      <input
                        type="checkbox"
                        name="voce"
                        value={v.id}
                        checked={attiva}
                        onChange={() => toggle(v.id)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Ordinato: ${v.nome}`}
                        className="size-4 cursor-pointer accent-primary"
                      />
                    ) : (
                      <Check className="size-4 opacity-50" />
                    )}
                  </td>
                  <td className="px-2 py-4 text-base font-medium">{v.nome}</td>
                  <td className="px-5 py-4 text-right">
                    <span
                      className={cn(
                        "inline-block rounded-full px-3 py-1 text-xs font-semibold",
                        BADGE[v.stato].classe,
                      )}
                    >
                      {BADGE[v.stato].testo}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {ordinabili.length > 0 ? (
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {scelte.length === 0
              ? "Seleziona gli articoli che hai ordinato."
              : `${scelte.length} ${scelte.length === 1 ? "articolo selezionato" : "articoli selezionati"} su ${ordinabili.length}`}
          </p>
          <button
            type="submit"
            disabled={scelte.length === 0}
            className="h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-40"
          >
            Conferma ordine
          </button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Non c&apos;è più nulla da ordinare per questa segnalazione.
        </p>
      )}
    </form>
  );
}
