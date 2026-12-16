// Vienti Exceliin .xlsx-tiedostona.
import type { Cell, Row } from "write-excel-file/browser";
import type { HakemusTiedot, Tila } from "./api";

const SARAKKEET: [otsikko: string, leveys: number][] = [
  ["Yritys", 24],
  ["Otsikko", 32],
  ["Tila", 14],
  ["Hakuaika päättyy", 16],
  ["Haettu", 12],
  ["Sijainti", 16],
  ["Linkki", 40],
  ["Seuraava toimenpide", 30],
  ["Toimenpiteen päivä", 18],
  ["Muistiinpanot", 40],
  ["Kuvaus", 60],
  ["Historia", 45],
];

export const SARAKELEVEYDET = SARAKKEET.map(([, width]) => ({ width }));

/** Tekstisolu. Tyypitettynä merkkijonona Excel ei tulkitse sisältöä kaavaksi. */
function teksti(arvo: string | null): Cell {
  if (!arvo) return null;
  // Excelin solussa voi olla enintään 32767 merkkiä.
  return { value: arvo.slice(0, 32_000), type: String, wrap: true, alignVertical: "top" };
}

/** YYYY-MM-DD → oikea päivämääräsolu, jota Excelissä voi lajitella ja suodattaa. */
function paiva(iso: string | null): Cell {
  if (!iso) return null;
  return { value: new Date(`${iso.slice(0, 10)}T00:00:00Z`), type: Date, format: "d.m.yyyy", alignVertical: "top" };
}

const paivaTekstina = (iso: string) => iso.slice(0, 10).split("-").reverse().map(Number).join(".");

export function teeRivit(hakemukset: HakemusTiedot[], tilaNimi: Record<Tila, string>): Row[] {
  const otsikkorivi: Row = SARAKKEET.map(([value]) => ({ value, type: String, fontWeight: "bold" }));
  const rivit = hakemukset.map((h): Row => [
    teksti(h.paikka.yritys),
    teksti(h.paikka.otsikko),
    teksti(tilaNimi[h.tila]),
    paiva(h.paikka.deadline),
    paiva(h.haettu_pvm),
    teksti(h.paikka.sijainti),
    teksti(h.paikka.url),
    teksti(h.seuraava_toimenpide),
    paiva(h.seuraava_pvm),
    teksti(
      h.tapahtumat
        .filter((t) => t.tyyppi === "muistiinpano")
        .map((t) => t.sisalto)
        .join("\n"),
    ),
    teksti(h.paikka.kuvaus),
    teksti(h.tapahtumat.map((t) => `${paivaTekstina(t.aika)} ${t.sisalto}`).join("\n")),
  ]);
  return [otsikkorivi, ...rivit];
}

/** Tallentaa .xlsx-tiedoston selaimen latauskansioon. */
export async function lataaExcel(nimi: string, rivit: Row[]): Promise<void> {
  // Ladataan kirjasto vasta tarvittaessa, ettei se kasvata sivun alkulatausta.
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  await writeXlsxFile(rivit, { columns: SARAKELEVEYDET, stickyRowsCount: 1, sheet: "Hakemukset" }).toFile(nimi);
}
