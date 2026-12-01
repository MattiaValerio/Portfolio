"use client";

import { useState } from "react";
import {
  Candy,
  Check,
  ChevronRight,
  Coffee,
  CupSoda,
  Disc,
  Droplets,
  Layers,
  Leaf,
  Loader2,
  Milk,
  Minus,
  Recycle,
  Scroll,
  SprayCan,
  Trash2,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@workspace/ui/lib/utils";

type Named = { id: string; nome: string };
type Aperta = {
  articoloId: string;
  da: string;
  apertaIl: number;
  stato: "aperta" | "ordinata";
  ordinataIl: number | null;
};

// lucide non ha un cucchiaio: stesso stile (24x24, tratto 2, estremità tonde).
const Cucchiaio: LucideIcon = ((props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <ellipse cx="12" cy="8" rx="4.5" ry="6" />
    <path d="M12 14v8" />
  </svg>
)) as LucideIcon;

const Dente: LucideIcon = ((props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M7 3C4.5 3 3 5 3 7.5c0 2 1 3.5 1.5 5.5.6 2.5.7 8 2.5 8 1.5 0 1.2-4.5 2-6 .4-.8 1-.8 1.5 0 .8 1.5.5 6 2 6 1.8 0 1.9-5.5 2.5-8 .5-2 1.5-3.5 1.5-5.5C21 5 19.5 3 17 3c-1.5 0-3 1-5 1S8.5 3 7 3Z" />
  </svg>
)) as LucideIcon;

const ICONE: Record<string, LucideIcon> = {
  caffe: Coffee,
  deca: Coffee,
  orzo: Coffee,
  the: Leaf,
  zucchero: Candy,
  latte: Milk,
  palette: Minus,
  "bicchieri-caffe": CupSoda,
  "bicchieri-the": CupSoda,
  piatti: Disc,
  posate: Utensils,
  cucchiai: Cucchiaio,
  stuzzicadenti: Dente,
  salviette: Scroll,
  tovaglioli: Layers,
  acqua: Droplets,
  "spray-tavolo": SprayCan,
  "sacchi-plastica": Recycle,
  "sacchi-secco": Trash2,
};

const COLORI = [
  "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
];
const colore = (id: string) =>
  COLORI[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORI.length];

const iniziali = (nome: string) =>
  nome
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function quantoFa(da: number, adesso: number) {
  const min = Math.max(0, Math.round((adesso - da) / 60000));
  if (min < 60) return "poco fa";
  const ore = Math.round(min / 60);
  if (ore < 24) return `${ore} ${ore === 1 ? "ora" : "ore"} fa`;
  const giorni = Math.round(ore / 24);
  return `${giorni} ${giorni === 1 ? "giorno" : "giorni"} fa`;
}

function Avatar({ nome, id }: Named & { nome: string }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        colore(id),
      )}
    >
      {iniziali(nome)}
    </span>
  );
}

type Esito = { nome: string; status: string }[];

