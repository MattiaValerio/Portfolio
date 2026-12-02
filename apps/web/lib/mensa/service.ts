import { findArticolo, findCollega, LIMITE_ORARIO, ORA_MS } from "./config";
import type { Store } from "./segnalazioni";

export type SegnalaResult =
  | {
      status: "created";
      invioId: number;
      /** Articoli per cui è stata creata una Segnalazione. */
      creati: string[];
      /** Articoli saltati perché già segnalati da qualcuno. */
      saltati: string[];
    }
  | { status: "already-open"; saltati: string[] }
  | { status: "rate-limited" }
  | { status: "invalid" }
  | { status: "mail-failed" };

export type SegnalaDeps = {
  store: Store;
  sendMail: (info: {
    invioId: number;
    articoliIds: string[];
    collegaId: string;
    apertaIl: number;
  }) => Promise<void>;
  now?: () => number;
};

export async function segnala(
  { store, sendMail, now = Date.now }: SegnalaDeps,
  input: { articoliIds: string[]; collegaId: string },
): Promise<SegnalaResult> {
  const { collegaId } = input;
  const articoliIds = [...new Set(input.articoliIds)];
  if (
    articoliIds.length === 0 ||
    !findCollega(collegaId) ||
    !articoliIds.every((id) => findArticolo(id))
  ) {
    return { status: "invalid" };
  }

  const t = now();
  // Il limite conta gli Articoli: un invio che lo supera viene rifiutato per intero.
  if (
    store.countSince(collegaId, t - ORA_MS) + articoliIds.length >
    LIMITE_ORARIO
  ) {
    return { status: "rate-limited" };
  }

  const { invioId, creati, saltati } = store.createMany(
    articoliIds,
    collegaId,
    t,
  );
  const saltatiIds = saltati.map((s) => s.articoloId);
  if (invioId === null) return { status: "already-open", saltati: saltatiIds };

  const creatiIds = creati.map((c) => c.articoloId);
  try {
    await sendMail({ invioId, articoliIds: creatiIds, collegaId, apertaIl: t });
  } catch (err) {
    console.error("Mensa mail error:", err);
    store.removeMany(creati.map((c) => c.id));
    return { status: "mail-failed" };
  }
  return { status: "created", invioId, creati: creatiIds, saltati: saltatiIds };
}
