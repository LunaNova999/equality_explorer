import * as d3 from "d3";
import { feature } from "topojson-client";
import "./style.css";

const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const state = {
  data: null,
  countries: [],
  selected: null,
  compare: [],
  indicator: "gei",
  year: "latest",
  category: "all",
  query: "",
  view: "explore",
  theme: localStorage.getItem("ee-theme") || "dark",
  mapFeatures: [],
  zoom: 1,
};
const EUROPE = new Set([
  "ALB",
  "AND",
  "AUT",
  "BLR",
  "BEL",
  "BIH",
  "BGR",
  "HRV",
  "CYP",
  "CZE",
  "DNK",
  "EST",
  "FIN",
  "FRA",
  "DEU",
  "GRC",
  "HUN",
  "ISL",
  "IRL",
  "ITA",
  "LVA",
  "LIE",
  "LTU",
  "LUX",
  "MLT",
  "MDA",
  "MCO",
  "MNE",
  "NLD",
  "MKD",
  "NOR",
  "POL",
  "PRT",
  "ROU",
  "RUS",
  "SMR",
  "SRB",
  "SVK",
  "SVN",
  "ESP",
  "SWE",
  "CHE",
  "TUR",
  "UKR",
  "GBR",
  "VAT",
  "GEO",
  "ARM",
  "AZE",
]);
const ISO_NUM = {
  4: "AFG",
  8: "ALB",
  20: "AND",
  40: "AUT",
  31: "AZE",
  112: "BLR",
  56: "BEL",
  70: "BIH",
  100: "BGR",
  191: "HRV",
  196: "CYP",
  203: "CZE",
  208: "DNK",
  233: "EST",
  246: "FIN",
  250: "FRA",
  268: "GEO",
  276: "DEU",
  300: "GRC",
  348: "HUN",
  352: "ISL",
  372: "IRL",
  380: "ITA",
  428: "LVA",
  438: "LIE",
  440: "LTU",
  442: "LUX",
  470: "MLT",
  498: "MDA",
  492: "MCO",
  499: "MNE",
  528: "NLD",
  807: "MKD",
  578: "NOR",
  616: "POL",
  620: "PRT",
  642: "ROU",
  643: "RUS",
  674: "SMR",
  688: "SRB",
  703: "SVK",
  705: "SVN",
  724: "ESP",
  752: "SWE",
  756: "CHE",
  792: "TUR",
  804: "UKR",
  826: "GBR",
  336: "VAT",
};
const NAMES = {
  ALB: "Albánia",
  AND: "Andorra",
  AUT: "Ausztria",
  BLR: "Belarusz",
  BEL: "Belgium",
  BIH: "Bosznia-Hercegovina",
  BGR: "Bulgária",
  HRV: "Horvátország",
  CYP: "Ciprus",
  CZE: "Csehország",
  DNK: "Dánia",
  EST: "Észtország",
  FIN: "Finnország",
  FRA: "Franciaország",
  DEU: "Németország",
  GRC: "Görögország",
  HUN: "Magyarország",
  ISL: "Izland",
  IRL: "Írország",
  ITA: "Olaszország",
  LVA: "Lettország",
  LIE: "Liechtenstein",
  LTU: "Litvánia",
  LUX: "Luxemburg",
  MLT: "Málta",
  MDA: "Moldova",
  MCO: "Monaco",
  MNE: "Montenegró",
  NLD: "Hollandia",
  MKD: "Észak-Macedónia",
  NOR: "Norvégia",
  POL: "Lengyelország",
  PRT: "Portugália",
  ROU: "Románia",
  RUS: "Oroszország",
  SMR: "San Marino",
  SRB: "Szerbia",
  SVK: "Szlovákia",
  SVN: "Szlovénia",
  ESP: "Spanyolország",
  SWE: "Svédország",
  CHE: "Svájc",
  TUR: "Törökország",
  UKR: "Ukrajna",
  GBR: "Egyesült Királyság",
  VAT: "Vatikán",
  GEO: "Grúzia",
  ARM: "Örményország",
  AZE: "Azerbajdzsán",
};
const MICROSTATES = {
  AND: [1.52, 42.5],
  MCO: [7.42, 43.74],
  SMR: [12.46, 43.94],
  VAT: [12.45, 41.9],
  LIE: [9.55, 47.16],
  LUX: [6.13, 49.61],
  MLT: [14.38, 35.94],
  CYP: [33.43, 35.13],
};
const FLAGS = {
  HUN: "🇭🇺",
  DEU: "🇩🇪",
  FRA: "🇫🇷",
  SWE: "🇸🇪",
  NOR: "🇳🇴",
  FIN: "🇫🇮",
  ESP: "🇪🇸",
  ITA: "🇮🇹",
  POL: "🇵🇱",
  NLD: "🇳🇱",
  BEL: "🇧🇪",
  AUT: "🇦🇹",
  PRT: "🇵🇹",
  GRC: "🇬🇷",
  IRL: "🇮🇪",
  DNK: "🇩🇰",
  CZE: "🇨🇿",
  ROU: "🇷🇴",
  BGR: "🇧🇬",
  HRV: "🇭🇷",
  SVK: "🇸🇰",
  EST: "🇪🇪",
  LVA: "🇱🇻",
  LTU: "🇱🇹",
  LUX: "🇱🇺",
  CHE: "🇨🇭",
  ISL: "🇮🇸",
  GBR: "🇬🇧",
  UKR: "🇺🇦",
  SRB: "🇷🇸",
  SVN: "🇸🇮",
  TUR: "🇹🇷",
  CYP: "🇨🇾",
  MLT: "🇲🇹",
  RUS: "🇷🇺",
  BLR: "🇧🇾",
  MDA: "🇲🇩",
  BIH: "🇧🇦",
  MNE: "🇲🇪",
  ALB: "🇦🇱",
  MKD: "🇲🇰",
  LIE: "🇱🇮",
};
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const PAIR_METRICS = {
  employment_rate_female: {
    femaleId: "employment_rate_female",
    maleId: "employment_rate_male",
    name: "Foglalkoztatási ráta nemek szerint",
    category: "Munkaerőpiac",
    unit: "százalékpont",
    source: "Eurostat",
    url: "https://ec.europa.eu/eurostat/databrowser/view/lfsi_emp_a/default/table?lang=en",
    description:
      "A nők és férfiak 20–64 éves korcsoportra számított foglalkoztatási rátája közös idősoros grafikonon. A térkép a női és férfi ráta különbségét (nők − férfiak) mutatja százalékpontban. A két nem külön adatsora az országadatlapon és a grafikonon is megtekinthető.",
  },
  tertiary_education_pair: {
    femaleId: "tertiary_education_female",
    maleId: "tertiary_education_male",
    name: "Felsőfokú végzettség nemek szerint",
    category: "Oktatás",
    unit: "%",
    source: "Eurostat",
    url: "https://ec.europa.eu/eurostat/databrowser/view/edat_lfse_03/default/table?lang=en",
    description:
      "A 25–34 éves nők és férfiak felsőfokú végzettséggel rendelkezők aránya, külön idősorokon. ISCED 2011 5–8. szint; Eurostat EU-LFS. A térkép a két arány különbségét (nők − férfiak) mutatja.",
  },
  early_leavers_pair: {
    femaleId: "early_leavers_female",
    maleId: "early_leavers_male",
    name: "Korai iskolaelhagyás nemek szerint",
    category: "Oktatás",
    unit: "%",
    source: "Eurostat",
    url: "https://ec.europa.eu/eurostat/databrowser/view/edat_lfse_14/default/table?lang=en",
    description:
      "A 18–24 éves nők és férfiak korai iskolaelhagyási aránya, külön idősorokon. Azok aránya, akik legfeljebb alsó középfokú végzettségűek, és a felmérést megelőző négy hétben nem vettek részt oktatásban vagy képzésben; Eurostat EU-LFS. A térkép a két arány különbségét (nők − férfiak) mutatja.",
  },

};
const PAIR_MEMBER_IDS = new Set(
  Object.values(PAIR_METRICS).flatMap((pair) => [pair.femaleId, pair.maleId]),
);
const EDUCATION_SEX_IDS = new Set([
  "tertiary_education_female",
  "tertiary_education_male",
  "early_leavers_female",
  "early_leavers_male",
]);
const PAIR_SELECTION_IDS = new Set(Object.keys(PAIR_METRICS));
const pairForId = (id = state.indicator) =>
  Object.entries(PAIR_METRICS).find(([selectionId, pair]) =>
    selectionId === id || pair.maleId === id
  )?.[1] || null;
