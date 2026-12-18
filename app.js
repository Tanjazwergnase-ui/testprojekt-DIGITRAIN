"use strict";

/* ---------- Feste Werte ---------- */

// Alle Risikobeurteilungen liegen zusammen unter diesem Schlüssel im Browser.
const SPEICHER_SCHLUESSEL = "risikobeurteilung-sammlung-v2";
// Früher gab es nur eine Risikobeurteilung. Sie wird beim ersten Start übernommen (und nicht gelöscht).
const SPEICHER_SCHLUESSEL_ALT = "risikobeurteilung-maschine-v1";

// Risikograph nach EN ISO 13849-1
const PLR_TABELLE = {
  S1F1P1: "a", S1F1P2: "b", S1F2P1: "b", S1F2P2: "c",
  S2F1P1: "c", S2F1P2: "d", S2F2P1: "d", S2F2P2: "e"
};

const SFP_OPTIONEN = {
  s: {
    titel: "S – Schwere der Verletzung",
    optionen: [
      ["S1", "leichte, üblicherweise reversible Verletzung"],
      ["S2", "schwere, üblicherweise irreversible Verletzung oder Tod"]
    ]
  },
  f: {
    titel: "F – Häufigkeit und/oder Dauer der Exposition",
    optionen: [
      ["F1", "selten bis weniger häufig und/oder kurze Dauer"],
      ["F2", "häufig bis dauernd und/oder lange Dauer"]
    ]
  },
  p: {
    titel: "P – Möglichkeit zur Vermeidung",
    optionen: [
      ["P1", "möglich unter bestimmten Bedingungen"],
      ["P2", "kaum möglich"]
    ]
  }
};

const LEBENSPHASEN = [
  "Transport",
  "Montage/Inbetriebnahme",
  "Betrieb",
  "Einrichten",
  "Reinigung",
  "Wartung/Instandhaltung",
  "Störungsbeseitigung",
  "Außerbetriebnahme"
];

const MASSNAHMEN_ARTEN = [
  { wert: "konstruktiv", label: "1. Inhärent sichere Konstruktion" },
  { wert: "technisch", label: "2. Technische Schutzmaßnahme" },
  { wert: "benutzerinfo", label: "3. Benutzerinformation" }
];

// Felder der EU-Konformitätserklärung (Verordnung (EU) 2023/1230, Anhang V)
const KONFORMITAET_FELDER = [
  "herstellerAnschrift", "bevollmaechtigter", "dokumentation",
  "handelsname", "maschinenFunktion", "weitereRechtsakte", "normen",
  "notifizierteStelle", "ort", "datum", "unterzeichner", "unterzeichnerFunktion"
];

/* ---------- Zustand ---------- */

// sammlung: alle Risikobeurteilungen. analyse: die geöffnete. daten: deren Inhalt (oder null).
let sammlung = sammlungLaden();
let analyse = sammlung.analysen.find((a) => a.id === sammlung.aktiveId) || null;
let daten = analyse ? analyse.daten : null;
let aktiveId = daten && daten.gefaehrdungen.length ? daten.gefaehrdungen[0].id : null;
let aktiverReiter = "dashboard";

/* ---------- Hilfsfunktionen ---------- */

