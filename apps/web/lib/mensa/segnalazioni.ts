import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { SCADENZA_MS } from "./config";

export type Segnalazione = {
  id: number;
  articoloId: string;
  collegaId: string;
  apertaIl: number;
};

export type SegnalazioneAttiva = Segnalazione & {
  stato: "aperta" | "ordinata";
  ordinataIl: number | null;
};

export type StatoVoce = "aperta" | "ordinata" | "chiusa" | "scaduta";

export type VoceInvio = Segnalazione & {
  stato: StatoVoce;
  ordinataIl: number | null;
};

export type CreateResult =
  | { ok: true; id: number }
  | { ok: false; reason: "already-open"; existing: Segnalazione };

export type CreateManyResult = {
  /** Identificativo dell'invio; null se non è stato creato nulla. */
  invioId: number | null;
  creati: { id: number; articoloId: string }[];
  /** Articoli saltati perché già bloccati da un'altra Segnalazione. */
  saltati: Segnalazione[];
};

export type Store = {
  create(articoloId: string, collegaId: string, now: number): CreateResult;
  /** Crea in un'unica transazione una Segnalazione per Articolo, raggruppate in un invio. */
  createMany(
    articoliIds: string[],
    collegaId: string,
    now: number,
  ): CreateManyResult;
  /** Segnalazioni che bloccano un Articolo: Aperte non scadute, oppure Ordinate. */
  listOpen(now: number): SegnalazioneAttiva[];
  /** Le voci di un invio, in ordine di creazione, con il loro stato attuale. */
  listByInvio(invioId: number, now: number): VoceInvio[];
  /** Aperta → Ordinata. False se già ordinata, chiusa, scaduta o inesistente. */
  markOrdered(id: number, now: number): boolean;
  /** Come markOrdered, per più voci dello stesso invio. Restituisce quante ne ha ordinate. */
  markOrderedMany(ids: number[], invioId: number, now: number): number;
  /** Ordinata → Chiusa, per Articolo. False se non c'è nulla di ordinato. */
  markArrived(articoloId: string, now: number): boolean;
  countSince(collegaId: string, since: number): number;
  remove(id: number): void;
  removeMany(ids: number[]): void;
};

type Row = {
  id: number;
  articolo_id: string;
  collega_id: string;
  aperta_il: number;
  ordinata_il: number | null;
  chiusa_il: number | null;
  invio_id: number | null;
};

const toSeg = (r: Row): Segnalazione => ({
  id: r.id,
  articoloId: r.articolo_id,
  collegaId: r.collega_id,
  apertaIl: r.aperta_il,
});

const toAttiva = (r: Row): SegnalazioneAttiva => ({
  ...toSeg(r),
  stato: r.ordinata_il === null ? "aperta" : "ordinata",
  ordinataIl: r.ordinata_il,
});

const toVoce = (r: Row, now: number): VoceInvio => {
  let stato: StatoVoce;
  if (r.chiusa_il !== null) stato = "chiusa";
  else if (r.ordinata_il !== null) stato = "ordinata";
  else if (r.aperta_il > now - SCADENZA_MS) stato = "aperta";
  else stato = "scaduta";
  return { ...toSeg(r), stato, ordinataIl: r.ordinata_il };
};

// Bloccante = non chiusa e (già ordinata, oppure aperta e non scaduta).
const BLOCCANTE = `chiusa_il IS NULL AND (ordinata_il IS NOT NULL OR aperta_il > ?)`;
// Le righe create prima degli invii non hanno invio_id: valgono come invio di una sola voce.
const INVIO = `COALESCE(invio_id, id)`;

