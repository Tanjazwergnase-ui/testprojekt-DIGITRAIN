# SPEC: Risikoanalysetool gemäß Maschinenverordnung

## 1. Zweck

Die App hilft dabei, **Risikobeurteilungen für Maschinen** zu erstellen und zu verwalten
(eine Risikobeurteilung je Maschine, beliebig viele). Grundlage sind die
Maschinenverordnung (EU) 2023/1230, das Vorgehen nach EN ISO 12100 und der Risikograph nach
EN ISO 13849-1.

Die App führt durch diese Schritte:

0. Im **Dashboard** eine Risikobeurteilung anlegen oder öffnen
1. Maschine und ihre Grenzen beschreiben
2. Gefährdungen erfassen (mit Hilfe eines Gefährdungskatalogs)
3. Risiko **vor Maßnahmen** mit dem Risikograph einschätzen und den nötigen Performance Level (PLr) bestimmen
4. Schutzmaßnahmen festlegen
5. Risiko **nach Maßnahmen** erneut mit dem Risikograph einschätzen
6. Angaben für die **EU-Konformitätserklärung** erfassen
7. Ergebnis als Bericht (mit Konformitätserklärung) drucken oder als PDF speichern

## 2. Nutzer

**Konstrukteure im Maschinenbau.** Sie kennen die Fachbegriffe und Normen. Sie wollen schnell
arbeiten, ohne lange Erklärungen. Kurze Hilfetexte direkt am Feld reichen.

## 3. Funktionen

### Muss

- **Maschinendaten erfassen:** Name, Typ, Hersteller, Seriennummer, Bearbeiter, Datum,
  bestimmungsgemäße Verwendung, vernünftigerweise vorhersehbare Fehlanwendung,
  Grenzen der Maschine (Verwendung, Raum, Zeit).
- **Gefährdungen verwalten:** neu anlegen, bearbeiten, löschen, in einer Liste anzeigen.
- **Risikograph vor Maßnahmen:** Für jede Gefährdung S (S1/S2), F (F1/F2) und P (P1/P2) wählen.
  Die App berechnet den PLr (a bis e) sofort und zeigt ihn farbig an.
- **Risikograph nach Maßnahmen:** Ein zweiter Risikograph unter den Schutzmaßnahmen.
  Die App zeigt das Ergebnis farbig und vergleicht es mit vorher:
  „Risiko gesenkt“ (grün), „Risiko nicht gesenkt“ (orange) oder „Risiko höher“ (rot).
  In der Liste steht bei jeder Gefährdung „PLr vorher → PLr nachher“.
- **Schutzmaßnahmen:** Pro Gefährdung beliebig viele Maßnahmen, jeweils mit Art nach der
  3-Stufen-Methode (1. inhärent sichere Konstruktion, 2. technische Schutzmaßnahme,
  3. Benutzerinformation) und Beschreibung.
- **Status und Restrisiko:** Pro Gefährdung Status „offen" oder „erledigt" und ein Feld
  „Restrisiko akzeptabel: ja/nein" mit Begründung.
- **EU-Konformitätserklärung** nach Verordnung (EU) 2023/1230, Anhang V:
  eigener Reiter für die Angaben (Anschrift des Herstellers, Bevollmächtigter,
  Person für die technischen Unterlagen, Handelsbezeichnung, Funktion, weitere
  EU-Rechtsvorschriften, angewandte Normen, notifizierte Stelle, Ort, Datum,
  unterzeichnende Person und Funktion). Name, Typ, Seriennummer und Hersteller
  kommen aus den Maschinendaten. Leere Angaben zu Bevollmächtigtem und notifizierter
  Stelle erscheinen als „entfällt“.
  Ein Prüfhinweis im Reiter warnt, solange Gefährdungen offen sind, das Risiko nach
  Maßnahmen fehlt, ein Restrisiko nicht akzeptabel ist oder Maschinendaten fehlen.
- **Mehrere Risikobeurteilungen:** beliebig viele, alle zusammen im Browser gespeichert.
  Es ist immer genau eine geöffnet, ihr Name steht in der Kopfzeile.
- **Nichts wird überschrieben:**
  - „+ Neu“ legt eine weitere Risikobeurteilung an, bestehende bleiben unverändert.
  - „Import“ fügt die Datei als neue Risikobeurteilung hinzu (bei einer Gesamtsicherung alle).
  - Daten der früheren Version (nur eine Risikobeurteilung) werden beim ersten Start
    übernommen. Der alte Speicher bleibt zusätzlich erhalten.
  - Unlesbare gespeicherte Daten werden unter einem eigenen Schlüssel gesichert statt überschrieben.
  - Löschen geht nur einzeln, über die Karte im Dashboard und nach Rückfrage.
