import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { findArticolo } from "@/lib/mensa/config";
import { COLLEGA_COOKIE, getSecrets } from "@/lib/mensa/env";
import { getStore } from "@/lib/mensa/segnalazioni";
import { verifyCollega } from "@/lib/mensa/tokens";

export const runtime = "nodejs";

/** Un Collega conferma che un Articolo ordinato è arrivato: chiude la Segnalazione. */
export async function POST(req: Request) {
  const secrets = getSecrets();
  if (!secrets) return new NextResponse(null, { status: 404 });

  const collegaId = await verifyCollega(
    secrets,
    (await cookies()).get(COLLEGA_COOKIE)?.value,
  );
  if (!collegaId) {
    return NextResponse.json({ status: "no-collega" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    articoloId?: string;
  } | null;
  const articoloId = String(body?.articoloId ?? "");
  if (!findArticolo(articoloId)) {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }

  const ok = getStore().markArrived(articoloId, Date.now());
  return NextResponse.json(
    { status: ok ? "arrived" : "not-ordered" },
    {
      status: ok ? 200 : 409,
    },
  );
}