const isEmploymentSelection = (id = state.indicator) =>
  Boolean(pairForId(id) && pairForId(id).category === "Munkaerőpiac");

const indicator = () => {
  const pair = pairForId();
  if (pair) {
    return {
      id: pair.femaleId,
      name: pair.name,
      category: pair.category,
      unit: pair.unit,
      description: pair.description,
      source: pair.source,
      url: pair.url,
      direction: "context",
      frequency: "éves",
    };
  }
  return state.data.indicators.find((x) => x.id === state.indicator);
};
const displayIndicators = () => {
  const educationMemberIds = new Set([
    ...EDUCATION_SEX_IDS,
    "tertiary_education",
    "tertiary_education_total",
    "early_leavers",
    "early_leavers_total",
  ]);
  const source = state.data.indicators.filter(
    (x) => !PAIR_MEMBER_IDS.has(x.id) && !educationMemberIds.has(x.id),
  );
  const composite = Object.entries(PAIR_METRICS).map(([id, pair]) => ({
    id,
    name: pair.name,
    category: pair.category,
    unit: pair.unit,
    description: pair.description,
    source: pair.source,
    url: pair.url,
    direction: "context",
    frequency: "éves",
  }));
  return [...source, ...composite].sort((a, b) =>
    a.category.localeCompare(b.category, "hu") || a.name.localeCompare(b.name, "hu")
  );
};

const visibleIndicators = () =>
  displayIndicators().filter(
    (x) => state.category === "all" || x.category === state.category,
  );
const obs = (code, id = state.indicator) =>
  state.data.observations.filter((x) => x.geo === code && x.indicator === id);
const latest = (code, id = state.indicator) =>
  obs(code, id).sort((a, b) => b.year - a.year)[0] || null;
const pairedDifference = (code, pair, year = null) => {
  const female = obs(code, pair.femaleId);
  const male = obs(code, pair.maleId);
  const commonYears = female
    .map((x) => x.year)
    .filter((y) => male.some((x) => x.year === y));
  const selectedYear = year === null
    ? commonYears.sort((a, b) => b - a)[0]
    : Number(year);
  if (selectedYear === undefined) return null;
  const f = female.find((x) => x.year === selectedYear);
  const m = male.find((x) => x.year === selectedYear);
  return f && m
    ? { value: f.value - m.value, year: selectedYear, unit: "százalékpont" }
    : null;
};
const employmentDifference = (code, year = null) =>
  pairedDifference(code, PAIR_METRICS.employment_rate_female, year);