export function MensaClient({
  colleghi,
  articoli,
  collegaId,
  aperte: iniziale,
  adesso,
}: {
  colleghi: Named[];
  articoli: Named[];
  collegaId: string | null;
  aperte: Aperta[];
  adesso: number;
}) {
  const [collega, setCollega] = useState(collegaId);
  const [aperte, setAperte] = useState(iniziale);
  const [scelti, setScelti] = useState<string[]>([]);
  const [invio, setInvio] = useState(false);
  const [esito, setEsito] = useState<Esito | null>(null);
  const [conferma, setConferma] = useState<string | null>(null);

  async function identifica(id: string | null) {
    const res = await fetch("/api/mensa/identifica", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collegaId: id }),
    });
    if (res.ok) {
      setCollega(id);
      setScelti([]);
      setEsito(null);
    }
  }

  async function arrivato(articoloId: string) {
    setConferma(articoloId);
    try {
      const res = await fetch("/api/mensa/arrivato", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articoloId }),
      });
      // 409 = qualcun altro l'ha già confermato: in ogni caso non è più ordinata.
      if (res.ok || res.status === 409) {
        setAperte((a) => a.filter((s) => s.articoloId !== articoloId));
      }
    } finally {
      setConferma(null);
    }
  }

  const toggle = (id: string) =>
    setScelti((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function invia() {
    setInvio(true);
    const risultati: Esito = [];
    const nuove: Aperta[] = [];
    const nomeCollega = colleghi.find((c) => c.id === collega)?.nome ?? "Tu";
    for (const id of scelti) {
      const nome = articoli.find((a) => a.id === id)?.nome ?? id;
      try {
        const res = await fetch("/api/mensa/segnala", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ articoloId: id }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          status?: string;
        };
        const status = data.status ?? "error";
        risultati.push({ nome, status });
        if (status === "created" || status === "already-open") {
          nuove.push({
            articoloId: id,
            da: nomeCollega,
            apertaIl: Date.now(),
            stato: "aperta",
            ordinataIl: null,
          });
        }
        if (status === "rate-limited") break;
      } catch {
        risultati.push({ nome, status: "error" });
      }
    }
    setAperte((a) => [...a, ...nuove]);
    setScelti([]);
    setEsito(risultati);
    setInvio(false);
  }

  /* ---------- Chi sei? ---------- */
  if (!collega) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight">Chi sei?</h1>
        <p className="-mt-3 text-muted-foreground">
          Lo chiediamo una volta sola su questo telefono.
        </p>
        <ul className="divide-y overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">
          {colleghi.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => identifica(c.id)}
                className="flex min-h-16 w-full items-center gap-3 px-4 text-left active:bg-muted"
              >
                <Avatar {...c} />
                <span className="flex-1 text-base font-medium">{c.nome}</span>
                <ChevronRight className="size-5 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const me = colleghi.find((c) => c.id === collega);

  /* ---------- Esito ---------- */
  if (esito) {
    const ok = esito.filter((e) => e.status === "created").length;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
          <Check className="size-8" />
        </span>
        <div>
          <h1 className="text-2xl font-bold">
            {ok > 0 ? "Grazie, fatto!" : "Nessun nuovo invio"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {ok > 0
              ? "Gli Acquisti sono stati avvisati."
              : "Controlla i dettagli qui sotto."}
          </p>
        </div>
        <ul className="w-full divide-y overflow-hidden rounded-2xl bg-card text-left ring-1 ring-border">
          {esito.map((e) => (
            <li
              key={e.nome}
              className="flex items-center justify-between px-4 py-3"
            >
              <span className="font-medium">{e.nome}</span>
              <span className="text-sm text-muted-foreground">
                {{
                  created: "Segnalato",
                  "already-open": "Già segnalato",
                  "rate-limited": "Troppe richieste",
                  "mail-failed": "Invio non riuscito",
                }[e.status] ?? "Errore"}
              </span>
            </li>
          ))}
        </ul>
        <button
          onClick={() => setEsito(null)}
          className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground active:opacity-90"
        >
          Torna all&apos;elenco
        </button>
      </div>
    );
  }

  /* ---------- Elenco ---------- */
  return (
    <>
      <header className="flex items-center gap-3">
        <Avatar {...(me as Named)} />
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">Ciao</p>
          <p className="-mt-0.5 text-lg font-semibold leading-tight">
            {me?.nome}
          </p>
        </div>
        <button
          onClick={() => identifica(null)}
          className="rounded-full px-3 py-2 text-sm text-muted-foreground active:bg-muted"
        >
          Non sono io
        </button>
      </header>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Cosa manca?</h1>
        <p className="mt-1 text-muted-foreground">
          Seleziona gli articoli e invia: avvisiamo gli Acquisti.
        </p>
      </div>

      <ul className="divide-y overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">
        {articoli.map((a) => {
          const gia = aperte.find((s) => s.articoloId === a.id);
          const attivo = scelti.includes(a.id);
          const Icona = ICONE[a.id] ?? Coffee;
          return (
            <li key={a.id} className="flex items-center">
              <button
                disabled={Boolean(gia) || invio}
                onClick={() => toggle(a.id)}
                aria-pressed={attivo}
                className={cn(
                  "flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 text-left transition-colors",
                  gia ? "opacity-60" : "active:bg-muted",
                  attivo && "bg-primary/5",
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl",
                    colore(a.id),
                  )}
                >
                  <Icona className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium">{a.nome}</span>
                  {gia?.stato === "aperta" && (
                    <span className="block text-sm text-muted-foreground">
                      Già segnalato da {gia.da} ·{" "}
                      {quantoFa(gia.apertaIl, adesso)}
                    </span>
                  )}
                  {gia?.stato === "ordinata" && (
                    <span className="block text-sm text-muted-foreground">
                      Ordinato, in arrivo ·{" "}
                      {quantoFa(gia.ordinataIl ?? gia.apertaIl, adesso)}
                    </span>
                  )}
                </span>
                {gia?.stato === "aperta" && (
                  <Check className="size-5 shrink-0 text-emerald-600" />
                )}
                {!gia && (
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                      attivo
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/40",
                    )}
                  >
                    {attivo && <Check className="size-4" strokeWidth={3} />}
                  </span>
                )}
              </button>
              {gia?.stato === "ordinata" && (
                <button
                  onClick={() => arrivato(a.id)}
                  disabled={conferma === a.id}
                  className="mr-3 h-10 shrink-0 rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white active:opacity-90 disabled:opacity-60"
                >
                  {conferma === a.id ? "…" : "È arrivato"}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="h-24" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 border-t bg-background/90 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <button
          onClick={invia}
          disabled={scelti.length === 0 || invio}
          className="mx-auto flex h-14 w-full max-w-md items-center justify-center gap-2 rounded-2xl bg-primary text-base font-semibold text-primary-foreground transition active:scale-[0.99] disabled:opacity-40"
        >
          {invio && <Loader2 className="size-5 animate-spin" />}
          {scelti.length === 0
            ? "Seleziona cosa manca"
            : `Segnala ${scelti.length} ${scelti.length === 1 ? "articolo" : "articoli"}`}
        </button>
      </div>
    </>
  );
}
