import { describe, expect, it } from "vitest";

import {
  signAccess,
  signOrdine,
  signCollega,
  verifyAccess,
  verifyOrdine,
  verifyCollega,
} from "./tokens";

const secrets = { cookieSecret: "s3cret", qrKey: "chiave-1" };

describe("access cookie", () => {
  it("accepts a freshly signed value", async () => {
    expect(await verifyAccess(secrets, await signAccess(secrets))).toBe(true);
  });

  it("is invalidated when the QR key rotates", async () => {
    const value = await signAccess(secrets);
    expect(await verifyAccess({ ...secrets, qrKey: "chiave-2" }, value)).toBe(
      false,
    );
  });

  it("rejects garbage and undefined", async () => {
    expect(await verifyAccess(secrets, "boh")).toBe(false);
    expect(await verifyAccess(secrets, undefined)).toBe(false);
  });
});

describe("collega cookie", () => {
  it("round-trips the collega id", async () => {
    const value = await signCollega(secrets, "mattia");
    expect(await verifyCollega(secrets, value)).toBe("mattia");
  });

  it("rejects a tampered id", async () => {
    const value = await signCollega(secrets, "mattia");
    const forged = value.replace("mattia", "paolo");
    expect(await verifyCollega(secrets, forged)).toBeNull();
  });

  it("is invalidated when the QR key rotates", async () => {
    const value = await signCollega(secrets, "mattia");
    expect(
      await verifyCollega({ ...secrets, qrKey: "chiave-2" }, value),
    ).toBeNull();
  });
});

describe("order token", () => {
  it("validates only for the same segnalazione id", async () => {
    const token = await signOrdine(secrets, 7);
    expect(await verifyOrdine(secrets, 7, token)).toBe(true);
    expect(await verifyOrdine(secrets, 8, token)).toBe(false);
  });

  it("survives QR key rotation (links in old emails keep working)", async () => {
    const token = await signOrdine(secrets, 7);
    expect(
      await verifyOrdine({ ...secrets, qrKey: "chiave-2" }, 7, token),
    ).toBe(true);
  });
});
