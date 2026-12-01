import { Resend } from "resend";

import { findArticolo, findCollega } from "./config";
import { getSecrets } from "./env";
import { signOrdine } from "./tokens";

const siteUrl = () => process.env.MENSA_SITE_URL ?? "https://mattiavalerio.dev";

export async function sendSegnalazioneMail(info: {
  id: number;
  articoloId: string;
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

  const articolo = findArticolo(info.articoloId)?.nome ?? info.articoloId;
  const collega = findCollega(info.collegaId)?.nome ?? info.collegaId;
  const quando = new Date(info.apertaIl).toLocaleString("it-IT", {
    timeZone: "Europe/Rome",
  });
  const token = await signOrdine(secrets, info.id);
  const link = `${siteUrl()}/mensa/ordinato?id=${info.id}&t=${token}`;

  const { error } = await new Resend(apiKey).emails.send({
    from,
    to,
    replyTo,
    subject: `Mensa: manca ${articolo}`,
    text: [
      `Manca: ${articolo}`,
      `Segnalato da: ${collega}`,
      `Quando: ${quando}`,
      "",
      'Dopo aver ordinato l\'articolo, conferma qui (così in mensa risulta "ordinato, in arrivo" e nessuno rifà la segnalazione):',
      link,
    ].join("\n"),
  });
  if (error) throw new Error(`Resend error: ${error.message}`);
}
