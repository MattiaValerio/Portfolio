import { NextResponse } from "next/server";

import { findCollega } from "@/lib/mensa/config";
import { COLLEGA_COOKIE, cookieOptions, getSecrets } from "@/lib/mensa/env";
import { signCollega } from "@/lib/mensa/tokens";

export const runtime = "nodejs";

/** Imposta (o con `collegaId: null` rimuove) il cookie che ricorda il Collega. */
export async function POST(req: Request) {
  const secrets = getSecrets();
  if (!secrets) return new NextResponse(null, { status: 404 });

  const body = (await req.json().catch(() => null)) as {
    collegaId?: string | null;
  } | null;

  const response = NextResponse.json({ ok: true });
  if (body?.collegaId === null) {
    response.cookies.delete(COLLEGA_COOKIE);
    return response;
  }
  if (!body?.collegaId || !findCollega(body.collegaId)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  response.cookies.set(
    COLLEGA_COOKIE,
    await signCollega(secrets, body.collegaId),
    cookieOptions(),
  );
  return response;
}
