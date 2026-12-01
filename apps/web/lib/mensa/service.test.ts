import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { openDatabase, type Store } from "./segnalazioni";
import { segnala, type SegnalaDeps } from "./service";

const t0 = Date.parse("2026-12-01T10:00:00Z");
let store: Store;
let sendMail: Mock<SegnalaDeps["sendMail"]>;

beforeEach(() => {
  store = openDatabase(":memory:");
  sendMail = vi.fn<SegnalaDeps["sendMail"]>().mockResolvedValue(undefined);
});

const run = (articoloId: string, collegaId: string, now = t0) =>
  segnala({ store, sendMail, now: () => now }, { articoloId, collegaId });

describe("segnala", () => {
  it("saves and sends one mail", async () => {
    const r = await run("caffe", "mattia");
    expect(r.status).toBe("created");
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it("does not send a second mail for an already-open articolo", async () => {
    await run("caffe", "mattia");
    const r = await run("caffe", "paolo");
    expect(r.status).toBe("already-open");
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it("rejects unknown articolo or collega", async () => {
    expect((await run("lampadario", "mattia")).status).toBe("invalid");
    expect((await run("caffe", "nessuno")).status).toBe("invalid");
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("rate limits at 10 per hour per collega", async () => {
    const ids = [
      "caffe",
      "the",
      "deca",
      "bicchieri-caffe",
      "posate",
      "salviette",
      "acqua",
      "palette",
      "zucchero",
      "latte",
    ];
    for (const id of ids)
      expect((await run(id, "mattia")).status).toBe("created");
    const r = await run("tovaglioli", "mattia");
    expect(r.status).toBe("rate-limited");
    const later = await run("tovaglioli", "mattia", t0 + 61 * 60 * 1000);
    expect(later.status).toBe("created");
  });

  it("rolls back when the mail fails so it can be retried", async () => {
    sendMail.mockRejectedValueOnce(new Error("resend down"));
    const r = await run("caffe", "mattia");
    expect(r.status).toBe("mail-failed");
    expect(store.listOpen(t0)).toHaveLength(0);
    expect((await run("caffe", "mattia")).status).toBe("created");
  });
});
