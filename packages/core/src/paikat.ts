import type { Db } from "./db.js";
import { SovellusVirhe } from "./errors.js";
import type { Paikka } from "./types.js";

export interface UusiPaikka {
  yritys: string;
  otsikko: string;
  url?: string;
  sijainti?: string;
  kuvaus?: string;
  lahde?: string;
  deadline?: string; // YYYY-MM-DD
}

const PVM = /^\d{4}-\d{2}-\d{2}$/;

/** Linkki näytetään klikattavana, joten vain http(s) kelpaa (ei esim. javascript:). */
function tarkistaUrl(url: string | null | undefined): void {
  if (url && !/^https?:\/\//i.test(url)) {
    throw new SovellusVirhe("Linkin pitää alkaa http:// tai https://.", "virheellinen_syote");
  }
}

/** Lisää paikan. Jos sama url on jo tallennettu, palautetaan olemassa oleva paikka. */
export function luoPaikka(db: Db, syote: UusiPaikka): Paikka {
  const yritys = syote.yritys?.trim();
  const otsikko = syote.otsikko?.trim();
  if (!yritys || !otsikko) {
    throw new SovellusVirhe("Yritys ja otsikko vaaditaan.", "virheellinen_syote");
  }
  if (syote.deadline && !PVM.test(syote.deadline)) {
    throw new SovellusVirhe("Deadline pitää olla muodossa YYYY-MM-DD.", "virheellinen_syote");
  }

  tarkistaUrl(syote.url);

  if (syote.url) {
    const olemassa = db.prepare("SELECT * FROM paikka WHERE url = ?").get(syote.url) as Paikka | undefined;
    if (olemassa) return olemassa;
  }

  const tulos = db
    .prepare(
      `INSERT INTO paikka (yritys, otsikko, url, sijainti, kuvaus, lahde, deadline)
       VALUES (@yritys, @otsikko, @url, @sijainti, @kuvaus, @lahde, @deadline)`,
    )
    .run({
      yritys,
      otsikko,
      url: syote.url ?? null,
      sijainti: syote.sijainti ?? null,
      kuvaus: syote.kuvaus ?? null,
      lahde: syote.lahde ?? "manuaalinen",
      deadline: syote.deadline ?? null,
    });
  return haePaikka(db, Number(tulos.lastInsertRowid));
}

export interface PaikanMuutos {
  yritys?: string;
  otsikko?: string;
  url?: string | null;
  sijainti?: string | null;
  kuvaus?: string | null;
  deadline?: string | null; // YYYY-MM-DD
}

/** Muokkaa paikan tietoja. Puuttuva kenttä säilyy ennallaan, null tyhjentää sen. */
export function paivitaPaikka(db: Db, id: number, muutos: PaikanMuutos): Paikka {
  const nykyinen = haePaikka(db, id);
  const valitse = <T>(uusi: T | undefined, vanha: T): T => (uusi === undefined ? vanha : uusi);
  const paikka = {
    id,
    yritys: valitse(muutos.yritys, nykyinen.yritys).trim(),
    otsikko: valitse(muutos.otsikko, nykyinen.otsikko).trim(),
    url: valitse(muutos.url, nykyinen.url),
    sijainti: valitse(muutos.sijainti, nykyinen.sijainti),
    kuvaus: valitse(muutos.kuvaus, nykyinen.kuvaus),
    deadline: valitse(muutos.deadline, nykyinen.deadline),
  };
  if (!paikka.yritys || !paikka.otsikko) {
    throw new SovellusVirhe("Yritys ja otsikko vaaditaan.", "virheellinen_syote");
  }
  if (paikka.deadline && !PVM.test(paikka.deadline)) {
    throw new SovellusVirhe("Deadline pitää olla muodossa YYYY-MM-DD.", "virheellinen_syote");
  }
  tarkistaUrl(paikka.url);
  if (paikka.url && db.prepare("SELECT 1 FROM paikka WHERE url = ? AND id <> ?").get(paikka.url, id)) {
    throw new SovellusVirhe("Sama linkki on jo toisella paikalla.", "virheellinen_syote");
  }
  db.prepare(
    `UPDATE paikka SET yritys = @yritys, otsikko = @otsikko, url = @url,
       sijainti = @sijainti, kuvaus = @kuvaus, deadline = @deadline
     WHERE id = @id`,
  ).run(paikka);
  return haePaikka(db, id);
}

export function haePaikka(db: Db, id: number): Paikka {
  const rivi = db.prepare("SELECT * FROM paikka WHERE id = ?").get(id) as Paikka | undefined;
  if (!rivi) throw new SovellusVirhe(`Paikkaa ${id} ei löydy.`, "ei_loydy");
  return rivi;
}

export interface PaikkaHaku {
  hakusana?: string;
  sijainti?: string;
  vainHakemattomat?: boolean;
}

/** Hakee tallennetuista paikoista. Lähimmät deadlinet ensin. */
export function etsiPaikat(db: Db, haku: PaikkaHaku = {}): Paikka[] {
  const ehdot: string[] = [];
  const parametrit: Record<string, string> = {};

  if (haku.hakusana) {
    ehdot.push("(p.yritys LIKE @hs OR p.otsikko LIKE @hs OR p.kuvaus LIKE @hs)");
    parametrit.hs = `%${haku.hakusana}%`;
  }
  if (haku.sijainti) {
    ehdot.push("p.sijainti LIKE @sij");
    parametrit.sij = `%${haku.sijainti}%`;
  }
  if (haku.vainHakemattomat) {
    ehdot.push("(h.id IS NULL OR h.tila IN ('kiinnostaa', 'valmistelussa'))");
  }

  const where = ehdot.length ? `WHERE ${ehdot.join(" AND ")}` : "";
  return db
    .prepare(
      `SELECT p.* FROM paikka p
       LEFT JOIN hakemus h ON h.paikka_id = p.id
       ${where}
       ORDER BY p.deadline IS NULL, p.deadline, p.id`,
    )
    .all(parametrit) as Paikka[];
}