- **Dashboard** (erster Reiter):
  - Kennzahlen über alle Risikobeurteilungen: Anzahl, Gefährdungen, offen,
    Restrisiko nicht akzeptabel, bereit zur Unterschrift.
  - PLr-Verteilung aller Gefährdungen vor und nach Maßnahmen als gestapelte Balken,
    mit Zahlentabelle darunter.
  - Eine Karte je Risikobeurteilung: Name, Typ, Hersteller, Seriennummer, Anzahl
    Gefährdungen und offene, höchster PLr vor → nach, Zeitpunkt der letzten Änderung,
    Status („In Bearbeitung“ oder „Bereit zur Unterschrift“).
    Knöpfe: Öffnen, Kopieren, Export, Löschen.
  - Suchfeld (Name, Typ, Hersteller, Seriennummer). Neueste Änderung zuerst.
- **Automatisch speichern** im Browser (localStorage).
- **Export:** die geöffnete Risikobeurteilung als JSON-Datei, oder im Dashboard
  „Alle exportieren“ als Gesamtsicherung.

### Soll (die zwei sichtbaren Highlights)

1. **Gefährdungskatalog** nach EN ISO 12100 Anhang B.
   Beim Anlegen einer Gefährdung wählt man zuerst eine Gruppe, dann eine typische Gefährdung
   aus einer Liste. Der Text wird ins Formular übernommen und kann angepasst werden.
   Gruppen: mechanisch, elektrisch, thermisch, Lärm, Vibration, Strahlung,
   Materialien/Substanzen, Ergonomie, Umgebung, Kombination. Je Gruppe 3 bis 6 Beispiele.
2. **Druckbarer Bericht.**
   Ein Klick auf „Bericht" öffnet eine saubere Druckansicht mit Deckblatt (Maschinendaten),
   Übersicht der PLr-Verteilung vor und nach Maßnahmen,
   Tabelle aller Gefährdungen mit Risiko vor Maßnahmen, Maßnahmen, Risiko nach Maßnahmen,
   Status und Restrisiko,
   sowie Datum und Platz für Unterschrift. Auf einer eigenen Seite folgt die
   EU-Konformitätserklärung. Über den Druckdialog des Browsers lässt sich
   der Bericht auch als PDF speichern.

### Bewusst nicht

- Keine Benutzerkonten, kein Login, kein Server, keine Cloud
  (die Daten liegen nur im Browser des jeweiligen Geräts)
- Keine Risikomatrix (nur Risikograph)
- Keine Berechnung des erreichten PL (Kategorie, MTTFd, DC, CCF) wie in SISTEMA
- Keine Bilder oder Datei-Anhänge
- Keine Mehrsprachigkeit (nur Deutsch)
- Keine Prüfung, ob die Beurteilung rechtlich vollständig ist
- Keine Auswahl des Konformitätsbewertungsverfahrens und keine Erstellung der
  technischen Unterlagen (die Konformitätserklärung ist nur ein Formular)
- Keine Einbauerklärung für unvollständige Maschinen

## 4. Daten

**Im Browser** (localStorage, Schlüssel `risikobeurteilung-sammlung-v2`) liegt eine Sammlung.
„Alle exportieren“ erzeugt dasselbe Format (ohne `aktiveId`):

```json
{
  "version": 2,
  "aktiveId": "a…",
  "analysen": [
    { "id": "a…", "erstellt": "2026-12-18T09:00:00.000Z", "geaendert": "2026-12-18T09:15:00.000Z",
      "daten": { "…": "eine Risikobeurteilung, Format siehe unten" } }
  ]
}
```

**Eine Risikobeurteilung** (Inhalt von `daten` und Format von „Export“ einer einzelnen):

