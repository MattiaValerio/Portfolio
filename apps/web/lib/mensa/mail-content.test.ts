import { describe, expect, it } from "vitest";

import { renderSegnalazioneMail } from "./mail-content";

const base = {
  articoli: ["Caffè deca", "Tè", "Casse d'acqua"],
  collega: "Marco N",
  apertaIl: Date.parse("2026-12-02T09:32:14Z"), // 10:32 a Roma
  link: "https://example.com/mensa/ordinato?g=12&t=abc",
};

describe("renderSegnalazioneMail", () => {
  it("names the single articolo in the subject", () => {
    expect(
      renderSegnalazioneMail({ ...base, articoli: ["Caffè deca"] }).subject,
    ).toBe("Mensa: manca Caffè deca");
  });

  it("counts articoli in the subject when there are several", () => {
    expect(renderSegnalazioneMail(base).subject).toBe(
      "Mensa: mancano 3 articoli",
    );
  });

  it("lists every articolo in html and text", () => {
    const { html, text } = renderSegnalazioneMail(base);
    for (const nome of ["Caffè deca", "Tè"]) {
      expect(html).toContain(nome);
      expect(text).toContain(`- ${nome}`);
    }
    expect(html).toContain("Casse d&#39;acqua");
    expect(text).toContain("- Casse d'acqua");
  });

  it("shows who and when in Rome time without seconds", () => {
    const { html, text } = renderSegnalazioneMail(base);
    for (const body of [html, text]) {
      expect(body).toContain("Marco N");
      expect(body).toContain("10:32");
      expect(body).not.toContain("10:32:14");
    }
  });

  it("links the order button and keeps a plain fallback link", () => {
    const { html, text } = renderSegnalazioneMail(base);
    expect(html).toContain(
      'href="https://example.com/mensa/ordinato?g=12&amp;t=abc"',
    );
    expect(html.split("ordinato?g=12").length - 1).toBeGreaterThanOrEqual(2);
    expect(text).toContain(base.link);
  });

  it("escapes html in names", () => {
    const { html } = renderSegnalazioneMail({
      ...base,
      articoli: ["<b>x</b>"],
      collega: 'A"&B',
    });
    expect(html).not.toContain("<b>x</b>");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(html).toContain("A&quot;&amp;B");
  });
});
