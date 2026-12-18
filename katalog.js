"use strict";

/*
 * Gefährdungskatalog nach EN ISO 12100, Anhang B (Auswahl typischer Gefährdungen).
 * Jede Gruppe hat einen langen Namen (label), einen kurzen Namen (kurz)
 * und eine Liste typischer Gefährdungen (eintraege).
 */
const KATALOG = {
  mechanisch: {
    label: "Mechanische Gefährdungen",
    kurz: "Mechanisch",
    eintraege: [
      "Quetschen",
      "Scheren",
      "Schneiden oder Abschneiden",
      "Erfassen, Einziehen oder Fangen",
      "Stoß",
      "Stechen oder Durchstechen",
      "Reiben oder Abschürfen",
      "Herausschleudern von Teilen",
      "Herabfallende Gegenstände",
      "Ausrutschen, Stolpern oder Stürzen"
    ]
  },
  elektrisch: {
    label: "Elektrische Gefährdungen",
    kurz: "Elektrisch",
    eintraege: [
      "Direktes Berühren aktiver Teile",
      "Indirektes Berühren (Teile, die im Fehlerfall unter Spannung stehen)",
      "Lichtbogen",
      "Elektrostatische Aufladung",
      "Annäherung an Teile unter Hochspannung",
      "Brand durch Kurzschluss oder Überlast"
    ]
  },
  thermisch: {
    label: "Thermische Gefährdungen",
    kurz: "Thermisch",
    eintraege: [
      "Verbrennung durch heiße Oberflächen",
      "Verbrühung durch heiße Flüssigkeiten oder Dampf",
      "Erfrierung durch kalte Oberflächen",
      "Gesundheitsschäden durch Strahlungswärme",
      "Verbrennung durch Flammen oder Explosion"
    ]
  },
  laerm: {
    label: "Gefährdungen durch Lärm",
    kurz: "Lärm",
    eintraege: [
      "Dauerhafter Hörverlust",
      "Ohrgeräusche (Tinnitus)",
      "Überhören von akustischen Warnsignalen",
      "Gestörte Sprachverständigung",
      "Ermüdung und Stress durch Lärm"
    ]
  },
  vibration: {
    label: "Gefährdungen durch Vibration",
    kurz: "Vibration",
    eintraege: [
      "Hand-Arm-Vibration (z. B. Durchblutungsstörungen)",
      "Ganzkörpervibration (z. B. Rückenschäden)",
      "Nervenschäden durch handgehaltene Maschinen",
      "Gelenkschäden durch Stöße und Erschütterungen"
    ]
  },
  strahlung: {
    label: "Gefährdungen durch Strahlung",
    kurz: "Strahlung",
    eintraege: [
      "Laserstrahlung",
      "Ultraviolette Strahlung (UV)",
      "Infrarotstrahlung",
      "Ionisierende Strahlung (z. B. Röntgen)",
      "Elektromagnetische Felder",
      "Blendung durch sichtbares Licht"
    ]
  },
  substanzen: {
    label: "Gefährdungen durch Materialien und Substanzen",
    kurz: "Materialien/Substanzen",
    eintraege: [
      "Einatmen von Stäuben",
      "Einatmen von Gasen, Dämpfen oder Nebeln",
      "Hautkontakt mit Gefahrstoffen",
      "Biologische Arbeitsstoffe (Bakterien, Schimmel)",
      "Brand oder Explosion durch Stoffe",
      "Austreten von Flüssigkeiten unter Druck"
    ]
  },
  ergonomie: {
    label: "Ergonomische Gefährdungen",
    kurz: "Ergonomie",
    eintraege: [
      "Ungünstige Körperhaltung",
      "Heben und Tragen schwerer Lasten",
      "Häufig wiederholte Bewegungen",
      "Unzureichende Beleuchtung",
      "Fehlbedienung durch ungünstig gestaltete Stellteile",
      "Psychische Über- oder Unterforderung"
    ]
  },
  umgebung: {
    label: "Gefährdungen durch die Einsatzumgebung",
    kurz: "Umgebung",
    eintraege: [
      "Schlechte Sicht durch Staub oder Nebel",
      "Hitze oder Kälte am Einsatzort",
      "Nässe oder Feuchtigkeit",
      "Wind, Regen, Schnee oder Blitzschlag",
      "Elektromagnetische Störungen der Steuerung",
      "Ausfall oder Schwankung der Energieversorgung"
    ]
  },
  kombination: {
    label: "Kombination von Gefährdungen",
    kurz: "Kombination",
    eintraege: [
      "Heiße und gleichzeitig bewegte Maschinenteile",
      "Unerwarteter Anlauf beim Eingriff in den Gefahrenbereich",
      "Schwere Last und häufig wiederholte Tätigkeit",
      "Lärm und dadurch überhörte Warnsignale",
      "Schlechte Sicht und bewegte Maschinenteile"
    ]
  }
};
