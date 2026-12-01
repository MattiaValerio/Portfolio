import { beforeEach, describe, expect, it } from "vitest";

import { openDatabase, type Store } from "./segnalazioni";

const DAY = 24 * 60 * 60 * 1000;
let store: Store;
const t0 = Date.parse("2026-12-01T10:00:00Z");

beforeEach(() => {
  store = openDatabase(":memory:");
});

const create = (articolo: string, collega: string, now: number) => {
  const r = store.create(articolo, collega, now);
  if (!r.ok) throw new Error("setup");
  return r.id;
};

describe("segnalazioni store", () => {
  it("creates an open segnalazione", () => {
    expect(store.create("caffe", "mattia", t0).ok).toBe(true);
    expect(store.listOpen(t0)).toMatchObject([
      { articoloId: "caffe", stato: "aperta" },
    ]);
  });

  it("refuses a duplicate while the first is open", () => {
    store.create("caffe", "mattia", t0);
    const second = store.create("caffe", "paolo", t0 + 1000);
    expect(second).toMatchObject({ ok: false, reason: "already-open" });
    if (!second.ok) expect(second.existing.collegaId).toBe("mattia");
  });

  it("allows a different articolo", () => {
    store.create("caffe", "mattia", t0);
    expect(store.create("the", "mattia", t0).ok).toBe(true);
  });

  it("an aperta segnalazione expires after 7 days", () => {
    store.create("caffe", "mattia", t0);
    expect(store.listOpen(t0 + 6 * DAY)).toHaveLength(1);
    expect(store.listOpen(t0 + 7 * DAY)).toHaveLength(0);
    expect(store.create("caffe", "paolo", t0 + 7 * DAY).ok).toBe(true);
  });

  it("counts recent segnalazioni per collega for rate limiting", () => {
    store.create("caffe", "mattia", t0);
    store.create("the", "mattia", t0 + 1000);
    store.create("zucchero", "paolo", t0 + 1000);
    expect(store.countSince("mattia", t0 - 1)).toBe(2);
    expect(store.countSince("mattia", t0 + 500)).toBe(1);
  });

  it("deletes a segnalazione (rollback on mail failure)", () => {
    const id = create("caffe", "mattia", t0);
    store.remove(id);
    expect(store.listOpen(t0)).toHaveLength(0);
  });
});

describe("ordinata state", () => {
  it("marking as ordered keeps the articolo blocked", () => {
    const id = create("caffe", "mattia", t0);
    expect(store.markOrdered(id, t0 + 1000)).toBe(true);
    expect(store.listOpen(t0 + 2000)).toMatchObject([
      { articoloId: "caffe", stato: "ordinata", ordinataIl: t0 + 1000 },
    ]);
    expect(store.create("caffe", "paolo", t0 + 2000).ok).toBe(false);
  });

  it("an ordinata segnalazione never expires on its own", () => {
    const id = create("caffe", "mattia", t0);
    store.markOrdered(id, t0 + 1000);
    expect(store.listOpen(t0 + 60 * DAY)).toHaveLength(1);
    expect(store.create("caffe", "paolo", t0 + 60 * DAY).ok).toBe(false);
  });

  it("ordering twice is a no-op", () => {
    const id = create("caffe", "mattia", t0);
    expect(store.markOrdered(id, t0 + 1000)).toBe(true);
    expect(store.markOrdered(id, t0 + 2000)).toBe(false);
  });

  it("cannot order an expired aperta segnalazione", () => {
    const id = create("caffe", "mattia", t0);
    expect(store.markOrdered(id, t0 + 8 * DAY)).toBe(false);
  });

  it("a collega confirming arrival closes it and frees the articolo", () => {
    const id = create("caffe", "mattia", t0);
    store.markOrdered(id, t0 + 1000);
    expect(store.markArrived("caffe", t0 + 3 * DAY)).toBe(true);
    expect(store.listOpen(t0 + 3 * DAY)).toHaveLength(0);
    expect(store.create("caffe", "paolo", t0 + 3 * DAY).ok).toBe(true);
  });

  it("arrival cannot be confirmed before the order", () => {
    create("caffe", "mattia", t0);
    expect(store.markArrived("caffe", t0 + 1000)).toBe(false);
    expect(store.listOpen(t0 + 1000)).toHaveLength(1);
  });

  it("arrival on an articolo with nothing open is a no-op", () => {
    expect(store.markArrived("caffe", t0)).toBe(false);
  });
});
