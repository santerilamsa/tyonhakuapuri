# Työnhakuapuri

Harjoittelupaikkojen ja hakemusten seurantaan tehty työkalu: selaimessa toimiva kanban-näkymä ja
MCP-palvelin, jonka kautta tekoälyagentti voi kirjata paikkoja ja hakemuksia samaan tietokantaan.

![Kanban-näkymä keksityllä esimerkkidatalla](docs/kanban.png)

## Ominaisuudet

- Hakemukset sarakkeina tilan mukaan, siirto vetämällä (väärän siirron voi perua)
- Paikkojen lisäys, muokkaus ja poisto
- Muistiinpanot, seuraava toimenpide ja tapahtumahistoria
- Muistutukset lähestyvistä hakuajoista ja seurantaa odottavista hakemuksista
- Vienti Exceliin (.xlsx)
- MCP-työkalut `tallenna_paikka`, `tallenna_hakemus`, `listaa_hakemukset` ja `muistuta`

Paikat lisätään itse tai agentin avulla; sovellus ei hae ilmoituksia verkosta.

## Tekniikka

TypeScript, Node.js, SQLite (better-sqlite3), Hono, React, Vite, Tailwind CSS, dnd-kit,
MCP TypeScript SDK, Zod ja Vitest. npm workspaces -monorepo.