```json
{
  "version": 1,
  "maschine": {
    "name": "",
    "typ": "",
    "hersteller": "",
    "seriennummer": "",
    "bearbeiter": "",
    "datum": "2026-12-18",
    "verwendung": "",
    "fehlanwendung": "",
    "grenzen": { "verwendung": "", "raum": "", "zeit": "" }
  },
  "konformitaet": {
    "herstellerAnschrift": "",
    "bevollmaechtigter": "",
    "dokumentation": "",
    "handelsname": "",
    "maschinenFunktion": "",
    "weitereRechtsakte": "",
    "normen": "",
    "notifizierteStelle": "",
    "ort": "",
    "datum": "",
    "unterzeichner": "",
    "unterzeichnerFunktion": ""
  },
  "gefaehrdungen": [
    {
      "id": "g1",
      "gruppe": "mechanisch",
      "gefaehrdung": "Quetschen",
      "lebensphase": "Betrieb",
      "gefahrenstelle": "",
      "situation": "",
      "s": "S2",
      "f": "F1",
      "p": "P2",
      "plr": "d",
      "massnahmen": [
        { "art": "technisch", "beschreibung": "" }
      ],
      "nachMassnahmen": { "s": "S1", "f": "F1", "p": "P2", "plr": "b" },
      "restrisikoAkzeptabel": false,
      "begruendung": "",
      "status": "offen"
    }
  ]
}
```

`s`, `f`, `p` und `plr` beschreiben das Risiko **vor** den Maßnahmen,
`nachMassnahmen` das Risiko **nach** den Maßnahmen. Ältere Dateien ohne `nachMassnahmen`
lassen sich weiter importieren, der zweite Risikograph ist dann leer.
Fehlt `konformitaet` in einer älteren Datei, sind die Felder der Konformitätserklärung leer.

**Lebensphasen (Auswahl):** Transport, Montage/Inbetriebnahme, Betrieb, Einrichten,
Reinigung, Wartung/Instandhaltung, Störungsbeseitigung, Außerbetriebnahme.

**Risikograph (fest im Code):**

| S  | F  | P  | PLr |
|----|----|----|-----|
| S1 | F1 | P1 | a   |
| S1 | F1 | P2 | b   |
| S1 | F2 | P1 | b   |
| S1 | F2 | P2 | c   |
| S2 | F1 | P1 | c   |
| S2 | F1 | P2 | d   |
| S2 | F2 | P1 | d   |
| S2 | F2 | P2 | e   |

## 5. Oberfläche

Eine einzige Seite mit fünf Bereichen, umschaltbar über Reiter oben:

- **Dashboard:** Startseite mit Kennzahlen, PLr-Verteilung und den Karten aller
  Risikobeurteilungen. Ist keine Risikobeurteilung geöffnet, sind die Reiter 1–4 gesperrt.
1. **Maschine:** Formular mit den Maschinendaten.
2. **Gefährdungen:** links die Liste aller Gefährdungen (mit PLr-Farbe und Status),
   rechts das Formular der gewählten Gefährdung mit Katalog-Auswahl und den nummerierten
   Schritten 1. Risiko vor Maßnahmen, 2. Schutzmaßnahmen, 3. Risiko nach Maßnahmen.
3. **Konformitätserklärung:** Prüfhinweis oben, darunter die Angaben für die Erklärung.
4. **Bericht:** Vorschau der Druckansicht mit Knopf „Drucken / als PDF speichern".

Oben rechts immer sichtbar: „Export“ (geöffnete Risikobeurteilung), „Import“, „+ Neu“.
Darunter links: „Geöffnet: <Name der Maschine>“.

**Farben für PLr:** a und b grün, c gelb, d orange, e rot.
Sachliches, ruhiges Design, gut lesbar.

**Automatische Anpassung an das Gerät:**
- **Computer (über 900 px):** Liste und Formular nebeneinander.
- **Tablet (bis 900 px):** alles untereinander. Nach dem Antippen einer Gefährdung springt
  die Seite zum Formular, der Knopf „↑ Zur Liste“ führt zurück.
- **Smartphone (bis 600 px):** Reiter mit kurzen Namen (Leiste seitlich wischbar), große Knöpfe,
  Dashboard-Kacheln zweispaltig, Karten untereinander,
  Eingabefelder mit 16 px Schrift (kein Hineinzoomen auf dem iPhone). Im Bericht werden
  Tabellen zweispaltig, die breite Gefährdungstabelle lässt sich seitlich wischen.
- Der gedruckte Bericht sieht auf allen Geräten gleich aus (A4).

## 6. Technik und Grenzen

- Nur **HTML, CSS und JavaScript**, keine externen Bibliotheken, kein Build-Schritt.
- Dateien: `index.html`, `style.css`, `app.js`, `katalog.js`.
- Läuft durch Doppelklick auf `index.html` in einem aktuellen Browser (Chrome, Edge, Firefox).
- Funktioniert ohne Internet.
- Druckansicht über CSS `@media print`.
- CSS- und JS-Dateien werden mit Versionsnummer eingebunden (z. B. `app.js?v=3`).
  Bei jeder Änderung die Nummer erhöhen, damit Browser nicht die alte Version zeigen.
