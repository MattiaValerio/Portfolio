import { Resend } from "resend";

import { findArticolo, findCollega } from "./config";
import { getSecrets } from "./env";
import { renderSegnalazioneMail } from "./mail-content";
import { signOrdine } from "./tokens";

const siteUrl = () => process.env.MENSA_SITE_URL ?? "https://mattiavalerio.dev";

export async function sendSegnalazioneMail(info: {
  invioId: number;
  articoliIds: string[];
  collegaId: string;
  apertaIl: number;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.MENSA_TO_EMAIL;
  const secrets = getSecrets();
  if (!apiKey || !to || !secrets) {
    throw new Error("Mensa mail is not configured");
  }
  const from = process.env.MENSA_FROM_EMAIL ?? "ordini.caffe@mattiavalerio.dev";
  const replyTo = process.env.MENSA_REPLY_TO_EMAIL ?? to;

  const articoli = info.articoliIds.map((id) => findArticolo(id)?.nome ?? id);
  const collega = findCollega(info.collegaId)?.nome ?? info.collegaId;
  const token = await signOrdine(secrets, info.invioId);
  const link = `${siteUrl()}/mensa/ordinato?g=${info.invioId}&t=${token}`;
  const { subject, text, html } = renderSegnalazioneMail({
    articoli,
    collega,
    apertaIl: info.apertaIl,
    link,
  });

  const { error } = await new Resend(apiKey).emails.send({
    from,
    to,
    replyTo,
    subject,
    text,
    html,
  });
  if (error) throw new Error(`Resend error: ${error.message}`);
}
