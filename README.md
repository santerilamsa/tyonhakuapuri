# Työnhakuapuri

Harjoittelupaikkojen ja hakemusten seurantaan tehty työkalu: selaimessa toimiva kanban-näkymä ja
MCP-palvelin, jonka kautta tekoälyagentti voi kirjata paikkoja ja hakemuksia samaan tietokantaan.

![Kanban-näkymä keksityllä esimerkkidatalla](docs/kanban.png)

## Ominaisuudet

- Hakemukset sarakkeina tilan mukaan, siirto vetämällä (väärän siirron voi perua)
- Paikkojen lisäys, muokkaus ja poisto
- Muistiinpanot, seuraava toimenpide ja tapahtumahistoria
- Muistutukset lähestyvistä hakuajoista ja seurantaa odottavista hakemuksista
- Vienti Exceliin (CSV)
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

**Muut:** käynnistä API ja käyttöliittymä eri terminaaleissa.

```
npm run build -w @tyonhakuapuri/core -w @tyonhakuapuri/api
npm start -w @tyonhakuapuri/api
```

```
npm run dev -w @tyonhakuapuri/web
```

Käyttöliittymä aukeaa osoitteeseen http://localhost:5173 ja API kuuntelee vain paikallisesti
portissa 3001.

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
npm test -w @tyonhakuapuri/core
npm test -w @tyonhakuapuri/api
npm test -w @tyonhakuapuri/mcp
```

Suunnitelma: [SUUNNITELMA.md](SUUNNITELMA.md)