const pairedYears = (pair) => {
  const femaleYears = new Set(state.data.observations
    .filter((o) => o.indicator === pair.femaleId).map((o) => o.year));
  const maleYears = new Set(state.data.observations
    .filter((o) => o.indicator === pair.maleId).map((o) => o.year));
  return [...femaleYears].filter((year) => maleYears.has(year)).sort((a, b) => b - a);
};
const valueText = (o) =>
  o
    ? `${new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 1 }).format(o.value)} ${o.unit || indicator().unit}`
    : "Nincs adat";
const yearsFor = (id) => {
  const pair = pairForId(id);
  if (pair) return pairedYears(pair);
  return [
    ...new Set(
      state.data.observations
        .filter((o) => o.indicator === id)
        .map((o) => o.year),
    ),
  ].sort((a, b) => b - a);
};
function renderShell() {
  app.innerHTML = `<div class="shell ${state.theme}">
<header class="header"><a class="brand" href="#" data-nav="explore"><span class="brand-mark">✧</span><span><b>Equality Explorer</b><small>DISCOVER · COMPARE · UNDERSTAND</small></span></a><div class="header-actions"><span class="region-pill">EUROPE · DATA ATLAS</span><button class="icon-btn" id="theme-toggle" aria-label="Téma váltása">${state.theme === "dark" ? "☼" : "☾"}</button><button class="icon-btn" id="about-btn">ⓘ</button></div></header>
<nav class="nav">${[
    ["explore", "⌖", "Felfedezés"],
    ["compare", "⇄", "Összehasonlítás"],
    ["trends", "↗", "Idősorok"],
    ["sources", "◈", "Adatforrások"],
  ]
    .map(
      ([id, ic, n]) =>
        `<button data-nav="${id}" class="nav-btn ${state.view === id ? "active" : ""}">${ic} ${n}${id === "compare" ? ` <span class="nav-count">${state.compare.length}</span>` : ""}</button>`,
    )
    .join("")}</nav>
<main><section class="intro"><div class="eyebrow">EURÓPA · NEMEK KÖZÖTTI EGYENLŐSÉG</div><h1>Fedezd fel az <em>egyenlőség</em><br class="desktop-only"> térképét.</h1><p>Adatok, összefüggések és változások országokon átívelően. Válassz egy országot, és nézd meg, mit mutatnak a számok.</p></section>
<div class="stats-row"><div class="stat-card"><label>FÖLDRAJZI HATÓKÖR</label><strong>Európa</strong><small>${state.countries.length} ország / terület</small></div><div class="stat-card"><label>VIZSGÁLT DIMENZIÓK</label><strong>${state.data.indicators.length.toString().padStart(2, "0")}</strong><small>Bővíthető mutatók</small></div><div class="stat-card"><label>ADATÁLLOMÁNY</label><strong>${state.data.observations.length ? state.data.observations.length.toLocaleString("hu-HU") : "Még üres"}</strong><small>Ellenőrzött megfigyelés</small></div><div class="stat-card"><label>UTOLSÓ SIKERES FRISSÍTÉS</label><strong>${state.data.lastSuccessfulUpdate ? new Date(state.data.lastSuccessfulUpdate).toLocaleDateString("hu-HU") : "Még nem történt"}</strong><small>Forrásonként eltérő adatév</small></div></div>
<div id="view-root"></div></main><footer><span>✧ Equality Explorer</span><span>Az adatok forrása és definíciója minden mutatónál ellenőrizhető.</span></footer>
<div class="modal-backdrop hidden" id="modal"><div class="modal"><button class="modal-close" id="modal-close">×</button><h3>Az Equality Explorerről</h3><p>Adatvezérelt felfedezőfelület a nemek közötti egyenlőség európai helyzetének vizsgálatához. Az alkalmazás kizárólag forrással és definícióval rendelkező adatokat jelenít meg. A hiányzó értékeket nem becsüli meg.</p><p class="muted">A projekt nem közvetít politikai állásfoglalást. A mutatók eltérő definíciói és adatfelvételi évei miatt az összehasonlítás előtt mindig ellenőrizd a forrásinformációkat.</p></div></div></div>`;
  $("#theme-toggle").onclick = () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem("ee-theme", state.theme);
    renderShell();
  };
  $("#about-btn").onclick = () => $("#modal").classList.remove("hidden");
  $("#modal-close").onclick = () => $("#modal").classList.add("hidden");
  $("#modal").onclick = (e) => {
    if (e.target.id === "modal") $("#modal").classList.add("hidden");
  };
  app.querySelectorAll("[data-nav]").forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        state.view = b.dataset.nav;
        renderShell();
      }),
  );
  renderView();
}
function renderView() {
  const root = $("#view-root");
  if (state.view === "explore") root.innerHTML = exploreHTML();
  if (state.view === "compare") root.innerHTML = compareHTML();
  if (state.view === "trends") root.innerHTML = trendsHTML();
  if (state.view === "sources") root.innerHTML = sourcesHTML();
  if (state.view === "explore") initExplore();
  if (state.view === "compare") initCompare();
  if (state.view === "trends") initTrends();
}
function exploreHTML() {
  return `<section class="section-heading"><div><h2>Európa interaktív térképe</h2><p>Válassz országot a térképen vagy a keresőből.</p></div><button class="subtle-btn" id="reset-map">↺ Alaphelyzet</button></section><div class="explore-grid"><section class="panel map-panel"><div class="filter-grid"><label>KATEGÓRIA<select id="category-filter"><option value="all" ${state.category === "all" ? "selected" : ""}>Összes kategória</option>${[...new Set(displayIndicators().map((x) => x.category))].map((x) => `<option ${state.category === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label><label>MUTATÓ<select id="indicator-filter">${visibleIndicators().map((x) => `<option value="${esc(x.id)}" ${x.id === state.indicator ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label><label>ADATÉV<select id="year-filter"><option value="latest">Legfrissebb elérhető</option>${yearsFor(
    state.indicator,
  )
    .map((y) => `<option>${y}</option>`)
    .join(
      "",
    )}</select></label></div><div class="map-meta"><span id="map-indicator-name">${esc(indicator().name)}</span><span class="source-chip" id="map-year">${yearsFor(state.indicator)[0] || "Nincs adatév"}</span></div><div class="map-stage"><svg id="europe-map" viewBox="0 0 760 530" role="group" aria-label="Interaktív Európa-térkép"></svg><div class="map-tooltip hidden" id="map-tooltip"></div><div class="map-controls"><button id="zoom-in" aria-label="Nagyítás">＋</button><button id="zoom-out" aria-label="Kicsinyítés">−</button><button id="zoom-reset" aria-label="Nézet visszaállítása">⌂</button></div></div><div class="legend-row"><span>Alacsonyabb érték</span><div class="legend-gradient"></div><span>Magasabb érték</span><span class="no-data-key">Nincs adat</span></div><div class="map-footnote">Az országok színezése a kiválasztott mutató értékét jelzi. Az adat nélküli országok külön mintázatot kapnak.</div><div class="compare-strip"><div><label>ÖSSZEHASONLÍTÁSRA KIJELÖLVE</label><div id="compare-chips" class="chips">${chipsHTML()}</div></div><button class="text-btn" id="clear-compare">Törlés</button></div></section><aside class="panel country-browser"><label class="field-label" for="country-search">ORSZÁG KERESÉSE</label><input id="country-search" class="search-input" placeholder="⌕  Ország neve…" value="${esc(state.query)}"><div class="browser-title"><span>ORSZÁGOK</span><small id="country-count"></small></div><div id="country-list" class="country-list"></div><div class="browser-note"><b>Jelmagyarázat</b><div class="legend-gradient"></div><p>A térképszín mindig a kiválasztott mutató és adatév értékét követi. A hiányzó adatok nem kapnak becsült értéket.</p></div></aside></div><div id="country-detail">${state.selected ? detailHTML(state.selected) : ""}</div>`;
}
function chipsHTML() {
  return state.compare.length
    ? state.compare
        .map(
          (c) =>
            `<button class="chip" data-remove="${c}">${FLAGS[c] || "🌍"} ${NAMES[c] || c} ×</button>`,
        )
        .join("")
    : '<span class="muted">Még nincs kiválasztott ország.</span>';
}
function detailHTML(code) {
  const name = NAMES[code] || code,
    flag = FLAGS[code] || "🌍",
    ind = state.data.indicators;
  const pair = pairForId();
  const metricItems = pair
    ? [
        ...ind.filter((i) => ["gei", "gender_pay_gap"].includes(i.id)),
        ind.find((i) => i.id === pair.femaleId),
        ind.find((i) => i.id === pair.maleId),
      ].filter(Boolean)
    : ind.slice(0, 4);
  return `<section class="panel detail-panel"><div class="detail-top"><div><label>ORSZÁGADATLAP</label><div class="country-title"><span>${flag}</span><div><h3>${esc(name)}</h3><small>${code}</small></div></div></div><button class="primary-btn" id="add-compare">＋ Összehasonlításhoz adom</button></div><div class="metric-grid">${metricItems
    .map((i) => {
      const o = latest(code, i.id);
      return `<div class="metric-card"><label>${esc(i.name)}</label><strong>${o ? esc(valueText(o)) : "Nincs adat"}</strong><small>${o ? `Adatév: ${o.year}` : "Ehhez az országhoz nem érhető el adat"}</small></div>`;
    })
    .join(
      "",
    )}</div><div class="chart-heading"><div><label>IDŐBELI VÁLTOZÁS</label><h4>${pair ? esc(pair.name) : esc(indicator().name)}</h4></div><span class="source-chip">${esc(indicator().source)}</span></div><div id="detail-chart" class="chart-wrap"></div><div class="data-provenance"><b>Forrás és definíció</b><p>${esc(indicator().description)}</p><a href="${esc(indicator().url)}" target="_blank" rel="noopener">${esc(indicator().source)} – eredeti forrás ↗</a></div></section>`;
}
function initExplore() {
  const svg = $("#europe-map");
  drawMap();
  renderCountryList();
  $("#country-search").oninput = (e) => {
    state.query = e.target.value;
    renderCountryList();
  };
  $("#indicator-filter").onchange = (e) => {
    state.indicator = e.target.value;
    state.year = "latest";
    renderView();
  };
  $("#year-filter").onchange = (e) => {
    state.year = e.target.value;
    drawMap();
    renderCountryList();
  };
  $("#category-filter").onchange = (e) => {
    state.category = e.target.value;
    const available = displayIndicators().filter(
      (i) => state.category === "all" || i.category === state.category,
    );
    if (available.length && !available.some((i) => i.id === state.indicator))
      state.indicator = available[0].id;
    renderView();
  };
  $("#reset-map").onclick = () => {
    state.selected = null;
    state.compare = [];
    state.query = "";
    state.indicator = "gei";
    state.year = "latest";
    state.category = "all";
    renderShell();
  };
  $("#clear-compare").onclick = () => {
    state.compare = [];
    $("#compare-chips").innerHTML = chipsHTML();
    drawMap();
  };
  $("#compare-chips").onclick = (e) => {
    const b = e.target.closest("[data-remove]");
    if (b) {
      state.compare = state.compare.filter((x) => x !== b.dataset.remove);
      $("#compare-chips").innerHTML = chipsHTML();
      drawMap();
    }
  };
  $("#add-compare")?.addEventListener("click", () =>
    toggleCompare(state.selected),
  );
  $("#zoom-in").onclick = () => zoomMap(1.25);
  $("#zoom-out").onclick = () => zoomMap(0.8);
  $("#zoom-reset").onclick = () => {
    state.zoom = 1;
    drawMap();
  };
  if (state.selected) drawDetailChart(state.selected);
}
function selectedValue(code) {
  const pair = pairForId();
  if (pair) {
    const o = pairedDifference(code, pair, state.year === "latest" ? null : state.year);
    return o?.value ?? null;
  }
  const o =
    state.year === "latest"
      ? latest(code)
      : obs(code).find((x) => String(x.year) === state.year);
  return o?.value ?? null;
}
function drawMap() {
  const svg = d3.select("#europe-map");
  if (svg.empty()) return;
  svg.selectAll("*").remove();
  const w = 760,
    h = 530;
  const projection = d3
    .geoMercator()
    .center([18, 54])
    .scale(440)
    .translate([w / 2, h / 2]);
  const path = d3.geoPath(projection);
  const defs = svg.append("defs");
  const pat = defs
    .append("pattern")
    .attr("id", "missing-pattern")
    .attr("patternUnits", "userSpaceOnUse")
    .attr("width", 7)
    .attr("height", 7);
  pat.append("rect").attr("width", 7).attr("height", 7).attr("fill", "#50445f");
  pat
    .append("path")
    .attr("d", "M0 7L7 0")
    .attr("stroke", "#9684a8")
    .attr("stroke-width", 1);
  const vals = state.countries
    .map((c) => selectedValue(c.code))
    .filter((v) => v !== null);
  const extent = d3.extent(vals);
  const scale = d3
    .scaleSequential()
    .domain(extent[0] === extent[1] ? [extent[0] - 1, extent[1] + 1] : extent)
    .interpolator(d3.interpolateRgbBasis(["#63417d", "#9870b9", "#d9b8f0"]));
  const g = svg
    .append("g")
    .attr(
      "transform",
      `translate(${((1 - state.zoom) * w) / 2},${((1 - state.zoom) * h) / 2}) scale(${state.zoom})`,
    );
  g.selectAll("path")
    .data(state.mapFeatures)
    .join("path")
    .attr("d", path)
    .attr(
      "class",
      (d) =>
        `map-country ${state.selected === d.properties.code ? "selected" : ""} ${state.compare.includes(d.properties.code) ? "compared" : ""}`,
    )
    .attr("fill", (d) => {
      const v = selectedValue(d.properties.code);
      return v === null ? "url(#missing-pattern)" : scale(v);
    })
    .attr("tabindex", 0)
    .attr("role", "button")
    .attr("aria-label", (d) => NAMES[d.properties.code] || d.properties.code)
    .on("click", (e, d) => selectCountry(d.properties.code))
    .on("keydown", (e, d) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectCountry(d.properties.code);
      }
    })
    .on("pointerenter", (e, d) => showTooltip(e, d))
    .on("pointermove", (e, d) => moveTooltip(e))
    .on("pointerleave", hideTooltip);
  const markers = g.append("g").attr("class", "micro-markers");
  Object.entries(MICROSTATES).forEach(([code, coords]) => {
        const p = projection(coords);
        const v = selectedValue(code);

        const marker = markers.append('g')
            .attr('class', 'micro-marker')
            .attr('transform', `translate(${p[0]},${p[1]})`)
            .attr('tabindex', 0)
            .attr('role', 'button')
            .attr('aria-label', NAMES[code] || code)
            .attr('aria-pressed', state.selected === code)
            .style('cursor', 'pointer');

        // Külső kiemelő kör
        marker.append('circle')
            .attr('r', 9)
            .attr('fill', 'none')
            .attr('stroke', state.compare.includes(code)
                ? '#f5d18a'
                : state.selected === code
                    ? '#fff0bb'
                    : '#ffffff88')
            .attr('stroke-width', 1.5)
            .attr('stroke-dasharray',
                state.compare.includes(code) ? '3 2' : 'none');

        // Országjelölő
        marker.append('circle')
            .attr('r', 5)
            .attr('fill', v === null ? '#74647e' : scale(v))
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 1.5);

        marker.on('click', () => selectCountry(code))
            .on('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectCountry(code);
                }
            })
            .on('pointerenter', (e) => showCountryTooltip(e, code))
            .on('pointermove', moveTooltip)
            .on('pointerleave', hideTooltip);

    });
  const zoomBehavior = d3
    .zoom()
    .scaleExtent([1, 5])
    .on("zoom", (e) => {
      state.mapTransform = e.transform;
      g.attr("transform", e.transform);
    });
  svg
    .call(zoomBehavior)
    .call(zoomBehavior.transform, state.mapTransform || d3.zoomIdentity);
  svg.node().__zoomBehavior = zoomBehavior;
  $("#map-year").textContent =
    state.year === "latest"
      ? yearsFor(state.indicator)[0] || "Nincs adatév"
      : state.year;
}
function zoomMap(f) {
  const svg = d3.select("#europe-map");
  if (svg.empty() || !svg.node().__zoomBehavior) return;
  svg.transition().duration(180).call(svg.node().__zoomBehavior.scaleBy, f);
}

