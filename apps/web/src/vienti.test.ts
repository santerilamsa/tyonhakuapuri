import { describe, expect, it } from "vitest";
import type { HakemusTiedot } from "./api";
import { TILA_NIMI } from "./api";
import { teeRivit } from "./vienti";

function hakemus(muutos: Partial<HakemusTiedot> = {}): HakemusTiedot {
  return {
    id: 1,
    paikka_id: 1,
    tila: "haettu",
    haettu_pvm: "2026-12-16",
    muistiinpanot: null,
    seuraava_toimenpide: null,
    seuraava_pvm: null,
    paivitetty: "2026-12-16T10:00:00.000Z",
    paikka: {
      id: 1,
      yritys: "Acme",
      otsikko: "Harjoittelija",
      url: null,
      sijainti: null,
      kuvaus: null,
      lahde: "manuaalinen",
      deadline: "2027-01-05",
      luotu: "2026-12-01T10:00:00.000Z",
    },
    tapahtumat: [],
    ...muutos,
  };
}

describe("teeRivit", () => {
  it("tekee otsikkorivin ja yhden rivin per hakemus", () => {
    const rivit = teeRivit([hakemus(), hakemus({ id: 2 })], TILA_NIMI);
    expect(rivit).toHaveLength(3);
    expect(rivit[0]).toHaveLength(12);
  });

  it("vie päivämäärät päivämääräsoluina ja tyhjät kentät tyhjinä", () => {
    const [, rivi] = teeRivit([hakemus()], TILA_NIMI);
    expect(rivi[3]).toMatchObject({ type: Date, format: "d.m.yyyy" });
    expect((rivi[3] as { value: Date }).value.toISOString()).toBe("2027-01-05T00:00:00.000Z");
    expect(rivi[5]).toBeNull(); // sijainti
    expect(rivi[8]).toBeNull(); // toimenpiteen päivä
  });

  it("käyttää tilan suomenkielistä nimeä", () => {
    const [, rivi] = teeRivit([hakemus({ tila: "vedetty_pois" })], TILA_NIMI);
    expect(rivi[2]).toMatchObject({ value: "Vedetty pois" });
  });

  it("kokoaa muistiinpanot ja historian omiin sarakkeisiinsa", () => {
    const [, rivi] = teeRivit(
      [
        hakemus({
          tapahtumat: [
            { id: 1, hakemus_id: 1, tyyppi: "tilamuutos", sisalto: "kiinnostaa → haettu", aika: "2026-12-16T10:00:00Z" },
            { id: 2, hakemus_id: 1, tyyppi: "muistiinpano", sisalto: "Soitin", aika: "2026-12-17T10:00:00Z" },
          ],
        }),
      ],
      TILA_NIMI,
    );
    expect(rivi[9]).toMatchObject({ value: "Soitin" });
    const historia = (rivi[11] as { value: string }).value;
    expect(historia).toContain("16.12.2026 kiinnostaa → haettu");
    expect(historia).toContain("17.12.2026 Soitin");
  });

  it("pitää kaavan näköisen tekstin tekstinä", () => {
    const [, rivi] = teeRivit([hakemus({ seuraava_toimenpide: "=1+1" })], TILA_NIMI);
    expect(rivi[7]).toMatchObject({ value: "=1+1", type: String });
  });
});
