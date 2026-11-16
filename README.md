# Equality Explorer

Adatvezérelt, magyar nyelvű webalkalmazás a nemek közötti egyenlőség európai helyzetének felfedezéséhez. Vite + D3 geo + lokálisan csomagolt Natural Earth-alapú World Atlas TopoJSON térkép.

## Követelmények
- Node.js 20 vagy újabb
- Python 3.10+ (az adatfrissítőhöz)

## Indítás helyben
```bash
npm install
npm run dev
```

## Build és publikálás
```bash
npm run build
npm run preview
```
A build a `world-atlas` csomag térképgeometriáját bemásolja a `public/data/countries-50m.json` fájlba, így a publikált alkalmazás a térképet lokálisan tölti be, nem függ külső térképszolgáltatástól. A Vite a `data/data.json` fájlt is átmásolja a publikált `dist/data/` könyvtárba.

GitHub Pages használatához töltsd fel a repót `main` ágra, majd a GitHub → Settings → Pages alatt válaszd a **GitHub Actions** publikálást. A `.github/workflows/deploy.yml` automatikusan buildel és telepít.

## Adatmodell
A `data/data.json` tartalmazza a mutatódefiníciókat, az adatmegfigyeléseket, a forrásokat és a frissítés időpontját. A publikált alkalmazás a `public/data/data.json` fájlt szolgálja ki; az adatfrissítő mindkét példányt szinkronban tartja. Minden megfigyelés `geo` (ISO 3166-1 alpha-3), `indicator`, `year`, `value`, `unit`, `source`, `sourceUrl` és `definitionId` mezőket tartalmaz.

## Adatfrissítés
```bash
python scripts/update_data.py
```
A World Bank API-ból a parlamenti képviselet (`SG.GEN.PARL.ZS`) mutatót tölti le automatikusan. Az Eurostat API-ból automatikusan lekéri a nemek szerinti foglalkoztatási rátát (`lfsi_emp_a`, éves, 20–64 éves korcsoport, `EMP_LFS`, `PC_POP`) és a nemek közötti bérkülönbséget (`earn_gr_gpgr2`). A foglalkoztatási különbség a női ráta mínusz a férfi ráta, százalékpontban; csak akkor képződik, ha mindkét nemhez van adat ugyanarra az országra és évre. Az EIGE, ILOSTAT és World Bank WBL adapterek forrásonként külön konfigurált CSV-export URL-t várnak. A GitHub Actions repository secrets mezőibe az alábbi nevekkel lehet URL-t megadni:

- `EIGE_GEI_CSV_URL`
- `ILOSTAT_EMPLOYMENT_CSV_URL`
- `WBL_CSV_URL`

A `EUROSTAT_GPG_CSV_URL` változó opcionális maradt: a bérkülönbség adatait a beépített Eurostat API-adapter tölti le közvetlenül.

A CSV-k oszlopai: `geo`, `year`, `value` (az egyes adapterekben a `scripts/sources.json` szerint). Az adapter ellenőrzi a mezőket, az ISO3 országkódot és az értéktartományt. Sikertelen vagy hibás forrás esetén a korábbi adatok megmaradnak. A pipeline nem pótol hiányzó értéket.

**Fontos:** a források CSV-export URL-jeit és definícióit a projektgazdának kell hitelesítenie és konfigurálnia. A havi workflow nem állítja azt, hogy minden forrásból automatikusan elérhető API; konfigurálatlan adaptert naplóz és kihagy. A World Bank parlamenti idősor működő, nyilvános API-adapter.

## Fontos adatértelmezési elvek
- A különböző adatévű és definíciójú mutatók nem feltétlenül hasonlíthatók össze.
- Hiányzó adatot az alkalmazás „Nincs adat” jelöléssel mutat.
- A jogi mutató nem azonos a jogok tényleges érvényesülésével.
- Az összehasonlítás csak egyező mutatóazonosító és definíció mellett tekinthető közvetlennek.
- A térképi geometriát a `world-atlas` csomag `countries-50m` állománya szolgáltatja; a határok megjelenítése tájékoztató jellegű.

## Licenc és attribúció
- World Atlas / Natural Earth: a csomag és a térképadatok licencét, attribúciós követelményeit a felhasználás előtt ellenőrizd: https://github.com/topojson/world-atlas
- Eurostat: https://ec.europa.eu/eurostat/about-us/policies/copyright
- EIGE: https://eige.europa.eu/
- World Bank: https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets
- ILOSTAT: https://ilostat.ilo.org/about/

Az adott adatállományhoz mindig a forrás saját licenc- és újrafelhasználási feltételei az irányadók.