function showTooltip(e, d) {
    showCountryTooltip(e, d.properties.code);
}

function showCountryTooltip(e, code) {
    const el = $('#map-tooltip');

    const pair = pairForId();
    const o = pair
        ? pairedDifference(code, pair, state.year === "latest" ? null : state.year)
        : state.year === 'latest'
          ? latest(code)
          : obs(code).find(x => String(x.year) === state.year);

    el.innerHTML = `
        <b>${esc(NAMES[code] || code)}</b>
        <span>${o ? esc(valueText(o)) : 'Nincs adat'}</span>
        <small>${o
            ? `Adatév: ${o.year}`
            : 'Ehhez a mutatóhoz nincs megfigyelés'
        }</small>
    `;

    el.classList.remove('hidden');
    moveTooltip(e);
}

function moveTooltip(e) {
  const box = $(".map-stage").getBoundingClientRect();
  const tip = $("#map-tooltip");
  tip.style.left = Math.min(e.clientX - box.left + 12, box.width - 180) + "px";
  tip.style.top = Math.max(4, e.clientY - box.top - 12) + "px";
}
function hideTooltip() {
  $("#map-tooltip")?.classList.add("hidden");
}
function selectCountry(code) {
  state.selected = code;
  renderView();
}
function renderCountryList() {
  const root = $("#country-list");
  if (!root) return;
  const q = state.query.toLocaleLowerCase("hu");
  const list = state.countries.filter(
    (c) =>
      (NAMES[c.code] || c.code).toLocaleLowerCase("hu").includes(q) &&
      (state.category === "all" ||
        displayIndicators().some(
          (i) => i.category === state.category && (pairForId(i.id)
            ? obs(c.code, pairForId(i.id).femaleId).length || obs(c.code, pairForId(i.id).maleId).length
            : obs(c.code, i.id).length),
        )),
  );
  $("#country-count").textContent = list.length + " ország";
  root.innerHTML =
    list
      .map(
        (c) =>
          `<button class="country-row ${state.selected === c.code ? "active" : ""}" data-code="${c.code}"><span class="flag">${FLAGS[c.code] || "🌍"}</span><span class="country-name">${esc(NAMES[c.code] || c.code)}</span><span class="country-value">${selectedValue(c.code) === null ? "—" : esc(valueText({ value: selectedValue(c.code), unit: indicator().unit }))}</span></button>`,
      )
      .join("") || '<p class="empty-state">Nincs találat.</p>';
  root
    .querySelectorAll("[data-code]")
    .forEach((b) => (b.onclick = () => selectCountry(b.dataset.code)));
}
function toggleCompare(code) {
  if (state.compare.includes(code))
    state.compare = state.compare.filter((x) => x !== code);
  else if (state.compare.length < 5) state.compare.push(code);
  else alert("Legfeljebb öt ország hasonlítható össze.");
  if (state.view === "explore") {
    const chips = $("#compare-chips");
    if (chips) chips.innerHTML = chipsHTML();
    drawMap();
  } else renderShell();
}
function drawDetailChart(code) {
  const root = $("#detail-chart");
  if (!root) return;
  const pair = pairForId();
  if (pair) {
    const female = obs(code, pair.femaleId).sort((a, b) => a.year - b.year);
    const male = obs(code, pair.maleId).sort((a, b) => a.year - b.year);
    if (!female.length && !male.length) {
      root.innerHTML = '<div class="empty-state">Ehhez az országhoz még nincs nemek szerinti idősoros adat.</div>';
      return;
    }
    root.innerHTML = employmentChartHTML(female, male);
    return;
  }
  const data = obs(code).sort((a, b) => a.year - b.year);
  if (!data.length) {
    root.innerHTML =
      '<div class="empty-state">Ehhez az országhoz még nincs idősoros adat.</div>';
    return;
  }
  root.innerHTML = chartSVG(data);
}

