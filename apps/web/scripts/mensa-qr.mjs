// Uso (da apps/web):
//   MENSA_QR_KEY=<chiave> [MENSA_LOGO=<file.svg>] node scripts/mensa-qr.mjs [https://mattiavalerio.dev]
// MENSA_LOGO è facoltativo: se presente, il logo va in testata al PDF.
// Scrive mensa-qr.svg e mensa-qr.pdf (A4) nella cartella corrente.
import { readFileSync, writeFileSync } from "node:fs";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Resvg } from "@resvg/resvg-js";
import QRCode from "qrcode";

const key = process.env.MENSA_QR_KEY;
if (!key) {
  console.error("Imposta MENSA_QR_KEY");
  process.exit(1);
}
const origin = process.argv[2] ?? "https://mattiavalerio.dev";
const url = `${origin}/mensa?k=${encodeURIComponent(key)}`;

// --- SVG ---
writeFileSync("mensa-qr.svg", await QRCode.toString(url, { type: "svg", margin: 2 }));

// --- PDF A4 ---
const png = await QRCode.toBuffer(url, {
  type: "png",
  margin: 2,
  width: 1200,
  errorCorrectionLevel: "M",
});

const pdf = await PDFDocument.create();
const page = pdf.addPage([595.28, 841.89]); // A4 in punti
const { width, height } = page.getSize();
const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
const regular = await pdf.embedFont(StandardFonts.Helvetica);
const ink = rgb(0.1, 0.1, 0.12);
const grey = rgb(0.4, 0.4, 0.45);

const centered = (text, y, size, font, color = ink) =>
  page.drawText(text, {
    x: (width - font.widthOfTextAtSize(text, size)) / 2,
    y,
    size,
    font,
    color,
  });

let top = height - 130;
if (process.env.MENSA_LOGO) {
  const logo = new Resvg(readFileSync(process.env.MENSA_LOGO), {
    fitTo: { mode: "width", value: 1600 },
  }).render();
  const logoW = 250;
  const logoH = (logoW * logo.height) / logo.width;
  page.drawImage(await pdf.embedPng(logo.asPng()), {
    x: (width - logoW) / 2,
    y: height - 50 - logoH,
    width: logoW,
    height: logoH,
  });
  top = height - 50 - logoH - 70;
}

centered("Manca qualcosa in mensa?", top, 34, bold);
centered("Scansiona il codice e avvisa gli Acquisti.", top - 40, 17, regular, grey);

const qrSize = 320;
const qrTop = top - 80;
page.drawImage(await pdf.embedPng(png), {
  x: (width - qrSize) / 2,
  y: qrTop - qrSize,
  width: qrSize,
  height: qrSize,
});

const passi = [
  "1.  Inquadra il codice con la fotocamera del telefono",
  "2.  Scegli il tuo nome (solo la prima volta)",
  "3.  Seleziona cosa manca e premi \"Segnala\"",
];
let y = qrTop - qrSize - 50;
for (const passo of passi) {
  page.drawText(passo, { x: 110, y, size: 16, font: regular, color: ink });
  y -= 30;
}

centered("Se è già stato segnalato lo vedrai: non serve rifarlo.", 90, 13, regular, grey);
centered("Solo per uso interno", 68, 11, regular, grey);

writeFileSync("mensa-qr.pdf", await pdf.save());
console.log("Creati mensa-qr.svg e mensa-qr.pdf");