- Keine Passwörter oder Schlüssel in Dateien.
- **Grenze:** Die App ist ein Hilfsmittel. Sie ersetzt nicht die Fachkenntnis und
  nicht die Verantwortung des Herstellers. Im Bericht steht dazu ein kurzer Hinweis.
- **Grenze:** Daten im localStorage gehören nur zu diesem Browser auf diesem Gerät.
  Löscht man die Browserdaten, sind sie weg. Zum Sichern „Alle exportieren“ nutzen.
  Ein Browser speichert meist etwa 5 MB, das reicht für viele hundert Risikobeurteilungen.

## 7. Abnahmekriterien

1. Nach dem Öffnen von `index.html` erscheint die App ohne Fehler in der Browser-Konsole.
2. Maschinendaten lassen sich eingeben und sind nach dem Neuladen der Seite noch da.
3. Eine Gefährdung lässt sich anlegen, bearbeiten und löschen.
4. Für alle 8 Kombinationen aus S, F und P zeigt die App den richtigen PLr laut Tabelle.
5. Der PLr wird in der Liste und im Formular in der richtigen Farbe angezeigt.
6. Pro Gefährdung lassen sich mehrere Maßnahmen mit Art hinzufügen und entfernen.
7. **Katalog:** Nach Auswahl von Gruppe und Gefährdung steht der Text im Formular
   und kann geändert werden. Jede der 10 Gruppen hat mindestens 3 Einträge.
8. **Bericht:** Die Druckvorschau zeigt Deckblatt und Tabelle ohne Reiter und Knöpfe.
   Speichern als PDF über den Browser funktioniert.
9. Export erzeugt eine JSON-Datei. Import dieser Datei legt eine neue Risikobeurteilung
   mit genau denselben Daten an. Alle vorhandenen bleiben unverändert.
10. Löschen einer Risikobeurteilung fragt vorher nach und löscht erst nach Bestätigung,
    und nur diese eine.
11. Es werden keine Dateien aus dem Internet geladen.
12. **Risiko nach Maßnahmen:** Für alle 8 Kombinationen zeigt der zweite Risikograph den
    richtigen PLr. Das Risiko vor Maßnahmen bleibt dabei unverändert.
13. Der Vergleich zeigt „gesenkt“, „nicht gesenkt“ oder „höher“ passend zu den beiden PLr.
14. Liste und Bericht zeigen das Risiko vor und nach Maßnahmen. Der Bericht passt
    auf eine A4-Seite in der Breite.
15. **Konformitätserklärung:** Die Angaben aus dem Reiter erscheinen im Bericht auf einer
    eigenen Seite, zusammen mit Name, Typ, Seriennummer und Hersteller aus den Maschinendaten,
    dem Hinweis auf Verordnung (EU) 2023/1230 und dem Satz zur alleinigen Verantwortung des Herstellers.
16. Leere Angaben zu Bevollmächtigtem und notifizierter Stelle erscheinen als „entfällt“.
17. Der Prüfhinweis warnt, solange Gefährdungen offen sind oder Restrisiken nicht akzeptabel sind.
18. **Smartphone:** Bei 360 px und 390 px Breite ist kein Reiter breiter als der Bildschirm.
    Alle Funktionen sind bedienbar.
19. Auf dem Tablet stehen Liste und Formular untereinander, „↑ Zur Liste“ funktioniert.
20. **Mehrere Risikobeurteilungen:** „+ Neu“ legt eine weitere an. Die bisherigen bleiben
    unverändert und sind nach dem Neuladen noch da.
21. **Dashboard:** Die Kennzahlen und die PLr-Verteilung stimmen mit den Daten aller
    Risikobeurteilungen überein. Jede hat eine Karte, die geöffnete ist markiert.
22. „Öffnen“ wechselt zur gewählten Risikobeurteilung, „Kopieren“ legt eine Kopie mit dem
    Zusatz „(Kopie)“ an, die Suche filtert die Karten.
23. „Alle exportieren“ und anschließender Import fügen alle Risikobeurteilungen zusätzlich hinzu.
24. Daten der früheren Version werden beim ersten Start als Risikobeurteilung übernommen.