function employmentChartHTML(female, male) {
  const femaleYears = new Set(female.map((d) => d.year));
  const maleYears = new Set(male.map((d) => d.year));
  const commonYear = [...femaleYears].filter((year) => maleYears.has(year)).sort((a, b) => b - a)[0];
  const femaleAtLatest = commonYear === undefined ? null : female.find((d) => d.year === commonYear);
  const maleAtLatest = commonYear === undefined ? null : male.find((d) => d.year === commonYear);
  const gap = femaleAtLatest && maleAtLatest ? femaleAtLatest.value - maleAtLatest.value : null;

  const gapLabel = pairForId()?.category === "Oktatás"
    ? "A grafikon a női és férfi adatsort külön vonalon mutatja."
    : gap === null
      ? "A két nem közötti különbséghez nincs közös adatév."
      : `A legfrissebb közös évben (${commonYear}) a különbség: ${
          new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 1, signDisplay: "always" }).format(gap)
        } százalékpont (nők − férfiak).`;

  return `<div class="employment-chart-legend" aria-label="Grafikon jelmagyarázat">
      <span><i class="legend-dot female"></i>Nők</span>
      <span><i class="legend-dot male"></i>Férfiak</span>
      ${commonYear !== undefined ? `<span class="employment-latest">Legfrissebb közös év: ${commonYear}</span>` : ""}
    </div>
    ${employmentChartSVG(female, male)}
    <p class="employment-chart-note">${esc(gapLabel)}</p>`;
}

