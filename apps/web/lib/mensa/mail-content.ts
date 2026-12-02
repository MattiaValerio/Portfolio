export type MailInput = {
  /** Nomi degli Articoli segnalati in questo invio. */
  articoli: string[];
  collega: string;
  apertaIl: number;
  link: string;
};

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

function quando(ms: number): string {
  const d = new Date(ms);
  const giorno = d.toLocaleDateString("it-IT", {
    timeZone: "Europe/Rome",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const ora = d.toLocaleTimeString("it-IT", {
    timeZone: "Europe/Rome",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${giorno}, ore ${ora}`;
}

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function renderSegnalazioneMail({
  articoli,
  collega,
  apertaIl,
  link,
}: MailInput): { subject: string; text: string; html: string } {
  const uno = articoli.length === 1;
  const subject = uno
    ? `Mensa: manca ${articoli[0]}`
    : `Mensa: mancano ${articoli.length} articoli`;
  const titolo = uno
    ? "In mensa manca 1 articolo"
    : `In mensa mancano ${articoli.length} articoli`;
  const data = quando(apertaIl);

  const text = [
    `${titolo}:`,
    ...articoli.map((a) => `- ${a}`),
    "",
    `Segnalato da: ${collega}`,
    `Quando: ${data}`,
    "",
    'Dopo aver ordinato, conferma qui (così in mensa risulta "ordinato, in arrivo" e nessuno rifà la segnalazione):',
    link,
    "",
    "Messaggio automatico del servizio Mensa.",
  ].join("\n");

  const voci = articoli
    .map(
      (a, i) => `
          <tr>
            <td width="28" valign="middle" style="padding:11px 0;${i === 0 ? "" : "border-top:1px solid #e8eaee;"}">
              <div style="width:10px;height:10px;border-radius:5px;background:#ea7751;font-size:0;line-height:0;">&nbsp;</div>
            </td>
            <td style="padding:11px 0;${i === 0 ? "" : "border-top:1px solid #e8eaee;"}font:600 17px ${FONT};color:#1b1d23;">${esc(a)}</td>
          </tr>`,
    )
    .join("");

  const riga = (etichetta: string, valore: string) => `
        <tr>
          <td style="padding:8px 0;font:13px ${FONT};color:#7b8190;width:110px;">${etichetta}</td>
          <td style="padding:8px 0;font:600 14px ${FONT};color:#1b1d23;">${valore}</td>
        </tr>`;

  const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f2f4f7;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(articoli.join(", "))} — segnalato da ${esc(collega)}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f7;">
  <tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e3e6eb;">
      <tr>
        <td style="height:6px;line-height:6px;font-size:0;background:#4c969c;">&nbsp;</td>
      </tr>
      <tr>
        <td style="padding:28px 28px 4px;">
          <div style="font:600 12px ${FONT};letter-spacing:1.2px;text-transform:uppercase;color:#4c969c;">Mensa · Nuova segnalazione</div>
          <div style="font:700 26px/1.25 ${FONT};color:#1b1d23;margin-top:10px;">${esc(titolo)}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 28px 4px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fb;border-radius:12px;">
            <tr><td style="padding:6px 18px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${voci}
              </table>
            </td></tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 28px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${riga("Segnalato da", esc(collega))}${riga("Quando", esc(data))}
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px 8px;font:15px/1.5 ${FONT};color:#454a57;">
          Quando hai <strong>ordinato</strong>, conferma qui sotto: potrai scegliere quali articoli hai ordinato.
          In mensa risulteranno &ldquo;ordinati, in arrivo&rdquo; e nessuno invierà la stessa segnalazione una seconda volta.
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:12px 28px 8px;">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td align="center" bgcolor="#24749d" style="border-radius:12px;">
              <a href="${esc(link)}" style="display:inline-block;padding:16px 36px;font:700 16px ${FONT};color:#ffffff;text-decoration:none;border-radius:12px;">Ho ordinato</a>
            </td>
          </tr></table>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 28px 28px;font:12px/1.5 ${FONT};color:#8b91a0;" align="center">
          Il pulsante non funziona? Copia questo indirizzo nel browser:<br>
          <a href="${esc(link)}" style="color:#8b91a0;word-break:break-all;">${esc(link)}</a>
        </td>
      </tr>
    </table>
    <div style="max-width:520px;padding:16px 8px 0;font:12px/1.5 ${FONT};color:#9aa0ae;" align="center">
      Messaggio automatico del servizio Mensa. Puoi rispondere a questa mail per qualsiasi chiarimento.
    </div>
  </td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}
