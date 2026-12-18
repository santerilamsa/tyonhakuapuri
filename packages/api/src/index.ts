import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { dbPolku, openDb } from "@tyonhakuapuri/core";
import { luoApp } from "./app.js";

const polku = dbPolku();
// Käännetty käyttöliittymä (npm run build) tarjoillaan samasta portista, jos se löytyy.
const webDist = fileURLToPath(new URL("../../../apps/web/dist", import.meta.url));
const kayttoliittyma = existsSync(`${webDist}/index.html`) ? webDist : undefined;
const app = luoApp(openDb(polku), { kayttoliittyma });
const portti = Number(process.env.PORT ?? 3737);

// Henkilökohtainen työkalu ilman kirjautumista: kuunnellaan vain localhostia.
serve({ fetch: app.fetch, port: portti, hostname: "127.0.0.1" }, () => {
  console.log(`tyonhakuapuri: http://localhost:${portti}, tietokanta: ${polku}`);
  if (!kayttoliittyma) console.log("Käyttöliittymää ei löytynyt: aja ensin `npm run build`.");
});
