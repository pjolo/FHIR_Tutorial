# FHIR LAB — eHealth Suisse Lernraum

Interaktiver Lernraum für FHIR R4, den R6-Vorabstand und das Erstellen von Implementation Guides.

## Lokal starten

```sh
npm install
npm run dev
```

## Ressourcenkatalog aktualisieren

```sh
npm run catalog:update
npm run catalog:sync
```

Der Befehl erzeugt `src/data/resources.json` aus den offiziellen HL7-R4/R6-Ressourcenindizes und Kernpaketen, den Beispielarchiven der FHIR-Spezifikationen und dem CH-Core-Paket. R6 wird als versionierter Snapshot aus dem offiziellen FHIR-Paketregister bezogen und ist kein finaler normativer Release. CH-Core-Profilzuordnungen stammen aus CH Core 7.0.0.

## GitHub Pages

Das Deployment wird bei jedem Push auf `main` automatisch über GitHub Actions erstellt und veröffentlicht. Einmalig in GitHub unter **Settings → Pages → Build and deployment** als Quelle **GitHub Actions** auswählen. Für dieses Repository ist die Projektseite unter `https://pjolo.github.io/FHIR_Tutorial/` vorgesehen.

## Checks

```sh
npm test
npm run build
npm run lint
```

Der browserinterne Editor zeigt eine Syntax- und Plausibilitätsprüfung. Er ersetzt keinen offiziellen FHIR-Validator, Sushi oder den IG Publisher. Patientendaten nicht in den öffentlichen Lernraum eingeben.