function esc(wert) {
  return String(wert ?? "").replace(/[&<>"']/g, (z) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[z]);
}

function heuteIso() {
  const d = new Date();
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}

function datumDeutsch(iso) {
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return t ? `${t[3]}.${t[2]}.${t[1]}` : (iso || "");
}

function neueId(praefix = "g") {
  return praefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Zeitpunkt in Ortszeit, z. B. „18.12.2026, 14:05 Uhr“
function zeitDeutsch(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const zwei = (n) => String(n).padStart(2, "0");
  return `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.${d.getFullYear()}, ${zwei(d.getHours())}:${zwei(d.getMinutes())} Uhr`;
}

function berechnePlr(s, f, p) {
  return PLR_TABELLE[s + f + p] || "";
}

// Vergleicht das Risiko vor und nach den Maßnahmen.
function vergleichHtml(vorher, nachher) {
  if (!vorher || !nachher) return "";
  const stufe = (plr) => "abcde".indexOf(plr);
  if (stufe(nachher) < stufe(vorher)) {
    return `<span class="vergleich gesenkt">Risiko gesenkt: PLr ${vorher} → PLr ${nachher}</span>`;
  }
  if (stufe(nachher) === stufe(vorher)) {
    return `<span class="vergleich gleich">Risiko nicht gesenkt: weiterhin PLr ${vorher}</span>`;
  }
  return `<span class="vergleich hoeher">Achtung: Risiko nach Maßnahmen höher (PLr ${vorher} → PLr ${nachher})</span>`;
}

function gruppenLabel(schluessel) {
  return KATALOG[schluessel] ? KATALOG[schluessel].kurz : "";
}

function artLabel(wert) {
  const art = MASSNAHMEN_ARTEN.find((a) => a.wert === wert);
  return art ? art.label : "";
}

let meldungTimer = null;
function meldung(text) {
  const el = document.getElementById("meldung");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(meldungTimer);
  meldungTimer = setTimeout(() => { el.hidden = true; }, 2500);
}

/* ---------- Daten laden, prüfen, speichern ---------- */

function leereDaten() {
  return {
    version: 1,
    maschine: {
      name: "", typ: "", hersteller: "", seriennummer: "", bearbeiter: "",
      datum: heuteIso(), verwendung: "", fehlanwendung: "",
      grenzen: { verwendung: "", raum: "", zeit: "" }
    },
    konformitaet: leereKonformitaet(),
    gefaehrdungen: []
  };
}

function leereKonformitaet() {
  const k = {};
  KONFORMITAET_FELDER.forEach((feld) => { k[feld] = ""; });
  return k;
}

function neueGefaehrdung() {
  return {
    id: neueId(), gruppe: "", gefaehrdung: "", lebensphase: "",
    gefahrenstelle: "", situation: "", s: "", f: "", p: "", plr: "",
    massnahmen: [], nachMassnahmen: { s: "", f: "", p: "", plr: "" },
    restrisikoAkzeptabel: false, begruendung: "", status: "offen"
  };
}

// Prüft importierte oder gespeicherte Daten und bringt sie in die richtige Form.
function normalisieren(roh) {
  const istObjekt = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  if (!istObjekt(roh) || !istObjekt(roh.maschine) || !Array.isArray(roh.gefaehrdungen)) {
    throw new Error("Ungültiges Format");
  }
  const text = (v) => (typeof v === "string" ? v : "");
  const auswahl = (v, erlaubt) => (erlaubt.includes(v) ? v : "");
  const m = roh.maschine;
  const g = istObjekt(m.grenzen) ? m.grenzen : {};
  const vergebeneIds = new Set();

  return {
    version: 1,
    maschine: {
      name: text(m.name), typ: text(m.typ), hersteller: text(m.hersteller),
      seriennummer: text(m.seriennummer), bearbeiter: text(m.bearbeiter),
      datum: text(m.datum), verwendung: text(m.verwendung),
      fehlanwendung: text(m.fehlanwendung),
      grenzen: { verwendung: text(g.verwendung), raum: text(g.raum), zeit: text(g.zeit) }
    },
    konformitaet: (() => {
      const quelle = istObjekt(roh.konformitaet) ? roh.konformitaet : {};
      const k = {};
      KONFORMITAET_FELDER.forEach((feld) => { k[feld] = text(quelle[feld]); });
      return k;
    })(),
    gefaehrdungen: roh.gefaehrdungen.filter(istObjekt).map((x) => {
      let id = text(x.id);
      if (!id || vergebeneIds.has(id)) id = neueId();
      vergebeneIds.add(id);
      const s = auswahl(x.s, ["S1", "S2"]);
      const f = auswahl(x.f, ["F1", "F2"]);
      const p = auswahl(x.p, ["P1", "P2"]);
      return {
        id,
        gruppe: KATALOG[x.gruppe] ? x.gruppe : "",
        gefaehrdung: text(x.gefaehrdung),
        lebensphase: text(x.lebensphase),
        gefahrenstelle: text(x.gefahrenstelle),
        situation: text(x.situation),
        s, f, p,
        plr: berechnePlr(s, f, p),
        massnahmen: (Array.isArray(x.massnahmen) ? x.massnahmen : [])
          .filter(istObjekt)
          .map((mm) => ({
            art: auswahl(mm.art, MASSNAHMEN_ARTEN.map((a) => a.wert)) || "technisch",
            beschreibung: text(mm.beschreibung)
          })),
        nachMassnahmen: (() => {
          const n = istObjekt(x.nachMassnahmen) ? x.nachMassnahmen : {};
          const ns = auswahl(n.s, ["S1", "S2"]);
          const nf = auswahl(n.f, ["F1", "F2"]);
          const np = auswahl(n.p, ["P1", "P2"]);
          return { s: ns, f: nf, p: np, plr: berechnePlr(ns, nf, np) };
        })(),
        restrisikoAkzeptabel: x.restrisikoAkzeptabel === true,
        begruendung: text(x.begruendung),
        status: x.status === "erledigt" ? "erledigt" : "offen"
      };
    })
  };
}

/* ---------- Sammlung mehrerer Risikobeurteilungen ---------- */

function leereSammlung() {
  return { version: 2, aktiveId: null, analysen: [] };
}

// Eine Risikobeurteilung = Verwaltungsangaben + Inhalt (daten, im Format einer Export-Datei)
function neueAnalyse(inhalt) {
  const jetzt = new Date().toISOString();
  return { id: neueId("a"), erstellt: jetzt, geaendert: jetzt, daten: inhalt || leereDaten() };
}

// Prüft eine gespeicherte oder importierte Sammlung. Fehlerhafte Einträge werden übersprungen.
function sammlungNormalisieren(roh) {
  if (!roh || typeof roh !== "object" || !Array.isArray(roh.analysen)) throw new Error("Ungültiges Format");
  const ids = new Set();
  const analysen = [];
  roh.analysen.forEach((x) => {
    try {
      const inhalt = normalisieren(x && x.daten);
      let id = x && typeof x.id === "string" && x.id ? x.id : neueId("a");
      if (ids.has(id)) id = neueId("a");
      ids.add(id);
      const jetzt = new Date().toISOString();
      analysen.push({
        id,
        erstellt: typeof x.erstellt === "string" ? x.erstellt : jetzt,
        geaendert: typeof x.geaendert === "string" ? x.geaendert : jetzt,
        daten: inhalt
      });
    } catch (fehler) {
      console.warn("Eine Risikobeurteilung wurde übersprungen.", fehler);
    }
  });
  const aktiveId = analysen.some((a) => a.id === roh.aktiveId) ? roh.aktiveId : null;
  return { version: 2, aktiveId, analysen };
}

function sammlungLaden() {
  const gespeichert = localStorage.getItem(SPEICHER_SCHLUESSEL);
  if (gespeichert) {
    try {
      return sammlungNormalisieren(JSON.parse(gespeichert));
    } catch (fehler) {
      // Nichts überschreiben: die unlesbaren Daten bleiben unter einem eigenen Schlüssel erhalten.
      console.warn("Gespeicherte Daten konnten nicht gelesen werden. Sicherung angelegt.", fehler);
      try { localStorage.setItem(SPEICHER_SCHLUESSEL + "-sicherung-" + Date.now(), gespeichert); } catch (f) { /* voll */ }
    }
  }
  // Umzug: Daten aus der früheren Version (nur eine Risikobeurteilung) übernehmen
  try {
    const alt = localStorage.getItem(SPEICHER_SCHLUESSEL_ALT);
    if (alt) {
      const a = neueAnalyse(normalisieren(JSON.parse(alt)));
      return { version: 2, aktiveId: a.id, analysen: [a] };
    }
  } catch (fehler) {
    console.warn("Daten der früheren Version konnten nicht übernommen werden.", fehler);
  }
  return leereSammlung();
}

// Speichert die ganze Sammlung, ohne den Änderungszeitpunkt zu setzen.
function sammlungSpeichern() {
  try {
    localStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(sammlung));
  } catch (fehler) {
    meldung("Speichern im Browser nicht möglich. Bitte exportieren.");
  }
}

// Speichert nach einer Änderung an der geöffneten Risikobeurteilung.
function speichern() {
  if (analyse) analyse.geaendert = new Date().toISOString();
  sammlungSpeichern();
}

function analyseName(d) {
  return (d.maschine.name || "").trim() || "Ohne Namen";
}

function analyseOeffnen(id, reiter = "maschine") {
  const gefunden = sammlung.analysen.find((a) => a.id === id);
  if (!gefunden) return;
  analyse = gefunden;
  daten = gefunden.daten;
  sammlung.aktiveId = id;
  aktiveId = daten.gefaehrdungen.length ? daten.gefaehrdungen[0].id : null;
  sammlungSpeichern();
  allesRendern();
  reiterZeigen(reiter);
}

function analyseSchliessen() {
  analyse = null;
  daten = null;
  aktiveId = null;
  sammlung.aktiveId = null;
}

function analyseHinzufuegen(inhalt) {
  const a = neueAnalyse(inhalt);
  sammlung.analysen.push(a);
  return a;
}

/* ---------- Reiter ---------- */

function reiterZeigen(name) {
  // Ohne geöffnete Risikobeurteilung gibt es nur das Dashboard.
  if (!daten) name = "dashboard";
  aktiverReiter = name;
  document.querySelectorAll("[data-reiter]").forEach((knopf) => {
    const an = knopf.dataset.reiter === name;
    knopf.classList.toggle("aktiv", an);
    knopf.setAttribute("aria-selected", String(an));
    knopf.disabled = !daten && knopf.dataset.reiter !== "dashboard";
    if (an && knopf.scrollIntoView) knopf.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  document.querySelectorAll(".bereich").forEach((bereich) => {
    bereich.hidden = bereich.id !== "reiter-" + name;
  });
  kopfRendern();
  if (name === "dashboard") dashboardRendern();
  if (name === "gefaehrdungen") { renderListe(); renderFormular(); }
  if (name === "konformitaet") konformitaetStatusRendern();
  if (name === "bericht") berichtRendern();
}

/* ---------- Kopfzeile ---------- */

function kopfRendern() {
  document.getElementById("aktive-analyse").textContent = daten
    ? "Geöffnet: " + analyseName(daten)
    : "Keine Risikobeurteilung geöffnet";
  document.getElementById("btn-export").disabled = !daten;
}

/* ---------- Dashboard ---------- */

// Ein gestapelter Balken: Anteil der Gefährdungen je PLr-Stufe.
function verteilungsBalken(titel, zaehlung, summe) {
  if (!summe) return "";
  const segmente = zaehlung.filter((z) => z.anzahl).map((z) => {
    const name = z.plr ? "PLr " + z.plr : "ohne Bewertung";
    const breit = z.anzahl / summe >= 0.08;
    return `<span class="segment plr-${z.plr || "leer"}" style="flex-grow:${z.anzahl}"
      title="${esc(titel)}: ${name} – ${z.anzahl} Gefährdung(en)">${breit ? esc(z.plr || "–") : ""}</span>`;
  }).join("");
  return `<div class="verteilung-zeile">
    <span class="verteilung-titel">${esc(titel)}</span>
    <div class="verteilung-balken" role="img" aria-label="${esc(titel)}: ${zaehlung.map((z) => `${z.plr ? "PLr " + z.plr : "ohne Bewertung"} ${z.anzahl}`).join(", ")}">${segmente}</div>
  </div>`;
}

function dashboardRendern() {
  const alle = sammlung.analysen;
  const gs = alle.flatMap((a) => a.daten.gefaehrdungen);
  const offen = gs.filter((g) => g.status !== "erledigt").length;
  const nichtAkzeptabel = gs.filter((g) => !g.restrisikoAkzeptabel).length;
  const bereit = alle.filter((a) => !pruefpunkte(a.daten).length).length;

  const kachel = (titel, wert, art) =>
    `<div class="kachel${art ? " " + art : ""}"><span class="kachel-wert">${wert}</span><span class="kachel-titel">${esc(titel)}</span></div>`;
  document.getElementById("dash-kennzahlen").innerHTML =
    kachel("Risikobeurteilungen", alle.length) +
    kachel("Gefährdungen", gs.length) +
    kachel("Gefährdungen offen", offen, offen ? "warnung" : "") +
    kachel("Restrisiko nicht akzeptabel", nichtAkzeptabel, nichtAkzeptabel ? "warnung" : "") +
    kachel("Bereit zur Unterschrift", `${bereit} <small>von ${alle.length}</small>`, alle.length && bereit === alle.length ? "ok" : "");

  // PLr-Verteilung vor und nach Maßnahmen über alle Risikobeurteilungen
  const zaehlen = (plrVon) => [...["a", "b", "c", "d", "e"].map((plr) => ({ plr, anzahl: gs.filter((g) => plrVon(g) === plr).length })),
    { plr: "", anzahl: gs.filter((g) => !plrVon(g)).length }];
  const vor = zaehlen((g) => g.plr);
  const nach = zaehlen((g) => g.nachMassnahmen.plr);
  const verteilung = document.getElementById("dash-verteilung");
  verteilung.hidden = !gs.length;
  if (gs.length) {
    verteilung.innerHTML = `<h3>PLr-Verteilung aller Gefährdungen</h3>
      ${verteilungsBalken("vor Maßnahmen", vor, gs.length)}
      ${verteilungsBalken("nach Maßnahmen", nach, gs.length)}
      <table class="verteilung-tabelle">
        <tr><th></th>${vor.map((z) => `<th>${z.plr ? plrMarke(z.plr) : '<span class="plr plr-leer">ohne</span>'}</th>`).join("")}</tr>
        <tr><th>vor</th>${vor.map((z) => `<td>${z.anzahl}</td>`).join("")}</tr>
        <tr><th>nach</th>${nach.map((z) => `<td>${z.anzahl}</td>`).join("")}</tr>
      </table>`;
  }

  // Karten, neueste Änderung zuerst, gefiltert über das Suchfeld
  const suche = document.getElementById("dash-suche").value.trim().toLowerCase();
  const treffer = alle
    .filter((a) => {
      const m = a.daten.maschine;
      return !suche || [m.name, m.typ, m.hersteller, m.seriennummer].join(" ").toLowerCase().includes(suche);
    })
    .sort((x, y) => (y.geaendert || "").localeCompare(x.geaendert || ""));

  const karten = document.getElementById("dash-karten");
  if (!alle.length) {
    karten.innerHTML = `<div class="platzhalter"><p><strong>Noch keine Risikobeurteilung vorhanden.</strong></p>
      <p>Lege mit „+ Neue Risikobeurteilung“ die erste an oder importiere eine Datei.</p></div>`;
  } else if (!treffer.length) {
    karten.innerHTML = '<div class="platzhalter"><p>Keine Risikobeurteilung passt zur Suche.</p></div>';
  } else {
    karten.innerHTML = treffer.map(analyseKarte).join("");
  }
}

function analyseKarte(a) {
  const d = a.daten;
  const m = d.maschine;
  const gs = d.gefaehrdungen;
  const punkte = pruefpunkte(d);
  const offen = gs.filter((g) => g.status !== "erledigt").length;
  const hoechste = (liste) => liste.filter(Boolean).sort().pop() || "";
  const geoeffnet = a.id === sammlung.aktiveId;
  const status = punkte.length
    ? `<span class="ampel warnung" title="${esc(punkte.join(" "))}">● In Bearbeitung</span>`
    : '<span class="ampel ok">✓ Bereit zur Unterschrift</span>';
  return `<article class="analyse-karte${geoeffnet ? " geoeffnet" : ""}" data-analyse="${esc(a.id)}">
    <div class="analyse-kopf">
      <h4>${esc(analyseName(d))}</h4>
      ${status}
    </div>
    <p class="analyse-info">${esc([m.typ, m.hersteller, m.seriennummer ? "SN " + m.seriennummer : ""].filter(Boolean).join(" · ") || "Noch keine Maschinendaten")}</p>
    <dl class="analyse-zahlen">
      <div><dt>Gefährdungen</dt><dd>${gs.length}</dd></div>
      <div><dt>offen</dt><dd>${offen}</dd></div>
      <div><dt>höchster PLr vor → nach</dt><dd>${plrMarke(hoechste(gs.map((g) => g.plr)))} → ${plrMarke(hoechste(gs.map((g) => g.nachMassnahmen.plr)))}</dd></div>
    </dl>
    <p class="analyse-zeit">Geändert: ${esc(zeitDeutsch(a.geaendert))}${geoeffnet ? " · <strong>geöffnet</strong>" : ""}</p>
    <div class="analyse-knoepfe">
      <button type="button" class="knopf primaer" data-karte="oeffnen">Öffnen</button>
      <button type="button" class="knopf" data-karte="kopieren">Kopieren</button>
      <button type="button" class="knopf" data-karte="export">Export</button>
      <button type="button" class="knopf gefahr-text" data-karte="loeschen">Löschen</button>
    </div>
  </article>`;
}

function karteKlick(e) {
  const knopf = e.target.closest("[data-karte]");
  if (!knopf) return;
  const id = knopf.closest("[data-analyse]").dataset.analyse;
  const a = sammlung.analysen.find((x) => x.id === id);
  if (!a) return;

  switch (knopf.dataset.karte) {
    case "oeffnen":
      analyseOeffnen(id);
      break;
    case "kopieren": {
      const kopie = normalisieren(JSON.parse(JSON.stringify(a.daten)));
      kopie.maschine.name = analyseName(a.daten) + " (Kopie)";
      analyseHinzufuegen(kopie);
      sammlungSpeichern();
      dashboardRendern();
      meldung("Kopie angelegt.");
      break;
    }
    case "export":
      dateiHerunterladen(a.daten, dateiname(a.daten));
      meldung("Export erstellt.");
      break;
    case "loeschen": {
      if (!confirm(`Risikobeurteilung „${analyseName(a.daten)}“ endgültig löschen?\n\nTipp: Vorher mit „Export“ sichern.`)) return;
      sammlung.analysen = sammlung.analysen.filter((x) => x.id !== id);
      if (analyse && analyse.id === id) analyseSchliessen();
      sammlungSpeichern();
      kopfRendern();
      reiterZeigen("dashboard");
      meldung("Risikobeurteilung gelöscht.");
      break;
    }
  }
}

/* ---------- Reiter 1: Maschine ---------- */

function maschineRendern() {
  document.querySelectorAll("[data-maschine]").forEach((el) => {
    el.value = daten.maschine[el.dataset.maschine] ?? "";
  });
  document.querySelectorAll("[data-grenze]").forEach((el) => {
    el.value = daten.maschine.grenzen[el.dataset.grenze] ?? "";
  });
}

function maschineEingabe(e) {
  const el = e.target;
  if (el.dataset.maschine) {
    daten.maschine[el.dataset.maschine] = el.value;
    speichern();
    if (el.dataset.maschine === "name") kopfRendern();
  } else if (el.dataset.grenze) {
    daten.maschine.grenzen[el.dataset.grenze] = el.value;
    speichern();
  }
}

/* ---------- Reiter 3: Konformitätserklärung ---------- */

function konformitaetRendern() {
  document.querySelectorAll("[data-konf]").forEach((el) => {
    el.value = daten.konformitaet[el.dataset.konf] ?? "";
  });
  konformitaetStatusRendern();
}

function konformitaetEingabe(e) {
  const feld = e.target.dataset.konf;
  if (!feld) return;
  daten.konformitaet[feld] = e.target.value;
  speichern();
}

// Zeigt, ob die Risikobeurteilung schon so weit ist, dass man unterschreiben kann.
function konformitaetStatusRendern() {
  const punkte = pruefpunkte(daten);
  const box = document.getElementById("konf-status");
  if (!punkte.length) {
    box.className = "pruefung ok";
    box.innerHTML = "<strong>Alle Gefährdungen sind erledigt und das Restrisiko ist überall akzeptabel.</strong>";
  } else {
    box.className = "pruefung warnung";
    box.innerHTML = "<strong>Bitte vor dem Unterschreiben klären:</strong><ul>" +
      punkte.map((p) => `<li>${esc(p)}</li>`).join("") + "</ul>";
  }
}

// Liste der Punkte, die vor dem Unterschreiben noch offen sind (leer = bereit).
function pruefpunkte(d) {
  const gs = d.gefaehrdungen;
  const m = d.maschine;
  const punkte = [];
  if (!gs.length) punkte.push("Es sind noch keine Gefährdungen erfasst.");
  const offen = gs.filter((g) => g.status !== "erledigt").length;
  if (offen) punkte.push(`${offen} Gefährdung(en) noch offen.`);
  const ohneNachher = gs.filter((g) => !g.nachMassnahmen.plr).length;
  if (ohneNachher) punkte.push(`${ohneNachher} Gefährdung(en) ohne Risikoeinschätzung nach Maßnahmen.`);
  const nichtAkzeptabel = gs.filter((g) => !g.restrisikoAkzeptabel).length;
  if (nichtAkzeptabel) punkte.push(`${nichtAkzeptabel} Gefährdung(en) mit nicht akzeptablem Restrisiko.`);
  const fehlend = [];
  if (!m.name) fehlend.push("Name der Maschine");
  if (!m.hersteller) fehlend.push("Hersteller");
  if (!m.seriennummer) fehlend.push("Seriennummer");
  if (fehlend.length) punkte.push(`Im Reiter „Maschine“ fehlt: ${fehlend.join(", ")}.`);
  return punkte;
}

/* ---------- Reiter 2: Gefährdungen ---------- */

function aktiveGefaehrdung() {
  return daten.gefaehrdungen.find((g) => g.id === aktiveId) || null;
}

function plrMarke(plr) {
  return plr
    ? `<span class="plr plr-${plr}">PLr ${plr}</span>`
    : `<span class="plr plr-leer">PLr –</span>`;
}

function renderListe() {
  const liste = document.getElementById("gef-liste");
  const offen = daten.gefaehrdungen.filter((g) => g.status === "offen").length;
  document.getElementById("gef-zaehler").textContent =
    `${daten.gefaehrdungen.length} gesamt · ${offen} offen`;

  if (!daten.gefaehrdungen.length) {
    liste.innerHTML = '<li class="leer">Noch keine Gefährdungen erfasst.</li>';
    return;
  }
  liste.innerHTML = daten.gefaehrdungen.map((g, i) => {
    const info = [gruppenLabel(g.gruppe), g.lebensphase, g.gefahrenstelle].filter(Boolean).join(" · ");
    return `<li>
      <button type="button" class="gef-eintrag${g.id === aktiveId ? " aktiv" : ""}" data-id="${esc(g.id)}">
        <span class="nr">${i + 1}</span>
        <span class="gef-text">
          <span class="gef-titel">${esc(g.gefaehrdung || "(ohne Bezeichnung)")}</span>
          <span class="gef-info">${esc(info || "–")}</span>
        </span>
        <span class="gef-marken">
          <span class="plr-paar" title="PLr vor → nach Maßnahmen">${plrMarke(g.plr)}<span class="pfeil">→</span>${plrMarke(g.nachMassnahmen.plr)}</span>
          <span class="status status-${g.status}">${g.status === "erledigt" ? "erledigt" : "offen"}</span>
        </span>
      </button>
    </li>`;
  }).join("");
}

function katalogOptionen(gruppe) {
  if (!KATALOG[gruppe]) return '<option value="">– zuerst Gruppe wählen –</option>';
  return '<option value="">– Gefährdung wählen –</option>' +
    KATALOG[gruppe].eintraege.map((e) => `<option value="${esc(e)}">${esc(e)}</option>`).join("");
}

function lebensphasenOptionen(aktuell) {
  const phasen = LEBENSPHASEN.slice();
  if (aktuell && !phasen.includes(aktuell)) phasen.push(aktuell);
  return '<option value="">– wählen –</option>' +
    phasen.map((p) => `<option value="${esc(p)}"${p === aktuell ? " selected" : ""}>${esc(p)}</option>`).join("");
}

// phase ist "vorher" oder "nachher" (vor bzw. nach den Schutzmaßnahmen)
function sfpGruppe(schluessel, wert, phase) {
  const def = SFP_OPTIONEN[schluessel];
  const attribut = phase === "nachher" ? "data-nachher" : "data-feld";
  return `<fieldset class="sfp">
    <legend>${esc(def.titel)}</legend>
    ${def.optionen.map(([w, t]) => `
      <label class="sfp-option">
        <input type="radio" name="sfp-${phase}-${schluessel}" value="${w}" ${attribut}="${schluessel}"${wert === w ? " checked" : ""}>
        <span class="sfp-code">${w}</span>
        <span class="sfp-text">${esc(t)}</span>
      </label>`).join("")}
  </fieldset>`;
}

function plrErgebnis(plr, label, zusatz) {
  return `<span class="plr-label">${esc(label || "Erforderlicher Performance Level")}</span>
    <span class="plr-gross plr-${plr || "leer"}">${plr ? "PLr " + plr : "–"}</span>
    <span class="plr-hinweis">${plr ? "nach Risikograph EN ISO 13849-1" : "S, F und P wählen"}</span>
    ${zusatz || ""}`;
}

function plrErgebnisNachher(g) {
  return plrErgebnis(g.nachMassnahmen.plr, "Risiko nach Maßnahmen",
    vergleichHtml(g.plr, g.nachMassnahmen.plr));
}

function massnahmenHtml(g) {
  if (!g.massnahmen.length) return '<p class="leer-hinweis">Noch keine Maßnahmen erfasst.</p>';
  return g.massnahmen.map((m, i) => `
    <div class="massnahme" data-index="${i}">
      <select data-mfeld="art" aria-label="Art der Maßnahme">
        ${MASSNAHMEN_ARTEN.map((a) => `<option value="${a.wert}"${a.wert === m.art ? " selected" : ""}>${esc(a.label)}</option>`).join("")}
      </select>
      <textarea data-mfeld="beschreibung" rows="2" placeholder="Beschreibung der Maßnahme" aria-label="Beschreibung der Maßnahme">${esc(m.beschreibung)}</textarea>
      <button type="button" class="knopf klein gefahr-text" data-aktion="massnahme-entfernen">Entfernen</button>
    </div>`).join("");
}

function renderFormular() {
  const box = document.getElementById("gef-formular");
  const g = aktiveGefaehrdung();
  if (!g) {
    box.innerHTML = '<div class="platzhalter"><p>Wähle links eine Gefährdung aus oder lege mit „+ Neu“ eine neue an.</p></div>';
    return;
  }
  const nr = daten.gefaehrdungen.indexOf(g) + 1;
  box.innerHTML = `
    <div class="formular-kopf">
      <h2>Gefährdung ${nr}</h2>
      <div class="formular-knoepfe">
        <button type="button" class="knopf zur-liste" data-aktion="zur-liste">↑ Zur Liste</button>
        <button type="button" class="knopf gefahr-text" data-aktion="gef-loeschen">Gefährdung löschen</button>
      </div>
    </div>

    <section class="karte katalog-karte">
      <h3>Gefährdungskatalog <span class="quelle">EN ISO 12100, Anhang B</span></h3>
      <div class="zeile zwei">
        <label>Gruppe
          <select data-feld="gruppe">
            <option value="">– Gruppe wählen –</option>
            ${Object.entries(KATALOG).map(([k, v]) => `<option value="${k}"${g.gruppe === k ? " selected" : ""}>${esc(v.label)}</option>`).join("")}
          </select>
        </label>
        <label>Typische Gefährdung übernehmen
          <select id="katalog-eintrag">${katalogOptionen(g.gruppe)}</select>
        </label>
      </div>
    </section>

    <section class="karte">
      <h3>Beschreibung</h3>
      <label>Gefährdung
        <input type="text" data-feld="gefaehrdung" value="${esc(g.gefaehrdung)}" placeholder="z. B. Quetschen">
      </label>
      <div class="zeile zwei">
        <label>Lebensphase
          <select data-feld="lebensphase">${lebensphasenOptionen(g.lebensphase)}</select>
        </label>
        <label>Gefahrenstelle
          <input type="text" data-feld="gefahrenstelle" value="${esc(g.gefahrenstelle)}" placeholder="z. B. Schließkante der Schutztür">
        </label>
      </div>
      <label>Gefährdungssituation
        <textarea data-feld="situation" rows="3" placeholder="Wer ist wann und wie der Gefährdung ausgesetzt?">${esc(g.situation)}</textarea>
      </label>
    </section>

    <section class="karte">
      <h3><span class="schritt">1</span>Risikoeinschätzung vor Maßnahmen <span class="quelle">Risikograph EN ISO 13849-1</span></h3>
      <div class="risikograph">
        <div class="sfp-spalte">
          ${sfpGruppe("s", g.s, "vorher")}
          ${sfpGruppe("f", g.f, "vorher")}
          ${sfpGruppe("p", g.p, "vorher")}
        </div>
        <div class="plr-ergebnis" id="plr-ergebnis">${plrErgebnis(g.plr)}</div>
      </div>
    </section>

    <section class="karte">
      <h3><span class="schritt">2</span>Schutzmaßnahmen <span class="quelle">3-Stufen-Methode</span></h3>
      <div id="massnahmen">${massnahmenHtml(g)}</div>
      <button type="button" class="knopf" data-aktion="massnahme-hinzu">+ Maßnahme hinzufügen</button>
    </section>

    <section class="karte nachher-karte">
      <h3><span class="schritt">3</span>Risikoeinschätzung nach Maßnahmen <span class="quelle">Risikograph EN ISO 13849-1</span></h3>
      <div class="risikograph">
        <div class="sfp-spalte">
          ${sfpGruppe("s", g.nachMassnahmen.s, "nachher")}
          ${sfpGruppe("f", g.nachMassnahmen.f, "nachher")}
          ${sfpGruppe("p", g.nachMassnahmen.p, "nachher")}
        </div>
        <div class="plr-ergebnis" id="plr-ergebnis-nachher">${plrErgebnisNachher(g)}</div>
      </div>
    </section>

    <section class="karte">
      <h3>Restrisiko und Status</h3>
      <div class="zeile zwei">
        <label>Restrisiko akzeptabel?
          <select data-feld="restrisikoAkzeptabel">
            <option value="nein"${g.restrisikoAkzeptabel ? "" : " selected"}>Nein</option>
            <option value="ja"${g.restrisikoAkzeptabel ? " selected" : ""}>Ja</option>
          </select>
        </label>
        <label>Status
          <select data-feld="status">
            <option value="offen"${g.status === "offen" ? " selected" : ""}>Offen</option>
            <option value="erledigt"${g.status === "erledigt" ? " selected" : ""}>Erledigt</option>
          </select>
        </label>
      </div>
      <label>Begründung
        <textarea data-feld="begruendung" rows="2" placeholder="Warum ist das Restrisiko (nicht) akzeptabel?">${esc(g.begruendung)}</textarea>
      </label>
    </section>`;
}

function aenderung() {
  speichern();
  renderListe();
}

function formularEingabe(e) {
  const g = aktiveGefaehrdung();
  if (!g) return;
  const el = e.target;

  // Auswahl aus dem Katalog übernehmen
  if (el.id === "katalog-eintrag") {
    if (e.type !== "change" || !el.value) return;
    g.gefaehrdung = el.value;
    const feld = document.querySelector('#gef-formular [data-feld="gefaehrdung"]');
    feld.value = el.value;
    el.value = "";
    aenderung();
    meldung("Gefährdung aus dem Katalog übernommen.");
    return;
  }

  const feld = el.dataset.feld;
  if (feld) {
    if (feld === "restrisikoAkzeptabel") {
      g.restrisikoAkzeptabel = el.value === "ja";
    } else {
      g[feld] = el.value;
    }
    if (feld === "s" || feld === "f" || feld === "p") {
      g.plr = berechnePlr(g.s, g.f, g.p);
      document.getElementById("plr-ergebnis").innerHTML = plrErgebnis(g.plr);
      document.getElementById("plr-ergebnis-nachher").innerHTML = plrErgebnisNachher(g);
    }
    if (feld === "gruppe" && e.type === "change") {
      document.getElementById("katalog-eintrag").innerHTML = katalogOptionen(g.gruppe);
    }
    aenderung();
    return;
  }

  // Risikograph nach den Maßnahmen
  const nachher = el.dataset.nachher;
  if (nachher) {
    const n = g.nachMassnahmen;
    n[nachher] = el.value;
    n.plr = berechnePlr(n.s, n.f, n.p);
    document.getElementById("plr-ergebnis-nachher").innerHTML = plrErgebnisNachher(g);
    aenderung();
    return;
  }

  const mfeld = el.dataset.mfeld;
  if (mfeld) {
    const index = Number(el.closest(".massnahme").dataset.index);
    if (g.massnahmen[index]) {
      g.massnahmen[index][mfeld] = el.value;
      speichern();
    }
  }
}

function formularKlick(e) {
  const knopf = e.target.closest("[data-aktion]");
  if (!knopf) return;
  const g = aktiveGefaehrdung();
  if (!g) return;

  switch (knopf.dataset.aktion) {
    case "zur-liste": {
      document.querySelector(".liste").scrollIntoView({ behavior: "smooth", block: "start" });
      break;
    }
    case "massnahme-hinzu": {
      g.massnahmen.push({ art: "technisch", beschreibung: "" });
      speichern();
      const box = document.getElementById("massnahmen");
      box.innerHTML = massnahmenHtml(g);
      const felder = box.querySelectorAll("textarea");
      felder[felder.length - 1].focus();
      break;
    }
    case "massnahme-entfernen": {
      const index = Number(knopf.closest(".massnahme").dataset.index);
      g.massnahmen.splice(index, 1);
      speichern();
      document.getElementById("massnahmen").innerHTML = massnahmenHtml(g);
      break;
    }
    case "gef-loeschen": {
      const name = g.gefaehrdung || "ohne Bezeichnung";
      if (!confirm(`Gefährdung „${name}“ wirklich löschen?`)) return;
      daten.gefaehrdungen = daten.gefaehrdungen.filter((x) => x !== g);
      aktiveId = null;
      speichern();
      renderListe();
      renderFormular();
      meldung("Gefährdung gelöscht.");
      break;
    }
  }
}

function gefaehrdungAnlegen() {
  const g = neueGefaehrdung();
  daten.gefaehrdungen.push(g);
  aktiveId = g.id;
  speichern();
  renderListe();
  renderFormular();
  document.querySelector('#gef-formular [data-feld="gruppe"]').focus();
}

/* ---------- Reiter 3: Bericht ---------- */

function zelle(text) {
  return text ? `<span class="umbruch">${esc(text)}</span>` : "–";
}

function berichtRendern() {
  if (!daten) return;
  const m = daten.maschine;
  const gs = daten.gefaehrdungen;
  const anzahl = (bedingung) => gs.filter(bedingung).length;

  const uebersichtZeile = (titel, plrVon) => `<tr><th>${titel}</th>` +
    ["a", "b", "c", "d", "e"].map((plr) =>
      `<td>${plrMarke(plr)}<strong>${anzahl((g) => plrVon(g) === plr)}</strong></td>`).join("") +
    `<td>ohne Bewertung<strong>${anzahl((g) => !plrVon(g))}</strong></td></tr>`;
  const sfpZelle = (r) => `${esc(r.s || "–")} ${esc(r.f || "–")} ${esc(r.p || "–")}<br>${plrMarke(r.plr)}`;

  const zeilen = gs.length ? gs.map((g, i) => `
    <tr>
      <td class="mitte">${i + 1}</td>
      <td><strong>${esc(g.gefaehrdung || "–")}</strong>${g.gruppe ? `<div class="klein">${esc(gruppenLabel(g.gruppe))}</div>` : ""}</td>
      <td>${esc(g.lebensphase || "–").replace(/\//g, "/<wbr>")}</td>
      <td>${zelle(g.gefahrenstelle)}${g.situation ? `<div class="klein umbruch">${esc(g.situation)}</div>` : ""}</td>
      <td class="mitte sfp-zelle">${sfpZelle(g)}</td>
      <td>${g.massnahmen.length ? `<ul class="massnahmen-liste">${g.massnahmen.map((mm) =>
        `<li><span class="klein">${esc(artLabel(mm.art))}</span><br><span class="umbruch">${esc(mm.beschreibung || "–")}</span></li>`).join("")}</ul>` : "–"}</td>
      <td class="mitte sfp-zelle">${sfpZelle(g.nachMassnahmen)}</td>
      <td>${g.restrisikoAkzeptabel ? "Ja" : "Nein"}${g.begruendung ? `<div class="klein umbruch">${esc(g.begruendung)}</div>` : ""}</td>
      <td><span class="status status-${g.status}">${g.status === "erledigt" ? "erledigt" : "offen"}</span></td>
    </tr>`).join("") : '<tr><td colspan="9" class="mitte">Keine Gefährdungen erfasst.</td></tr>';

  document.getElementById("bericht").innerHTML = `
    <div class="bericht-deckblatt">
      <p class="bericht-art">Risikobeurteilung</p>
      <h1>${esc(m.name || "Maschine ohne Namen")}</h1>
      <p class="bericht-grundlage">gemäß Maschinenverordnung (EU) 2023/1230 · Vorgehen nach EN ISO 12100 · PLr nach EN ISO 13849-1</p>

      <h2>1. Maschine</h2>
      <table class="daten-tabelle">
        <tr><th>Name</th><td>${zelle(m.name)}</td><th>Typ</th><td>${zelle(m.typ)}</td></tr>
        <tr><th>Hersteller</th><td>${zelle(m.hersteller)}</td><th>Seriennummer</th><td>${zelle(m.seriennummer)}</td></tr>
        <tr><th>Bearbeiter</th><td>${zelle(m.bearbeiter)}</td><th>Datum</th><td>${esc(datumDeutsch(m.datum) || "–")}</td></tr>
      </table>

      <h2>2. Verwendung und Grenzen</h2>
      <table class="daten-tabelle">
        <tr><th>Bestimmungsgemäße Verwendung</th><td>${zelle(m.verwendung)}</td></tr>
        <tr><th>Vorhersehbare Fehlanwendung</th><td>${zelle(m.fehlanwendung)}</td></tr>
        <tr><th>Verwendungsgrenzen</th><td>${zelle(m.grenzen.verwendung)}</td></tr>
        <tr><th>Räumliche Grenzen</th><td>${zelle(m.grenzen.raum)}</td></tr>
        <tr><th>Zeitliche Grenzen</th><td>${zelle(m.grenzen.zeit)}</td></tr>
      </table>

      <h2>3. Übersicht</h2>
      <table class="uebersicht-tabelle">
        <tr>
          <td>Gefährdungen<strong>${gs.length}</strong></td>
          <td>offen<strong>${anzahl((g) => g.status === "offen")}</strong></td>
          <td>erledigt<strong>${anzahl((g) => g.status === "erledigt")}</strong></td>
          <td>Restrisiko nicht akzeptabel<strong>${anzahl((g) => !g.restrisikoAkzeptabel)}</strong></td>
        </tr>
      </table>
      <table class="uebersicht-tabelle plr-uebersicht">
        ${uebersichtZeile("vor Maßnahmen", (g) => g.plr)}
        ${uebersichtZeile("nach Maßnahmen", (g) => g.nachMassnahmen.plr)}
      </table>
    </div>

    <div class="bericht-teil">
      <h2>4. Gefährdungen, Risikoeinschätzung und Schutzmaßnahmen</h2>
      <p class="wisch-hinweis">← Tabelle seitlich wischen →</p>
      <div class="tabelle-wischen">
      <table class="gef-tabelle">
        <thead>
          <tr>
            <th>Nr.</th><th>Gefährdung</th><th>Lebens&shy;phase</th><th>Gefahrenstelle / Situation</th>
            <th>Risiko vor Maßnahmen</th><th>Schutzmaßnahmen</th><th>Risiko nach Maßnahmen</th>
            <th>Restrisiko akzeptabel</th><th>Status</th>
          </tr>
        </thead>
        <tbody>${zeilen}</tbody>
      </table>
      </div>
    </div>

    <div class="bericht-teil freigabe">
      <h2>5. Freigabe</h2>
      <table class="unterschrift-tabelle">
        <tr><th></th><th>Name</th><th>Datum</th><th>Unterschrift</th></tr>
        <tr><th>Erstellt</th><td>${esc(m.bearbeiter)}</td><td>${esc(datumDeutsch(m.datum))}</td><td></td></tr>
        <tr><th>Geprüft</th><td></td><td></td><td></td></tr>
      </table>
      <p class="hinweis">Hinweis: Diese Risikobeurteilung wurde mit einem Hilfsmittel erstellt. Es ersetzt weder
        die Fachkenntnis der beteiligten Personen noch die Verantwortung des Herstellers für die
        Sicherheit der Maschine und die Vollständigkeit der Beurteilung.</p>
    </div>

    ${konformitaetHtml()}`;
}

// EU-Konformitätserklärung nach Verordnung (EU) 2023/1230, Anhang V
function konformitaetHtml() {
  const m = daten.maschine;
  const k = daten.konformitaet;
  const oderEntfaellt = (wert) => (wert ? `<span class="umbruch">${esc(wert)}</span>` : "entfällt");
  const herstellerText = [m.hersteller, k.herstellerAnschrift].filter(Boolean).join("\n");

  return `<div class="bericht-teil konformitaet">
    <h2>6. EU-Konformitätserklärung</h2>
    <div class="konf-dokument">
      <p class="konf-titel">EU-Konformitätserklärung</p>
      <p class="konf-untertitel">gemäß Verordnung (EU) 2023/1230 über Maschinen, Anhang V</p>

      <table class="daten-tabelle konf-tabelle">
        <tr><th>1. Hersteller</th><td>${zelle(herstellerText)}</td></tr>
        <tr><th>2. Bevollmächtigter</th><td>${oderEntfaellt(k.bevollmaechtigter)}</td></tr>
        <tr><th>3. Zusammenstellung der technischen Unterlagen</th><td>${zelle(k.dokumentation)}</td></tr>
        <tr><th>4. Beschreibung und Identifizierung der Maschine</th><td>
          <table class="konf-innen">
            <tr><td>Bezeichnung</td><td>${zelle(m.name)}</td></tr>
            <tr><td>Handelsbezeichnung</td><td>${zelle(k.handelsname)}</td></tr>
            <tr><td>Typ / Modell</td><td>${zelle(m.typ)}</td></tr>
            <tr><td>Seriennummer</td><td>${zelle(m.seriennummer)}</td></tr>
            <tr><td>Funktion</td><td>${zelle(k.maschinenFunktion)}</td></tr>
          </table>
        </td></tr>
      </table>

      <p class="konf-erklaerung">Der Hersteller erklärt hiermit, dass die oben beschriebene Maschine
        allen einschlägigen Bestimmungen der <strong>Verordnung (EU) 2023/1230</strong> entspricht.</p>
      ${k.weitereRechtsakte ? `<p class="konf-erklaerung">Die Maschine entspricht außerdem den einschlägigen
        Bestimmungen folgender Rechtsvorschriften der Union:<br><span class="umbruch">${esc(k.weitereRechtsakte)}</span></p>` : ""}

      <table class="daten-tabelle konf-tabelle">
        <tr><th>5. Notifizierte Stelle und Bescheinigung</th><td>${oderEntfaellt(k.notifizierteStelle)}</td></tr>
        <tr><th>6. Angewandte harmonisierte Normen und technische Spezifikationen</th><td>${zelle(k.normen)}</td></tr>
      </table>

      <table class="unterschrift-tabelle konf-unterschrift">
        <tr><th>Ort, Datum</th><th>Name, Funktion</th><th>Unterschrift</th></tr>
        <tr>
          <td>${esc([k.ort, datumDeutsch(k.datum)].filter(Boolean).join(", "))}</td>
          <td>${esc(k.unterzeichner)}${k.unterzeichnerFunktion ? `<br><span class="klein">${esc(k.unterzeichnerFunktion)}</span>` : ""}</td>
          <td></td>
        </tr>
      </table>

      <p class="konf-verantwortung">Die alleinige Verantwortung für die Ausstellung dieser
        Konformitätserklärung trägt der Hersteller.</p>
    </div>
  </div>`;
}

/* ---------- Export, Import, Neu ---------- */

function dateiname(d) {
  const name = (d.maschine.name || "maschine").trim().replace(/[^\wäöüÄÖÜß-]+/g, "_");
  return `risikobeurteilung_${name}_${heuteIso()}.json`;
}

function dateiHerunterladen(inhalt, name) {
  const blob = new Blob([JSON.stringify(inhalt, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Exportiert die geöffnete Risikobeurteilung.
function exportieren() {
  if (!daten) return;
  dateiHerunterladen(daten, dateiname(daten));
  meldung("Export erstellt.");
}

// Sicherung aller Risikobeurteilungen in einer Datei.
function alleExportieren() {
  if (!sammlung.analysen.length) { meldung("Es gibt noch nichts zu exportieren."); return; }
  dateiHerunterladen({ version: 2, analysen: sammlung.analysen }, `risikobeurteilungen_alle_${heuteIso()}.json`);
  meldung(`${sammlung.analysen.length} Risikobeurteilung(en) exportiert.`);
}

// Fügt den Inhalt einer Datei hinzu – vorhandene Daten werden nie ersetzt.
// Gibt die Anzahl der hinzugefügten Risikobeurteilungen zurück.
function importDaten(roh) {
  if (roh && Array.isArray(roh.analysen)) {
    const neu = sammlungNormalisieren(roh).analysen;
    neu.forEach((a) => { sammlung.analysen.push({ ...a, id: neueId("a") }); });
    sammlungSpeichern();
    reiterZeigen("dashboard");
    return neu.length;
  }
  const a = analyseHinzufuegen(normalisieren(roh));
  analyseOeffnen(a.id);
  return 1;
}

function importieren(datei) {
  const eingabe = document.getElementById("import-datei");
  const leser = new FileReader();
  leser.onload = () => {
    try {
      const anzahl = importDaten(JSON.parse(leser.result));
      meldung(anzahl === 1
        ? "Als neue Risikobeurteilung hinzugefügt."
        : `${anzahl} Risikobeurteilungen hinzugefügt.`);
    } catch (fehler) {
      alert("Die Datei konnte nicht importiert werden. Bitte eine JSON-Datei wählen, die mit dieser App exportiert wurde.");
    } finally {
      eingabe.value = "";
    }
  };
  leser.readAsText(datei);
}

// Legt eine weitere Risikobeurteilung an. Bestehende bleiben unverändert.
function analyseAnlegen() {
  const a = analyseHinzufuegen();
  analyseOeffnen(a.id, "maschine");
  document.querySelector('[data-maschine="name"]').focus();
  meldung("Neue Risikobeurteilung angelegt.");
}

function allesRendern() {
  kopfRendern();
  if (daten) {
    maschineRendern();
    konformitaetRendern();
    renderListe();
    renderFormular();
    if (aktiverReiter === "bericht") berichtRendern();
  }
  if (aktiverReiter === "dashboard") dashboardRendern();
}
/* ---------- Start ---------- */

document.querySelectorAll("[data-reiter]").forEach((knopf) => {
  knopf.addEventListener("click", () => reiterZeigen(knopf.dataset.reiter));
});

document.getElementById("reiter-maschine").addEventListener("input", maschineEingabe);
document.getElementById("reiter-konformitaet").addEventListener("input", konformitaetEingabe);

const formular = document.getElementById("gef-formular");
formular.addEventListener("input", formularEingabe);
formular.addEventListener("change", formularEingabe);
formular.addEventListener("click", formularKlick);

document.getElementById("gef-liste").addEventListener("click", (e) => {
  const eintrag = e.target.closest("[data-id]");
  if (!eintrag) return;
  aktiveId = eintrag.dataset.id;
  renderListe();
  renderFormular();
  // Auf schmalen Bildschirmen steht das Formular unter der Liste: dorthin springen.
  if (window.matchMedia("(max-width: 900px)").matches) {
    formular.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.getElementById("btn-neue-gef").addEventListener("click", gefaehrdungAnlegen);
document.getElementById("btn-export").addEventListener("click", exportieren);
document.getElementById("btn-import").addEventListener("click", () => document.getElementById("import-datei").click());
document.getElementById("import-datei").addEventListener("change", (e) => {
  if (e.target.files[0]) importieren(e.target.files[0]);
});
document.getElementById("btn-neu").addEventListener("click", analyseAnlegen);
document.getElementById("btn-neu-dash").addEventListener("click", analyseAnlegen);
document.getElementById("btn-alle-export").addEventListener("click", alleExportieren);
document.getElementById("dash-suche").addEventListener("input", dashboardRendern);
document.getElementById("dash-karten").addEventListener("click", karteKlick);
document.getElementById("btn-drucken").addEventListener("click", () => {
  berichtRendern();
  window.print();
});
window.addEventListener("beforeprint", berichtRendern);

// Übernommene Daten der früheren Version sofort im neuen Format sichern
if (sammlung.analysen.length && !localStorage.getItem(SPEICHER_SCHLUESSEL)) sammlungSpeichern();

allesRendern();
reiterZeigen("dashboard");
