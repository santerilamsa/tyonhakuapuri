# Työnhakuapuri

[![CI](https://github.com/santerilamsa/tyonhakuapuri/actions/workflows/ci.yml/badge.svg)](https://github.com/santerilamsa/tyonhakuapuri/actions/workflows/ci.yml)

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

```
packages/core   palvelukerros + SQLite (yhteinen MCP:lle ja API:lle)
packages/mcp    MCP-palvelin
packages/api    REST API
apps/web        React-käyttöliittymä
```

## Käynnistys

Tarvitset Node.js:n version 22 tai uudemman.

```
npm install
```

**Windows:** kaksoisklikkaa `kaynnista.cmd`.

**Muut:**

```
npm run build
npm start
```

Sovellus aukeaa osoitteeseen http://localhost:3001. API ja käyttöliittymä tulevat samasta
prosessista, ja palvelin kuuntelee vain paikallisesti.

**Kehitystila** (käyttöliittymä päivittyy muutoksista heti): käynnistä `npm start` yhdessä terminaalissa
ja `npm run dev` toisessa, niin käyttöliittymä aukeaa osoitteeseen http://localhost:5173.

Jos API kaatuu `NODE_MODULE_VERSION`-virheeseen Node-päivityksen jälkeen, aja
`npm rebuild better-sqlite3`.

## MCP-palvelin

```
npm run build -w @tyonhakuapuri/core -w @tyonhakuapuri/mcp
```

Lisää MCP-asiakkaan asetuksiin (polku omaan kloonaukseesi):

```json
{
  "mcpServers": {
    "tyonhakuapuri": {
      "command": "node",
      "args": ["/polku/repoon/packages/mcp/dist/index.js"]
    }
  }
}
```

## Tiedot

Tietokanta on oletuksena tiedostossa `~/.tyonhakuapuri/tyonhakuapuri.db`. Polun voi vaihtaa
ympäristömuuttujalla `TYONHAKUAPURI_DB`. Sovelluksessa ei ole kirjautumista, ja se on tarkoitettu
vain omalle koneelle.

## Testit

```
npm test
```