export function openDatabase(path: string): Store {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS segnalazioni (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      articolo_id TEXT NOT NULL,
      collega_id TEXT NOT NULL,
      aperta_il INTEGER NOT NULL,
      ordinata_il INTEGER,
      chiusa_il INTEGER,
      invio_id INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_seg_articolo ON segnalazioni (articolo_id, chiusa_il);
  `);
  // Database creati prima degli stati/invii.
  const colonne = (
    db.prepare(`PRAGMA table_info(segnalazioni)`).all() as { name: string }[]
  ).map((c) => c.name);
  if (!colonne.includes("ordinata_il")) {
    db.exec(`ALTER TABLE segnalazioni ADD COLUMN ordinata_il INTEGER`);
  }
  if (!colonne.includes("invio_id")) {
    db.exec(`ALTER TABLE segnalazioni ADD COLUMN invio_id INTEGER`);
  }

  const findOpen = db.prepare(
    `SELECT * FROM segnalazioni WHERE articolo_id = ? AND ${BLOCCANTE} LIMIT 1`,
  );
  const insert = db.prepare(
    `INSERT INTO segnalazioni (articolo_id, collega_id, aperta_il, invio_id) VALUES (?, ?, ?, ?)`,
  );
  const setInvio = db.prepare(
    `UPDATE segnalazioni SET invio_id = ? WHERE id = ?`,
  );

  function inTransaction<T>(fn: () => T): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const out = fn();
      db.exec("COMMIT");
      return out;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }

  const placeholders = (n: number) => Array(n).fill("?").join(",");

  return {
    create(articoloId, collegaId, now) {
      return inTransaction<CreateResult>(() => {
        const existing = findOpen.get(articoloId, now - SCADENZA_MS) as
          | Row
          | undefined;
        if (existing) {
          return {
            ok: false,
            reason: "already-open",
            existing: toSeg(existing),
          };
        }
        const res = insert.run(articoloId, collegaId, now, null);
        return { ok: true, id: Number(res.lastInsertRowid) };
      });
    },
    createMany(articoliIds, collegaId, now) {
      return inTransaction<CreateManyResult>(() => {
        const creati: { id: number; articoloId: string }[] = [];
        const saltati: Segnalazione[] = [];
        for (const articoloId of articoliIds) {
          const existing = findOpen.get(articoloId, now - SCADENZA_MS) as
            | Row
            | undefined;
          if (existing) {
            saltati.push(toSeg(existing));
            continue;
          }
          const res = insert.run(articoloId, collegaId, now, null);
          creati.push({ id: Number(res.lastInsertRowid), articoloId });
        }
        const invioId = creati[0]?.id ?? null;
        if (invioId !== null)
          for (const c of creati) setInvio.run(invioId, c.id);
        return { invioId, creati, saltati };
      });
    },
    listOpen(now) {
      return (
        db
          .prepare(`SELECT * FROM segnalazioni WHERE ${BLOCCANTE}`)
          .all(now - SCADENZA_MS) as Row[]
      ).map(toAttiva);
    },
    listByInvio(invioId, now) {
      return (
        db
          .prepare(`SELECT * FROM segnalazioni WHERE ${INVIO} = ? ORDER BY id`)
          .all(invioId) as Row[]
      ).map((r) => toVoce(r, now));
    },
    markOrdered(id, now) {
      const res = db
        .prepare(
          `UPDATE segnalazioni SET ordinata_il = ?
           WHERE id = ? AND chiusa_il IS NULL AND ordinata_il IS NULL AND aperta_il > ?`,
        )
        .run(now, id, now - SCADENZA_MS);
      return Number(res.changes) > 0;
    },
    markOrderedMany(ids, invioId, now) {
      if (ids.length === 0) return 0;
      const res = db
        .prepare(
          `UPDATE segnalazioni SET ordinata_il = ?
           WHERE id IN (${placeholders(ids.length)}) AND ${INVIO} = ?
             AND chiusa_il IS NULL AND ordinata_il IS NULL AND aperta_il > ?`,
        )
        .run(now, ...ids, invioId, now - SCADENZA_MS);
      return Number(res.changes);
    },
    markArrived(articoloId, now) {
      const res = db
        .prepare(
          `UPDATE segnalazioni SET chiusa_il = ?
           WHERE articolo_id = ? AND chiusa_il IS NULL AND ordinata_il IS NOT NULL`,
        )
        .run(now, articoloId);
      return Number(res.changes) > 0;
    },
    countSince(collegaId, since) {
      const row = db
        .prepare(
          `SELECT COUNT(*) AS n FROM segnalazioni WHERE collega_id = ? AND aperta_il > ?`,
        )
        .get(collegaId, since) as { n: number };
      return row.n;
    },
    remove(id) {
      db.prepare(`DELETE FROM segnalazioni WHERE id = ?`).run(id);
    },
    removeMany(ids) {
      if (ids.length === 0) return;
      db.prepare(
        `DELETE FROM segnalazioni WHERE id IN (${placeholders(ids.length)})`,
      ).run(...ids);
    },
  };
}

let singleton: Store | undefined;
export function getStore(): Store {
  singleton ??= openDatabase(process.env.MENSA_DB_PATH ?? "./data/mensa.db");
  return singleton;
}
