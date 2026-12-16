// Vienti Exceliin CSV-tiedostona: puolipiste erottimena ja UTF-8 BOM, jotta suomalainen
// Excel avaa sarakkeet ja ääkköset oikein. Ei vaadi ulkoista kirjastoa.
import type { HakemusTiedot, Tila } from "./api";

const OTSIKOT = [
  "Yritys",
  "Otsikko",
  "Tila",
  "Hakuaika päättyy",
  "Haettu",
  "Sijainti",
  "Linkki",
  "Seuraava toimenpide",
  "Toimenpiteen päivä",
  "Muistiinpanot",
  "Kuvaus",
  "Historia",
];

/** YYYY-MM-DD → p.k.vvvv, jonka Excel tunnistaa päivämääräksi. */
function paiva(iso: string | null): string {
  if (!iso) return "";
  const [v, k, p] = iso.slice(0, 10).split("-").map(Number);
  return `${p}.${k}.${v}`;
}

function solu(arvo: string): string {
  // Ilmoitusteksti on usein liitetty netistä: estetään sen tulkinta Excel-kaavaksi.
  const turvallinen = /^[=+\-@\t\r]/.test(arvo) ? `'${arvo}` : arvo;
  // Excelin solussa voi olla enintään 32767 merkkiä.
  return `"${turvallinen.slice(0, 32_000).replaceAll('"', '""')}"`;
}

export function teeCsv(hakemukset: HakemusTiedot[], tilaNimi: Record<Tila, string>): string {
  const rivit = hakemukset.map((h) => [
    h.paikka.yritys,
    h.paikka.otsikko,
    tilaNimi[h.tila],
    paiva(h.paikka.deadline),
    paiva(h.haettu_pvm),
    h.paikka.sijainti ?? "",
    h.paikka.url ?? "",
    h.seuraava_toimenpide ?? "",
    paiva(h.seuraava_pvm),
    h.tapahtumat
      .filter((t) => t.tyyppi === "muistiinpano")
      .map((t) => t.sisalto)
      .join("\n"),
    h.paikka.kuvaus ?? "",
    h.tapahtumat.map((t) => `${paiva(t.aika)} ${t.sisalto}`).join("\n"),
  ]);
  return "﻿" + [OTSIKOT, ...rivit].map((r) => r.map(solu).join(";")).join("\r\n");
}

/** Tallentaa CSV:n selaimen latauskansioon. */
export function lataaTiedosto(nimi: string, sisalto: string): void {
  const url = URL.createObjectURL(new Blob([sisalto], { type: "text/csv;charset=utf-8" }));
  const linkki = document.createElement("a");
  linkki.href = url;
  linkki.download = nimi;
  linkki.click();
  URL.revokeObjectURL(url);
}
