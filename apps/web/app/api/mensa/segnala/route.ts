import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { COLLEGA_COOKIE, getSecrets } from "@/lib/mensa/env";
import { sendSegnalazioneMail } from "@/lib/mensa/mail";
import { getStore } from "@/lib/mensa/segnalazioni";
import { segnala } from "@/lib/mensa/service";
import { verifyCollega } from "@/lib/mensa/tokens";

export const runtime = "nodejs";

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
    articoliIds?: unknown;
  } | null;
  const articoliIds = Array.isArray(body?.articoliIds)
    ? body.articoliIds.filter((x): x is string => typeof x === "string")
    : [];
  if (articoliIds.length === 0 || articoliIds.length > 30) {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }

  const result = await segnala(
    { store: getStore(), sendMail: sendSegnalazioneMail },
    { articoliIds, collegaId },
  );

  const status =
    result.status === "created"
      ? 200
      : result.status === "already-open"
        ? 409
        : result.status === "rate-limited"
          ? 429
          : result.status === "invalid"
            ? 400
            : 500;
  const dettagli =
    result.status === "created"
      ? { creati: result.creati, saltati: result.saltati }
      : result.status === "already-open"
        ? { creati: [], saltati: result.saltati }
        : {};
  return NextResponse.json({ status: result.status, ...dettagli }, { status });
}
