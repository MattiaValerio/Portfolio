import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { ARTICOLI } from "./config";
import { openDatabase, type Store } from "./segnalazioni";
import { segnala, type SegnalaDeps } from "./service";

const t0 = Date.parse("2026-12-01T10:00:00Z");
let store: Store;
let sendMail: Mock<SegnalaDeps["sendMail"]>;

beforeEach(() => {
  store = openDatabase(":memory:");
  sendMail = vi.fn<SegnalaDeps["sendMail"]>().mockResolvedValue(undefined);
});

const run = (articoliIds: string[], collegaId: string, now = t0) =>
  segnala({ store, sendMail, now: () => now }, { articoliIds, collegaId });

const ids = (n: number) => ARTICOLI.slice(0, n).map((a) => a.id);

describe("segnala", () => {
  it("sends ONE mail listing every selected articolo", async () => {
    const r = await run(["caffe", "the", "zucchero"], "mattia");
    expect(r).toMatchObject({
      status: "created",
      creati: ["caffe", "the", "zucchero"],
      saltati: [],
    });
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0]![0].articoliIds).toEqual([
      "caffe",
      "the",
      "zucchero",
    ]);
  });

  it("skips articoli already open and mails only the new ones", async () => {
    await run(["caffe"], "mattia");
    sendMail.mockClear();
    const r = await run(["caffe", "the"], "paolo");
    expect(r).toMatchObject({
      status: "created",
      creati: ["the"],
      saltati: ["caffe"],
    });
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0]![0].articoliIds).toEqual(["the"]);
  });

  it("sends no mail when everything was already open", async () => {
    await run(["caffe"], "mattia");
    sendMail.mockClear();
    const r = await run(["caffe"], "paolo");
    expect(r).toMatchObject({ status: "already-open", saltati: ["caffe"] });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("ignores duplicate ids in the same request", async () => {
    const r = await run(["caffe", "caffe"], "mattia");
    expect(r).toMatchObject({ status: "created", creati: ["caffe"] });
  });

  it("rejects empty, unknown articolo or unknown collega", async () => {
    expect((await run([], "mattia")).status).toBe("invalid");
    expect((await run(["caffe", "lampadario"], "mattia")).status).toBe(
      "invalid",
    );
    expect((await run(["caffe"], "nessuno")).status).toBe("invalid");
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("rate limits at 10 articoli per hour per collega, counting the whole batch", async () => {
    expect((await run(ids(10), "mattia")).status).toBe("created");
    expect((await run([ARTICOLI[10]!.id], "mattia")).status).toBe(
      "rate-limited",
    );
    const later = await run([ARTICOLI[10]!.id], "mattia", t0 + 61 * 60 * 1000);
    expect(later.status).toBe("created");
  });

  it("refuses a batch that would exceed the limit, saving nothing", async () => {
    const r = await run(ids(11), "mattia");
    expect(r.status).toBe("rate-limited");
    expect(store.listOpen(t0)).toHaveLength(0);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("rolls back the whole batch when the mail fails", async () => {
    sendMail.mockRejectedValueOnce(new Error("resend down"));
    const r = await run(["caffe", "the"], "mattia");
    expect(r.status).toBe("mail-failed");
    expect(store.listOpen(t0)).toHaveLength(0);
    expect((await run(["caffe", "the"], "mattia")).status).toBe("created");
  });
});
