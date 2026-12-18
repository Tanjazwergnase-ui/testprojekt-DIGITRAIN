# Risikobeurteilung nach Maschinenverordnung

**Zur App:** https://tanjazwergnase-ui.github.io/testprojekt-DIGITRAIN/

Läuft im Browser auf Computer, Tablet und Smartphone. Keine Anmeldung, keine Installation.

## Zweck

Die App hilft dabei, **Risikobeurteilungen für Maschinen** zu erstellen und zu verwalten,
eine je Maschine und beliebig viele. Grundlage sind die Maschinenverordnung (EU) 2023/1230,
das Vorgehen nach EN ISO 12100 und der Risikograph nach EN ISO 13849-1. Für jede Maschine
gibt es einen druckbaren Bericht mit EU-Konformitätserklärung.

## Bedienung

0. **Dashboard:** Hier siehst du alle Risikobeurteilungen mit Kennzahlen und Status.
   Mit „+ Neue Risikobeurteilung“ legst du eine an, mit „Öffnen“ bearbeitest du eine vorhandene.
   „Kopieren“ ist praktisch für ähnliche Maschinen.
1. **Maschine:** Name, Hersteller, Seriennummer, Verwendung und Grenzen der Maschine eintragen.
2. **Gefährdungen:** Mit „+ Neu“ eine Gefährdung anlegen und für jede Gefährdung:
   - eine typische Gefährdung aus dem **Katalog** (EN ISO 12100, Anhang B) übernehmen,
   - das **Risiko vor Maßnahmen** mit S, F und P einschätzen. Die App zeigt den PLr (a bis e).
   - **Schutzmaßnahmen** nach der 3-Stufen-Methode eintragen,
   - das **Risiko nach Maßnahmen** erneut einschätzen. Die App zeigt, ob das Risiko gesenkt wurde.
   - Restrisiko bewerten und den Status auf „erledigt“ setzen.
3. **Konformitätserklärung:** Anschrift, Normen und unterzeichnende Person eintragen.
   Der Hinweis oben zeigt, was vor dem Unterschreiben noch offen ist.
4. **Bericht:** Vorschau ansehen und mit „Drucken / als PDF speichern“ ausgeben.

Oben in der Kopfzeile steht immer, welche Risikobeurteilung gerade geöffnet ist.

## Daten sichern

- Alle Eingaben werden **automatisch im Browser** gespeichert, nur auf diesem Gerät.
- **Nichts wird überschrieben:** „+ Neu“ und „Import“ legen immer eine **weitere**
  Risikobeurteilung an. Gelöscht wird nur einzeln über „Löschen“ im Dashboard, nach Rückfrage.
- **Export** speichert die geöffnete Risikobeurteilung als Datei.
  **Alle exportieren** (im Dashboard) sichert alle in einer Datei.
- Wer die Browserdaten löscht, verliert auch die Risikobeurteilungen. Deshalb regelmäßig
  „Alle exportieren“ nutzen.
- Es werden keine Daten an einen Server geschickt.

## Wichtig

Die App ist ein Hilfsmittel. Sie ersetzt nicht die Fachkenntnis und nicht die Verantwortung
des Herstellers. Sie prüft nicht, ob die Beurteilung oder die Konformitätserklärung rechtlich
vollständig ist.
