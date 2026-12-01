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

export type CreateResult =
  | { ok: true; id: number }
  | { ok: false; reason: "already-open"; existing: Segnalazione };

export type Store = {
  create(articoloId: string, collegaId: string, now: number): CreateResult;
  /** Segnalazioni che bloccano un Articolo: Aperte non scadute, oppure Ordinate. */
  listOpen(now: number): SegnalazioneAttiva[];
  /** Aperta → Ordinata. False se già ordinata, chiusa, scaduta o inesistente. */
  markOrdered(id: number, now: number): boolean;
  /** Ordinata → Chiusa, per Articolo. False se non c'è nulla di ordinato. */
  markArrived(articoloId: string, now: number): boolean;
  countSince(collegaId: string, since: number): number;
  remove(id: number): void;
  get(
    id: number,
  ):
    | (Segnalazione & { ordinataIl: number | null; chiusaIl: number | null })
    | undefined;
};

type Row = {
  id: number;
  articolo_id: string;
  collega_id: string;
  aperta_il: number;
  ordinata_il: number | null;
  chiusa_il: number | null;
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

// Bloccante = non chiusa e (già ordinata, oppure aperta e non scaduta).
const BLOCCANTE = `chiusa_il IS NULL AND (ordinata_il IS NOT NULL OR aperta_il > ?)`;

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
      chiusa_il INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_seg_articolo ON segnalazioni (articolo_id, chiusa_il);
  `);
  // Database creati prima dello stato "Ordinata".
  const colonne = db.prepare(`PRAGMA table_info(segnalazioni)`).all() as {
    name: string;
  }[];
  if (!colonne.some((c) => c.name === "ordinata_il")) {
    db.exec(`ALTER TABLE segnalazioni ADD COLUMN ordinata_il INTEGER`);
  }

  const findOpen = db.prepare(
    `SELECT * FROM segnalazioni WHERE articolo_id = ? AND ${BLOCCANTE} LIMIT 1`,
  );

  return {
    create(articoloId, collegaId, now) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const existing = findOpen.get(articoloId, now - SCADENZA_MS) as
          | Row
          | undefined;
        if (existing) {
          db.exec("COMMIT");
          return {
            ok: false,
            reason: "already-open",
            existing: toSeg(existing),
          };
        }
        const res = db
          .prepare(
            `INSERT INTO segnalazioni (articolo_id, collega_id, aperta_il) VALUES (?, ?, ?)`,
          )
          .run(articoloId, collegaId, now);
        db.exec("COMMIT");
        return { ok: true, id: Number(res.lastInsertRowid) };
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    listOpen(now) {
      return (
        db
          .prepare(`SELECT * FROM segnalazioni WHERE ${BLOCCANTE}`)
          .all(now - SCADENZA_MS) as Row[]
      ).map(toAttiva);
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
    get(id) {
      const r = db
        .prepare(`SELECT * FROM segnalazioni WHERE id = ?`)
        .get(id) as Row | undefined;
      return r
        ? { ...toSeg(r), ordinataIl: r.ordinata_il, chiusaIl: r.chiusa_il }
        : undefined;
    },
  };
}

let singleton: Store | undefined;
export function getStore(): Store {
  singleton ??= openDatabase(process.env.MENSA_DB_PATH ?? "./data/mensa.db");
  return singleton;
}