function employmentChartSVG(female, male) {
  const all = [
    ...female.map((d) => ({ ...d, series: "female" })),
    ...male.map((d) => ({ ...d, series: "male" })),
  ];
  if (!all.length) return '<div class="empty-state">Nincs megjeleníthető adat.</div>';

  const W = 760, H = 280, m = { l: 48, r: 18, t: 18, b: 42 };
  const years = all.map((d) => d.year);
  const x = d3.scaleLinear().domain(d3.extent(years)).range([m.l, W - m.r]);
  const minValue = d3.min(all, (d) => d.value);
  const maxValue = d3.max(all, (d) => d.value);
  const padding = Math.max((maxValue - minValue) * 0.12, 1.5);
  const y = d3.scaleLinear()
    .domain([Math.max(0, minValue - padding), Math.min(100, maxValue + padding)])
    .nice(5)
    .range([H - m.b, m.t]);
  const line = d3.line()
    .defined((d) => Number.isFinite(d.value))
    .x((d) => x(d.year))
    .y((d) => y(d.value));
  const xTicks = x.ticks(Math.min(7, Math.max(2, new Set(years).size)));
  const yTicks = y.ticks(5);

  const drawSeries = (data, series, stroke, pointFill) => {
    if (!data.length) return "";
    const sorted = [...data].sort((a, b) => a.year - b.year);
    return `<path class="employment-line ${series}" d="${line(sorted)}" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      ${sorted.map((d) => `<circle class="employment-point ${series}" cx="${x(d.year)}" cy="${y(d.value)}" r="4.2" fill="${pointFill}"><title>${d.year}: ${new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 1 }).format(d.value)}%</title></circle><text class="point-value-label ${series}" x="${x(d.year)}" y="${y(d.value) + (series === "female" ? -10 : 16)}" text-anchor="middle">${new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 1 }).format(d.value)}%</text>`).join("")}`;
  };

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Nők és férfiak mutatójának összehasonlítása">
    ${yTicks.map((t) => `<line class="gridline" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text class="axis-label" x="${m.l - 9}" y="${y(t) + 4}" text-anchor="end">${new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 0 }).format(t)}%</text>`).join("")}
    ${xTicks.map((t) => `<text class="axis-label" x="${x(t)}" y="${H - 12}" text-anchor="middle">${t}</text>`).join("")}
    ${drawSeries(female, "female", "#c99bea", "#e8d3ff")}
    ${drawSeries(male, "male", "#e6a8c9", "#ffe0ef")}
  </svg>`;
}
function chartSVG(data) {
  const W = Math.max(700, 50 * data.length + 80),
    H = 260,
    m = { l: 48, r: 22, t: 30, b: 42 },
    x = d3
      .scaleLinear()
      .domain(d3.extent(data, (d) => d.year))
      .range([m.l, W - m.r]),
    minValue = d3.min(data, (d) => d.value),
    maxValue = d3.max(data, (d) => d.value),
    span = maxValue - minValue,
    padding = Math.max(span * 0.12, Math.abs(maxValue || 1) * 0.035, 0.5),
    y = d3
      .scaleLinear()
      .domain([minValue - padding, maxValue + padding])
      .nice()
      .range([H - m.b, m.t]);
  const line = d3
    .line()
    .x((d) => x(d.year))
    .y((d) => y(d.value));
  const number = new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 1 });
  const unit = data[0]?.unit || indicator()?.unit || "";
  const valueLabel = (d) => `${number.format(d.value)}${unit === "%" ? "%" : unit ? ` ${unit}` : ""}`;
  const xTicks = x.ticks(Math.min(9, Math.max(2, data.length)));
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Idősoros grafikon, minden adatpontnál feltüntetett pontos értékkel">
    ${y.ticks(4).map((t) => `<line class="gridline" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text class="axis-label" x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end">${number.format(t)}${unit === "%" ? "%" : ""}</text>`).join("")}
    ${xTicks.map((t) => `<text class="axis-label" x="${x(t)}" y="${H - 12}" text-anchor="middle">${t}</text>`).join("")}
    <path d="${line(data)}" fill="none" stroke="#b991e5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${data.map((d) => `<circle cx="${x(d.year)}" cy="${y(d.value)}" r="4" fill="#e5ccff"><title>${d.year}: ${valueLabel(d)}</title></circle><text class="point-value-label single" x="${x(d.year)}" y="${y(d.value) - 10}" text-anchor="middle">${valueLabel(d)}</text>`).join("")}
  </svg>`;
}

function compareHTML() {
  return `<section class="section-heading"><div><h2>Országok összehasonlítása</h2><p>Azonos definíciójú mutatók közvetlen összevetése.</p></div><button class="subtle-btn" data-nav="explore">＋ Ország hozzáadása</button></section><div class="panel content-panel" id="comparison-panel">${state.compare.length < 2 ? '<div class="empty-state"><span>⇄</span><b>Még nincs elég kiválasztott ország</b><p>Válassz legalább két országot a térképen vagy a keresőben.</p><button class="primary-btn" id="go-explore">Országok kiválasztása</button></div>' : comparisonTable()}</div>`;
}
function comparisonTable() {
  const cs = state.compare;
  return `<div class="compare-country-head" style="--compare-cols:${cs.length}"><div class="table-label">MUTATÓ</div>${cs.map((c) => `<div><span class="flag">${FLAGS[c] || "🌍"}</span><b>${esc(NAMES[c] || c)}</b><button class="remove-country" data-remove="${c}" aria-label="Ország eltávolítása">×</button></div>`).join("")}</div>${state.data.indicators
    .map((i) => {
      const values = cs.map((c) => latest(c, i.id));
      const available = values.filter(Boolean);
      const comparable =
        available.length === cs.length &&
        new Set(available.map((o) => o.definitionId || i.id)).size === 1;
      return `<div class="compare-row" style="--compare-cols:${cs.length}"><div><b>${esc(i.name)}</b><small>${esc(i.unit)} · ${esc(i.source)}</small></div>${values.map((o) => `<div class="compare-value">${o ? `${new Intl.NumberFormat("hu-HU", { maximumFractionDigits: 1 }).format(o.value)} ${esc(o.unit || i.unit)}<small>${o.year}</small>` : "Nincs adat"}</div>`).join("")}<div class="compare-note">${comparable ? "Azonos mutatóazonosító – összevethető definíció" : "Hiányzó adat vagy eltérő definíció – közvetlen összehasonlítás nem javasolt"}</div></div>`;
    })
    .join("")}`;
}
function initCompare() {
  $("#go-explore")?.addEventListener("click", () => {
    state.view = "explore";
    renderShell();
  });
  $$('[data-nav="explore"]').forEach(
    (b) =>
      (b.onclick = () => {
        state.view = "explore";
        renderShell();
      }),
  );
  $$("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        state.compare = state.compare.filter((x) => x !== b.dataset.remove);
        renderShell();
      }),
  );
}
function trendsHTML() {
  return `<section class="section-heading"><div><h2>Időbeli tendenciák</h2><p>Vizsgáld meg, hogyan változott egy mutató az évek során.</p></div></section><section class="panel content-panel"><div class="filter-grid trend-filters"><label>MUTATÓ<select id="trend-indicator">${displayIndicators().map((i) => `<option value="${i.id}" ${i.id === state.indicator ? "selected" : ""}>${esc(i.name)}</option>`).join("")}</select></label><label>ORSZÁG<select id="trend-country">${state.countries.map((c) => `<option value="${c.code}" ${c.code === state.selected ? "selected" : ""}>${esc(NAMES[c.code] || c.code)}</option>`).join("")}</select></label></div><div id="trend-chart" class="chart-wrap"></div><div class="muted small">A grafikon kizárólag a kiválasztott ország ténylegesen rendelkezésre álló megfigyeléseit rajzolja ki.</div></section>`;
}
function initTrends() {
  const update = () => {
    const code = $("#trend-country").value,
      id = $("#trend-indicator").value;
    state.indicator = id;
    const pair = pairForId(id);
    if (pair) {
      const female = obs(code, pair.femaleId).sort((a, b) => a.year - b.year);
      const male = obs(code, pair.maleId).sort((a, b) => a.year - b.year);
      $("#trend-chart").innerHTML = female.length || male.length
        ? employmentChartHTML(female, male)
        : '<div class="empty-state">Ehhez a kombinációhoz nincs idősoros adat.</div>';
      return;
    }
    const data = obs(code, id).sort((a, b) => a.year - b.year);
    $("#trend-chart").innerHTML = data.length
      ? chartSVG(data)
      : '<div class="empty-state">Ehhez a kombinációhoz nincs idősoros adat.</div>';
  };
  $("#trend-country").onchange = update;
  $("#trend-indicator").onchange = update;
  update();
}
function sourcesHTML() {
  return `<section class="section-heading"><div><h2>Adatok és források</h2><p>Átlátható adatkezelés, definíciók és eredeti hivatkozások.</p></div></section><div class="source-grid">${state.data.sources.map((s) => `<article class="panel source-card"><div class="source-symbol">◈</div><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p><a href="${esc(s.url)}" target="_blank" rel="noopener">Hivatalos adatforrás ↗</a></article>`).join("")}</div><section class="panel content-panel definitions"><h3>Mutatódefiníciók</h3>${state.data.indicators.map((i) => `<details><summary>${esc(i.name)} <span>${esc(i.category)}</span></summary><p>${esc(i.description)}</p><small>Egység: ${esc(i.unit)} · Forrás: ${esc(i.source)} · Frissülés: ${esc(i.frequency)}</small><a href="${esc(i.url)}" target="_blank" rel="noopener">Forrás megnyitása ↗</a></details>`).join("")}</section>`;
}
function $$(s) {
  return [...document.querySelectorAll(s)];
}
async function init() {
  try {
    const [data, topo] = await Promise.all([
      fetch("./data/data.json").then((r) => {
        if (!r.ok) throw Error("data.json");
        return r.json();
      }),
      fetch("./data/countries-50m.json").then((r) => {
        if (!r.ok) throw Error("Térképadat");
        return r.json();
      }),
    ]);
    state.data = data;
    const geo = feature(topo, topo.objects.countries);
    state.mapFeatures = geo.features
      .map((f) => {
        const code = ISO_NUM[Number(f.id)];
        f.properties.code = code;
        return f;
      })
      .filter((f) => f.properties.code && EUROPE.has(f.properties.code));
    state.countries = [
      ...new Set([
        ...state.mapFeatures.map((f) => f.properties.code),
        ...Object.keys(MICROSTATES),
      ]),
    ]
      .map((code) => ({ code }))
      .sort((a, b) =>
        (NAMES[a.code] || a.code).localeCompare(NAMES[b.code] || b.code, "hu"),
      );
    state.selected = state.countries.some((c) => c.code === "HUN")
      ? "HUN"
      : state.countries[0]?.code;
    renderShell();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="fatal"><h1>Equality Explorer</h1><p>Az alkalmazás nem tudta betölteni a helyi adatfájlokat.</p><p>${esc(e.message)}</p><p>Futtasd az <code>npm install</code>, majd az <code>npm run dev</code> parancsot a projekt mappájában.</p></div>`;
  }
}
init();
