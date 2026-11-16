Equality Explorer – oktatási mutatók integrációja

A csomag a legutóbb feltöltött equality-explorer(6).zip projektre készült,
és tartalmazza a már jóváhagyott, egyetlen közös foglalkoztatási mutatóválasztót is.

Telepítés:
1. Készíts biztonsági másolatot a projekt jelenlegi src/main.js,
   scripts/update_data.py, data/data.json és public/data/data.json fájljairól.
2. Csomagold ki a ZIP tartalmát a projekt gyökérmappájába,
   a mappastruktúra megtartásával.
3. Engedélyezd a fájlok felülírását.
4. A projekt gyökerében futtasd:
      py scripts/update_data.py
5. Ha a frissítő lefutott, indítsd újra a fejlesztői szervert:
      npm.cmd run dev

Új oktatási mutatók:
- Felsőfokú végzettség nemek szerint
  Eurostat: edat_lfse_03; éves; 25–34 évesek; ISCED 2011 5–8. szint.
- Korai iskolaelhagyás nemek szerint
  Eurostat: edat_lfse_14; éves; 18–24 évesek; népesség (POP).

A térkép az azonos évben mért női és férfi érték különbségét mutatja
(nők − férfiak), százalékpontban. Az országadatlap és az Idősorok nézet
a két külön adatsort egy közös grafikonon jeleníti meg.

Fontos:
- A ZIP nem tartalmaz teszt- vagy becsült statisztikai értékeket.
- A frissítés csak tényleges Eurostat-megfigyeléseket ír be.
- Ha valamelyik oktatási adatkészlet nem érhető el, az adott adatkészlet
  korábbi adatai változatlanok maradnak.
- A foglalkoztatási adatok és az EIGE/World Bank adatok megmaradnak.
- A projekt node_modules mappáját nem kell lecserélni.
