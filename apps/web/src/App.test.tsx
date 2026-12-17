import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import type { HakemusRivi, HakemusTiedot, Muistutukset } from "./api";

// Vetäminen (dnd-kit) vaatii oikeat osoitintapahtumat, joten se tarkistetaan selaimessa käsin.

const paikka = (id: number, yritys: string, otsikko: string) => ({
  id,
  yritys,
  otsikko,
  url: null,
  sijainti: "Oulu",
  kuvaus: "Kuvaus teksti",
  lahde: "manuaalinen",
  deadline: null,
  luotu: "2026-12-01T10:00:00.000Z",
});

const rivi = (id: number, yritys: string, otsikko: string, tila: HakemusRivi["tila"]): HakemusRivi => ({
  id,
  paikka_id: id,
  tila,
  haettu_pvm: null,
  muistiinpanot: null,
  seuraava_toimenpide: null,
  seuraava_pvm: null,
  paivitetty: "2026-12-16T10:00:00.000Z",
  yritys,
  otsikko,
  url: null,
  deadline: null,
});

const muistutukset: Muistutukset = {
  tanaan: "2026-12-16",
  deadlinet: [
    { paikka_id: 1, hakemus_id: 1, yritys: "Acme", otsikko: "Harjoittelija", deadline: "2026-12-19", paivia_jaljella: 3 },
  ],
  seuranta: [],
  toimenpiteet: [],
};

interface Kutsu {
  method: string;
  polku: string;
  body: unknown;
}

/** Korvaa fetchin pienellä feikki-API:lla ja kirjaa kaikki kutsut. */
function feikkiApi(asetukset: { listaVirhe?: boolean } = {}) {
  let hakemukset = [rivi(1, "Acme", "Harjoittelija", "kiinnostaa"), rivi(2, "Beta Oy", "QA-harjoittelija", "haettu")];
  const kutsut: Kutsu[] = [];
  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

  vi.stubGlobal(
    "fetch",
    vi.fn(async (osoite: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      const polku = String(osoite);
      kutsut.push({ method, polku, body: init?.body ? JSON.parse(String(init.body)) : undefined });

      if (method === "GET" && polku === "/api/hakemukset") {
        return asetukset.listaVirhe ? json({ virhe: "Tietokanta rikki" }, 500) : json(hakemukset);
      }
      if (method === "GET" && polku === "/api/muistutukset") return json(muistutukset);
      const yksi = polku.match(/^\/api\/hakemukset\/(\d+)$/);
      if (yksi && method === "GET") {
        const h = hakemukset.find((x) => x.id === Number(yksi[1]))!;
        const tiedot: HakemusTiedot = {
          ...h,
          paikka: paikka(h.paikka_id, h.yritys, h.otsikko),
          tapahtumat: [
            { id: 1, hakemus_id: h.id, tyyppi: "tilamuutos", sisalto: "Hakemus luotu tilaan kiinnostaa", aika: "2026-12-16T10:00:00.000Z" },
          ],
        };
        return json(tiedot);
      }
      if (yksi && method === "DELETE") {
        hakemukset = hakemukset.filter((x) => x.id !== Number(yksi[1]));
        return new Response(null, { status: 204 });
      }
      if (method === "POST" && polku === "/api/paikat") return json(paikka(99, "Uusi Oy", "Kehittäjä"), 201);
      if (method === "POST") return json({}, 201);
      return json({ virhe: "tuntematon reitti" }, 404);
    }),
  );
  return kutsut;
}

const otsikko = (nimi: RegExp) => screen.getByRole("heading", { name: nimi });

beforeEach(() => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("App", () => {
  it("näyttää hakemukset sarakkeissaan ja muistutuspalkin", async () => {
    feikkiApi();
    render(<App />);
    expect(await screen.findByText("Acme")).toBeTruthy();
    expect(screen.getByText("Beta Oy")).toBeTruthy();
    expect(otsikko(/^Kiinnostaa\s*1$/)).toBeTruthy();
    expect(otsikko(/^Haettu\s*1$/)).toBeTruthy();
    expect(otsikko(/^Tarjous\s*0$/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Acme: hakuaika päättyy 3 pv päästä/ })).toBeTruthy();
  });

  it("suodattaa kortit yrityksen tai otsikon mukaan", async () => {
    feikkiApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Acme");
    await user.type(screen.getByPlaceholderText(/Suodata/), "qa-harj");
    expect(screen.queryByText("Acme")).toBeNull();
    expect(screen.getByText("Beta Oy")).toBeTruthy();
  });

  it("näyttää API:n virheilmoituksen", async () => {
    feikkiApi({ listaVirhe: true });
    render(<App />);
    const hälytys = await screen.findByRole("alert");
    expect(hälytys.textContent).toContain("Tietokanta rikki");
  });

  it("poistaa hakemuksen vahvistuksen jälkeen", async () => {
    const kutsut = feikkiApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Acme");
    await user.click(screen.getByRole("button", { name: "Poista Acme" }));
    expect(window.confirm).toHaveBeenCalled();
    expect(kutsut.some((k) => k.method === "DELETE" && k.polku === "/api/hakemukset/1")).toBe(true);
    await waitFor(() => expect(screen.queryByText("Acme")).toBeNull());
    expect(screen.queryByRole("heading", { name: "Acme" })).toBeNull(); // paneeli ei auennut
  });

  it("ei poista mitään, jos vahvistus peruutetaan", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const kutsut = feikkiApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Acme");
    await user.click(screen.getByRole("button", { name: "Poista Acme" }));
    expect(kutsut.some((k) => k.method === "DELETE")).toBe(false);
    expect(screen.getByText("Acme")).toBeTruthy();
  });

  it("avaa kortin paneelin ja tallentaa muistiinpanon", async () => {
    const kutsut = feikkiApi();
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByText("Harjoittelija"));
    expect(await screen.findByRole("heading", { name: "Acme" })).toBeTruthy();
    expect(screen.getByText("Kuvaus teksti")).toBeTruthy();
    expect(screen.getByText("Hakemus luotu tilaan kiinnostaa")).toBeTruthy();

    const lomake = screen.getByRole("heading", { name: "Lisää muistiinpano" }).closest("form")!;
    await user.type(within(lomake).getByRole("textbox"), "Soitin");
    await user.click(within(lomake).getByRole("button", { name: "Lisää" }));
    await waitFor(() =>
      expect(kutsut).toContainEqual({ method: "POST", polku: "/api/hakemukset/1/muistiinpanot", body: { teksti: "Soitin" } }),
    );
  });

  it("lisää uuden paikan ja luo sille hakemuksen", async () => {
    const kutsut = feikkiApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Acme");
    await user.click(screen.getByRole("button", { name: "+ Lisää paikka" }));
    await user.type(screen.getByPlaceholderText("Yritys *"), "Uusi Oy");
    await user.type(screen.getByPlaceholderText("Otsikko *"), "Kehittäjä");
    await user.click(screen.getByRole("button", { name: "Lisää" }));
    await waitFor(() => expect(kutsut).toContainEqual({ method: "POST", polku: "/api/hakemukset", body: { paikka_id: 99 } }));
    expect(kutsut).toContainEqual({ method: "POST", polku: "/api/paikat", body: { yritys: "Uusi Oy", otsikko: "Kehittäjä" } });
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Lisää paikka" })).toBeNull());
  });
});
