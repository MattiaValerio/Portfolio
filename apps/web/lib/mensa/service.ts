import { findArticolo, findCollega, LIMITE_ORARIO, ORA_MS } from "./config";
import type { Segnalazione, Store } from "./segnalazioni";

export type SegnalaResult =
  | { status: "created"; id: number }
  | { status: "already-open"; existing: Segnalazione }
  | { status: "rate-limited" }
  | { status: "invalid" }
  | { status: "mail-failed" };

export type SegnalaDeps = {
  store: Store;
  sendMail: (info: {
    id: number;
    articoloId: string;
    collegaId: string;
    apertaIl: number;
  }) => Promise<void>;
  now?: () => number;
};

export async function segnala(
  { store, sendMail, now = Date.now }: SegnalaDeps,
  input: { articoloId: string; collegaId: string },
): Promise<SegnalaResult> {
  const { articoloId, collegaId } = input;
  if (!findArticolo(articoloId) || !findCollega(collegaId)) {
    return { status: "invalid" };
  }

  const t = now();
  if (store.countSince(collegaId, t - ORA_MS) >= LIMITE_ORARIO) {
    return { status: "rate-limited" };
  }

  const created = store.create(articoloId, collegaId, t);
  if (!created.ok)
    return { status: "already-open", existing: created.existing };

  try {
    await sendMail({ id: created.id, articoloId, collegaId, apertaIl: t });
  } catch (err) {
    console.error("Mensa mail error:", err);
    store.remove(created.id);
    return { status: "mail-failed" };
  }
  return { status: "created", id: created.id };
}
