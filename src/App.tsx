import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Code2,
  Columns3,
  Command,
  Copy,
  FileCode2,
  FileJson2,
  Filter,
  HeartPulse,
  Lightbulb,
  ListFilter,
  Menu,
  Play,
  Plus,
  Search,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import "./App.css";
import { getRecommendationMatches } from "./recommendation-search.ts";

type FhirVersion = "R4" | "R6";
type View = "overview" | "course" | "catalog" | "compare" | "playground";
type ElementChange = {
  path: string;
  kind: "added" | "removed" | "changed";
  before?: string;
  after?: string;
};
type Resource = {
  name: string;
  description: string;
  category: string;
  url: string;
  chCore: boolean;
  examples: Array<{ url: string; summary: string }>;
  sample?: Record<string, unknown>;
  elementChanges?: ElementChange[];
};
type CatalogData = {
  generatedAt: string;
  sources: Record<string, { url: string; version: string; stability?: string }>;
  comparison: { method: string };
  recommendations?: Record<string, string[]>;
  catalogs: Record<FhirVersion, Resource[]>;
};

const commonSearchWords = new Set([
  "ich",
  "möchte",
  "moechte",
  "will",
  "wollen",
  "brauche",
  "braucht",
  "übermitteln",
  "senden",
  "austauschen",
  "erfassen",
  "dokumentieren",
  "daten",
  "information",
  "informationen",
  "für",
  "fuer",
  "und",
  "der",
  "die",
  "das",
  "den",
  "dem",
  "eine",
  "einen",
  "einer",
  "mit",
  "von",
  "zu",
  "im",
  "in",
  "am",
  "als",
  "wie",
  "zum",
  "zur",
  "des",
  "from",
  "the",
  "and",
  "to",
  "for",
  "a",
  "an",
  "with",
]);

const lessons = [
  {
    id: "basics",
    number: "01",
    title: "FHIR verstehen",
    subtitle: "Die Grundlagen der Interoperabilität",
    duration: "12 Min.",
    level: "Grundlagen",
    icon: HeartPulse,
    description:
      "Lerne das FHIR-Datenmodell kennen: Ressourcen, Referenzen und die REST-Schnittstelle.",
    sections: [
      {
        title: "Was ist FHIR?",
        text: "FHIR (Fast Healthcare Interoperability Resources) ist ein Standard für den elektronischen Austausch von Gesundheitsdaten. Er kombiniert bewährte HL7-Konzepte mit modernen Web-Technologien und einem modularen Baukasten aus Ressourcen.",
      },
      {
        title: "Ressourcen als Bausteine",
        text: "Jede Ressource bildet einen fachlichen Ausschnitt ab: Patient für Stammdaten, Observation für Messwerte oder MedicationRequest für Verordnungen. Ressourcen lassen sich über Referenzen miteinander verbinden.",
      },
      {
        title: "Daten austauschen",
        text: "FHIR nutzt HTTP und REST. Ressourcen werden typischerweise als JSON oder XML übertragen. Ein Server stellt Ressourcen über URLs bereit und unterstützt standardisierte Interaktionen wie Lesen, Suchen und Aktualisieren.",
      },
    ],
    quiz: "Welche FHIR-Ressource eignet sich am besten, um einen gemessenen Blutdruck zu dokumentieren?",
    answers: ["Condition", "Observation", "ServiceRequest"],
    correct: 1,
  },
  {
    id: "resources",
    number: "02",
    title: "Ressourcen & Referenzen",
    subtitle: "Daten sinnvoll modellieren",
    duration: "18 Min.",
    level: "Grundlagen",
    icon: Columns3,
    description:
      "Ordne klinische Informationen den passenden Ressourcen zu und verknüpfe sie miteinander.",
    sections: [
      {
        title: "Eine Ressource, ein Zweck",
        text: "FHIR-Ressourcen haben einen klaren fachlichen Fokus. Observation enthält Messwerte und Befunde, Condition dokumentiert Diagnosen und Probleme, und Encounter beschreibt die Behandlungssituation.",
      },
      {
        title: "Referenzen verbinden",
        text: "Felder wie subject oder performer enthalten Referenzen auf andere Ressourcen. So entsteht ein zusammenhängender Datensatz, ohne Patientendaten in jeder Ressource zu duplizieren.",
      },
      {
        title: "Korrekt auswählen",
        text: "Beginne mit dem fachlichen Ereignis und frage: Was wird ausgetauscht, wer oder was ist betroffen, und in welchem Prozess? Nutze den Ressourcenkatalog, um Alternativen zu vergleichen.",
      },
    ],
    quiz: "Welche Ressource beschreibt eine Diagnose oder ein gesundheitliches Problem?",
    answers: ["Condition", "Observation", "DiagnosticReport"],
    correct: 0,
  },
  {
    id: "profiles",
    number: "03",
    title: "Profile & Extensions",
    subtitle: "FHIR für den Anwendungsfall schärfen",
    duration: "20 Min.",
    level: "Aufbau",
    icon: FileCode2,
    description:
      "Verstehe, wie Profile Kardinalitäten, Pflichtfelder und Terminologien verbindlich machen.",
    sections: [
      {
        title: "Von Ressource zu Profil",
        text: "Ein Profil schränkt eine FHIR-Ressource für einen konkreten Anwendungsfall ein. Es definiert beispielsweise Pflichtfelder, erlaubte Codes und Kardinalitäten, ohne ein neues Ressourcenthema zu erfinden.",
      },
      {
        title: "StructureDefinition",
        text: "Profile werden als StructureDefinition veröffentlicht. Der Snapshot oder Differential zeigt, welche Regeln gegenüber der Basisressource gelten.",
      },
      {
        title: "Extensions bewusst einsetzen",
        text: "Wenn der Standard ein benötigtes Element nicht abbildet, können Extensions zusätzliche Informationen ergänzen. Bevor du eine Extension erstellst, prüfe bestehende Profile und Erweiterungen.",
      },
    ],
    quiz: "Was ist der Hauptzweck eines FHIR-Profils?",
    answers: [
      "Eine neue Ressource zu erstellen",
      "Eine Ressource für einen Anwendungsfall einzuschränken",
      "FHIR-Daten zu verschlüsseln",
    ],
    correct: 1,
  },
  {
    id: "fsh",
    number: "04",
    title: "FSH in der Praxis",
    subtitle: "Profile lesbar und wartbar definieren",
    duration: "25 Min.",
    level: "Aufbau",
    icon: Code2,
    description:
      "Schreibe mit FHIR Shorthand kompakte Profile, Extensions und Beispielressourcen.",
    sections: [
      {
        title: "FHIR Shorthand",
        text: "FSH ist eine domänenspezifische Sprache, mit der sich FHIR-Artefakte kompakt als Text definieren lassen. Die Syntax ist für Menschen lesbar und lässt sich in ein Implementation-Guide-Projekt integrieren.",
      },
      {
        title: "Ein Profil definieren",
        text: "Ein FSH-Profil startet mit Profile und Parent. Danach werden Titel, Beschreibung, Regeln für Elemente und Terminologien angegeben.",
      },
      {
        title: "Vom Quelltext zum IG",
        text: "Sushi kompiliert FSH-Dateien in FHIR-Ressourcen. Die Ausgabe wird zusammen mit den übrigen Artefakten vom IG-Publisher verarbeitet.",
      },
    ],
    quiz: "Mit welchem Schlüsselwort wird in FSH ein Profil deklariert?",
    answers: ["Profile:", "Instance:", "RuleSet:"],
    correct: 0,
  },
  {
    id: "ig",
    number: "05",
    title: "Implementation Guides",
    subtitle: "Austauschformate als Ganzes publizieren",
    duration: "22 Min.",
    level: "Aufbau",
    icon: BookOpen,
    description:
      "Führe Profile, Beispiele, Terminologien und Dokumentation zu einem IG zusammen.",
    sections: [
      {
        title: "Was ein IG bündelt",
        text: "Ein Implementation Guide beschreibt, wie ein Interoperabilitätsproblem mit FHIR gelöst wird. Er kann Profile, Extensions, ValueSets, CodeSystems, Beispiele und erklärende Texte bündeln.",
      },
      {
        title: "Struktur und Abhängigkeiten",
        text: "Ein IG benennt seine FHIR-Version, Abhängigkeiten zu anderen Paketen sowie die enthaltenen Ressourcen und Seiten. Versionsangaben machen die Regeln reproduzierbar.",
      },
      {
        title: "Publizieren und prüfen",
        text: "Sushi erzeugt die FHIR-Artefakte, der IG-Publisher baut die Website und Validatoren prüfen Instanzen gegen die Konformitätsregeln.",
      },
    ],
    quiz: "Welche Ressource beschreibt computierbar die Bestandteile und Abhängigkeiten eines IG?",
    answers: ["StructureMap", "ImplementationGuide", "CapabilityStatement"],
    correct: 1,
  },
  {
    id: "validation",
    number: "06",
    title: "Validierung & Qualität",
    subtitle: "Vertrauen durch prüfbare Regeln",
    duration: "15 Min.",
    level: "Vertiefung",
    icon: CheckCircle2,
    description:
      "Lerne, wie Instanzen, Profile und Terminologien validiert und Fehler eingeordnet werden.",
    sections: [
      {
        title: "Validierung ist mehr als JSON",
        text: "Eine wohlgeformte JSON-Datei ist nicht automatisch eine valide FHIR-Ressource. Zusätzlich werden FHIR-Struktur, Profile, Kardinalitäten, Referenzen und Terminologiebindungen geprüft.",
      },
      {
        title: "Fehlermeldungen lesen",
        text: "OperationOutcome enthält Hinweise zu Fehlern und Warnungen. Ordne Meldungen nach Schwere, Elementpfad und betroffener Regel ein.",
      },
      {
        title: "Qualität im Team",
        text: "Automatisiere wiederholbare Prüfungen in CI. Nutze klare Paketversionen, Beispiele und Review-Checklisten, damit Änderungen nachvollziehbar bleiben.",
      },
    ],
    quiz: "Beweist gültiges JSON allein, dass eine Ressource FHIR-konform ist?",
    answers: [
      "Ja, immer",
      "Nein, Struktur und FHIR-Regeln müssen zusätzlich passen",
      "Nur für Patient-Ressourcen",
    ],
    correct: 1,
  },
];

const examples: Record<string, Record<string, unknown>> = {
  Patient: {
    resourceType: "Patient",
    id: "beispiel-1",
    identifier: [{ system: "urn:example:patient-id", value: "12345" }],
    name: [{ family: "Muster", given: ["Alex"] }],
    gender: "female",
    birthDate: "1985-04-12",
  },
  Observation: {
    resourceType: "Observation",
    id: "blutdruck-1",
    status: "final",
    category: [
      {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/observation-category",
            code: "vital-signs",
          },
        ],
      },
    ],
    code: {
      coding: [
        {
          system: "http://loinc.org",
          code: "85354-9",
          display: "Blood pressure panel with all children optional",
        },
      ],
      text: "Blutdruck",
    },
    subject: { reference: "Patient/beispiel-1" },
    effectiveDateTime: "2025-03-10T09:00:00Z",
    component: [
      {
        code: {
          coding: [
            {
              system: "http://loinc.org",
              code: "8480-6",
              display: "Systolic blood pressure",
            },
          ],
        },
        valueQuantity: {
          value: 120,
          unit: "mmHg",
          system: "http://unitsofmeasure.org",
          code: "mm[Hg]",
        },
      },
      {
        code: {
          coding: [
            {
              system: "http://loinc.org",
              code: "8462-4",
              display: "Diastolic blood pressure",
            },
          ],
        },
        valueQuantity: {
          value: 80,
          unit: "mmHg",
          system: "http://unitsofmeasure.org",
          code: "mm[Hg]",
        },
      },
    ],
  },
  Condition: {
    resourceType: "Condition",
    id: "diagnose-1",
    clinicalStatus: { coding: [{ code: "active" }] },
    code: { text: "Beispieldiagnose" },
    subject: { reference: "Patient/beispiel-1" },
  },
  Practitioner: {
    resourceType: "Practitioner",
    id: "fachperson-1",
    name: [{ family: "Beispiel", given: ["Robin"] }],
    active: true,
  },
  Organization: {
    resourceType: "Organization",
    id: "spital-1",
    active: true,
    name: "Kantonsspital Musterstadt",
  },
  Encounter: {
    resourceType: "Encounter",
    id: "behandlung-1",
    status: "finished",
    class: { code: "AMB" },
    subject: { reference: "Patient/beispiel-1" },
    period: { start: "2025-03-10T09:00:00Z" },
  },
  MedicationRequest: {
    resourceType: "MedicationRequest",
    id: "verordnung-1",
    status: "active",
    intent: "order",
    medicationCodeableConcept: { text: "Beispielmedikament" },
    subject: { reference: "Patient/beispiel-1" },
  },
  DiagnosticReport: {
    resourceType: "DiagnosticReport",
    id: "bericht-1",
    status: "final",
    code: { text: "Laborbericht" },
    subject: { reference: "Patient/beispiel-1" },
    conclusion: "Beispielbefund",
  },
  Bundle: {
    resourceType: "Bundle",
    id: "austausch-1",
    type: "collection",
    entry: [{ resource: { resourceType: "Patient", id: "beispiel-1" } }],
  },
  ImplementationGuide: {
    resourceType: "ImplementationGuide",
    id: "beispiel-ig",
    url: "https://example.org/fhir/ImplementationGuide/beispiel",
    version: "1.0.0",
    name: "BeispielIG",
    status: "draft",
    fhirVersion: ["4.0.1"],
    packageId: "example.fhir.ig",
  },
};

const synonyms: Record<string, string[]> = {
  Patient: [
    "patient",
    "person",
    "individual",
    "personendaten",
    "stammdaten",
    "patientin",
    "patienten",
    "geburt",
    "demografie",
    "demographic",
    "geburtsdatum",
  ],
  Observation: [
    "messwert",
    "messung",
    "beobachtung",
    "laborwert",
    "vitalzeichen",
    "blutdruck",
    "puls",
    "gewicht",
    "temperatur",
    "befund",
    "measurement",
    "vital sign",
  ],
  Condition: [
    "diagnose",
    "problem",
    "erkrankung",
    "zustand",
    "krankheit",
    "condition",
    "diagnosis",
  ],
  AllergyIntolerance: [
    "allergie",
    "unverträglichkeit",
    "intoleranz",
    "allergy",
  ],
  MedicationRequest: [
    "medikament",
    "medikation",
    "rezept",
    "verschreibung",
    "verordnung",
    "arznei",
    "medication order",
    "prescription",
  ],
  Medication: ["medikament", "arzneimittel", "wirkstoff", "medication"],
  MedicationStatement: [
    "medikamenteneinnahme",
    "eingenommen",
    "medikationsliste",
    "medikamentenliste",
  ],
  MedicationAdministration: [
    "verabreicht",
    "verabreichung",
    "infusion",
    "eingenommenes medikament",
  ],
  MedicationDispense: ["abgabe", "apotheke", "dispensierung", "abgegeben"],
  Encounter: [
    "behandlung",
    "konsultation",
    "kontakt",
    "besuch",
    "termin",
    "encounter",
    "visit",
  ],
  Appointment: ["terminbuchung", "appointment", "buchung", "reservierung"],
  Practitioner: [
    "arzt",
    "ärztin",
    "fachperson",
    "behandelnde",
    "healthcare professional",
    "provider",
  ],
  PractitionerRole: ["rolle", "funktion", "fachgebiet", "spezialität"],
  Organization: [
    "organisation",
    "spital",
    "klinik",
    "krankenhaus",
    "institution",
    "organization",
  ],
  DiagnosticReport: [
    "laborbericht",
    "diagnostikbericht",
    "radiologiebericht",
    "befundbericht",
    "test report",
  ],
  ServiceRequest: [
    "überweisung",
    "auftrag",
    "untersuchung anfordern",
    "diagnostik anfordern",
    "service order",
    "request",
  ],
  Procedure: [
    "eingriff",
    "operation",
    "prozedur",
    "behandlungsschritt",
    "procedure",
  ],
  CarePlan: ["behandlungsplan", "pflegeplan", "versorgungsplan", "care plan"],
  ObservationDefinition: [
    "beobachtungsdefinition",
    "messdefinition",
    "observation vorgabe",
  ],
  Immunization: ["impfung", "impfereignis", "vaccination", "immunisierung"],
  DocumentReference: [
    "dokument",
    "dokumentenverweis",
    "pdf",
    "brief",
    "berichtdatei",
    "document",
  ],
  Composition: [
    "dokumentstruktur",
    "zusammenstellung",
    "klinischer bericht",
    "composition",
  ],
  Bundle: [
    "paket",
    "sammlung",
    "transaktion",
    "datenaustausch",
    "bundle",
    "collection",
  ],
  Questionnaire: ["fragebogen", "formular", "fragenkatalog", "questionnaire"],
  QuestionnaireResponse: ["fragebogenantwort", "antworten", "formularantwort"],
  Specimen: ["probe", "probenmaterial", "blutprobe", "urinprobe", "specimen"],
  ImplementationGuide: [
    "implementation guide",
    "implementierungsleitfaden",
    "ig",
    "austauschformat",
  ],
  StructureDefinition: [
    "profil",
    "profile",
    "strukturdefinition",
    "kardinalität",
    "pflichtfeld",
  ],
  ValueSet: ["valueset", "werteliste", "codeauswahl", "terminologie"],
  CodeSystem: ["codesystem", "codesysteme", "kodiersystem", "terminologie"],
  Provenance: [
    "herkunft",
    "autorenschaft",
    "nachvollziehbarkeit",
    "provenienz",
  ],
  AuditEvent: [
    "audit",
    "zugriffsprotokoll",
    "protokollierung",
    "sicherheitsereignis",
  ],
  Location: ["standort", "ort", "abteilung", "adresse"],
  RelatedPerson: [
    "angehörige",
    "angehöriger",
    "bezugsperson",
    "familienmitglied",
  ],
};

const navItems: Array<{ id: View; label: string; icon: typeof BookOpen }> = [
  { id: "overview", label: "Übersicht", icon: Activity },
  { id: "course", label: "Lernpfad", icon: BookOpen },
  { id: "catalog", label: "Ressourcenkatalog", icon: Columns3 },
  { id: "compare", label: "R4 ↔ R6 Vergleich", icon: ListFilter },
  { id: "playground", label: "Spielplatz", icon: Terminal },
];

const tokens = (value: string) =>
  value.toLocaleLowerCase("de").match(/[\p{L}\p{N}]+/gu) ?? [];
const meaningfulTokens = (value: string) =>
  tokens(value).filter(
    (token) => token.length > 2 && !commonSearchWords.has(token),
  );
function getSample(resource: Resource) {
  return (
    resource.sample ??
    examples[resource.name] ?? {
      resourceType: resource.name,
      id: "beispiel-1",
    }
  );
}

function App() {
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [catalogError, setCatalogError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/resources.json`, {
      signal: controller.signal,
      cache: "no-cache",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            "FHIR-Ressourcenkatalog konnte nicht geladen werden.",
          );
        }
        return response.json() as Promise<CatalogData>;
      })
      .then(setCatalog)
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setCatalogError(true);
        }
      });
    return () => controller.abort();
  }, []);

  if (!catalog) {
    return (
      <div className="loading-screen" role="status">
        {catalogError ? (
          <>
            <strong>FHIR-Katalog nicht verfügbar</strong>
            <span>Bitte lade die Seite erneut.</span>
          </>
        ) : (
          <>
            <span className="loading-mark">
              <span />
            </span>
            <strong>FHIR LAB</strong>
            <span>Ressourcen werden geladen …</span>
          </>
        )}
      </div>
    );
  }

  return <Workspace catalog={catalog} />;
}

function Workspace({ catalog }: { catalog: CatalogData }) {
  const data = catalog;
  const [view, setView] = useState<View>("overview");
  const [version, setVersion] = useState<FhirVersion>("R4");
  const [query, setQuery] = useState("");
  const [suggestionQuery, setSuggestionQuery] = useState("");
  const [catalogFilter, setCatalogFilter] = useState<"all" | "ch">("all");
  const [categoryFilter, setCategoryFilter] = useState("Alle Kategorien");
  const [selectedResource, setSelectedResource] = useState<Resource | null>(
    null,
  );
  const [activeLesson, setActiveLesson] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("fhir-course-completed") ?? "[]",
      );
      return Array.isArray(stored)
        ? stored.filter((value): value is string => typeof value === "string")
        : [];
    } catch {
      return [];
    }
  });
  const [savedResources, setSavedResources] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("fhir-saved-resources") ?? "[]",
      );
      return Array.isArray(stored)
        ? stored.filter((value): value is string => typeof value === "string")
        : [];
    } catch {
      return [];
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"JSON" | "FSH">("JSON");
  const [editorVersion, setEditorVersion] = useState<FhirVersion>("R4");
  const [editorText, setEditorText] = useState(
    JSON.stringify(examples.Patient, null, 2),
  );
  const [fshText, setFshText] = useState(
    'Profile: MyPatient\nParent: Patient\nId: my-patient\nTitle: "My Patient Profile"\nDescription: "Patient-Profil für den Übungsfall"\n* gender 1..1\n',
  );
  const [lessonAnswer, setLessonAnswer] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [onlyChanged, setOnlyChanged] = useState(false);

  const changedCount = useMemo(
    () =>
      catalog.catalogs.R4.filter(
        (resource) =>
          Boolean(resource.elementChanges?.length) &&
          catalog.catalogs.R6.some((item) => item.name === resource.name),
      ).length +
      catalog.catalogs.R6.filter(
        (resource) =>
          !catalog.catalogs.R4.some((item) => item.name === resource.name),
      ).length +
      catalog.catalogs.R4.filter(
        (resource) =>
          !catalog.catalogs.R6.some((item) => item.name === resource.name),
      ).length,
    [catalog],
  );

  const resources = catalog.catalogs[version];
  const categories = useMemo(
    () => [
      "Alle Kategorien",
      ...new Set(resources.map((resource) => resource.category)),
    ],
    [resources],
  );
  const filteredResources = useMemo(() => {
    const searchTokens = meaningfulTokens(query);
    return resources.filter((resource) => {
      const haystack = meaningfulTokens(
        `${resource.name} ${resource.description} ${(synonyms[resource.name] ?? []).join(" ")} ${(catalog.recommendations?.[resource.name] ?? []).join(" ")}`,
      );
      const matchesQuery =
        searchTokens.length === 0 ||
        searchTokens.some((token) =>
          haystack.some((word) => word.includes(token) || token.includes(word)),
        );
      const matchesCh = catalogFilter === "all" || resource.chCore;
      const matchesCategory =
        categoryFilter === "Alle Kategorien" ||
        resource.category === categoryFilter;
      return matchesQuery && matchesCh && matchesCategory;
    });
  }, [
    resources,
    query,
    catalogFilter,
    categoryFilter,
    catalog.recommendations,
  ]);

  const suggestions = useMemo(
    () =>
      getRecommendationMatches(
        resources,
        suggestionQuery,
        synonyms,
        catalog.recommendations ?? {},
      ),
    [suggestionQuery, resources, catalog.recommendations],
  );

  const comparison = useMemo(() => {
    const r4 = new Map(
      catalog.catalogs.R4.map((resource) => [resource.name, resource]),
    );
    const r6 = new Map(
      catalog.catalogs.R6.map((resource) => [resource.name, resource]),
    );
    return [...new Set([...r4.keys(), ...r6.keys()])]
      .map((name) => ({ name, r4: r4.get(name), r6: r6.get(name) }))
      .filter((row) => {
        const hasElementChanges = Boolean(
          row.r4?.elementChanges?.length || row.r6?.elementChanges?.length,
        );
        if (onlyChanged && !hasElementChanges && row.r4 && row.r6) return false;
        const searchText = `${row.name} ${row.r4?.description ?? ""} ${row.r6?.description ?? ""} ${row.r4?.elementChanges?.map((change) => change.path).join(" ") ?? ""}`;
        return (
          !query ||
          searchText
            .toLocaleLowerCase("de")
            .includes(query.toLocaleLowerCase("de"))
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [query, onlyChanged, catalog.catalogs.R4, catalog.catalogs.R6]);

  const lesson = lessons[activeLesson];
  const completedCount = completedLessons.length;
  const progressPercent = Math.round((completedCount / lessons.length) * 100);

  function openView(nextView: View) {
    setView(nextView);
    setMobileOpen(false);
    setQuery("");
    if (nextView === "course") {
      const nextLessonIndex = lessons.findIndex(
        (item) => !completedLessons.includes(item.id),
      );
      setActiveLesson(nextLessonIndex < 0 ? 0 : nextLessonIndex);
    }
  }

  function updateStoredState(
    key: string,
    update: (current: string[]) => string[],
  ) {
    let current: string[] = [];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (Array.isArray(parsed)) {
        current = parsed.filter(
          (item): item is string => typeof item === "string",
        );
      }
    } catch {
      current = [];
    }
    const next = update(current);
    localStorage.setItem(key, JSON.stringify(next));
    return next;
  }

  function finishLesson() {
    const next = updateStoredState("fhir-course-completed", (current) =>
      current.includes(lesson.id) ? current : [...current, lesson.id],
    );
    setCompletedLessons(next);
  }

  function toggleSaved(name: string) {
    const next = updateStoredState("fhir-saved-resources", (current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
    setSavedResources(next);
  }

  async function copyExample(value: unknown) {
    if (!navigator.clipboard) return;
    await navigator.clipboard.writeText(JSON.stringify(value, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  function loadExample(resource: Resource) {
    setEditorText(JSON.stringify(getSample(resource), null, 2));
    setFshText(
      'Profile: MyPatient\nParent: Patient\nId: my-patient\nTitle: "My Patient Profile"\nDescription: "Patient-Profil für den Übungsfall"\n* gender 1..1\n',
    );
    setEditorMode("JSON");
    setEditorVersion(version);
    setSelectedResource(null);
    setView("playground");
  }

  function editorResult() {
    if (editorMode === "FSH") {
      const hasProfile = /^Profile:\s*\S+/m.test(fshText);
      const hasParent = /^Parent:\s*\S+/m.test(fshText);
      return {
        valid: hasProfile && hasParent,
        message:
          hasProfile && hasParent
            ? "FSH-Grundstruktur erkannt: Profile und Parent vorhanden. Für die vollständige Prüfung bitte Sushi/Validator verwenden."
            : "Erwartet werden mindestens die Deklarationen „Profile:“ und „Parent:“. Dies ist nur eine lokale Plausibilitätsprüfung.",
      };
    }
    try {
      const parsed = JSON.parse(editorText) as {
        resourceType?: string;
        id?: string;
      };
      if (!parsed.resourceType)
        return {
          valid: false,
          message: "JSON gültig, aber resourceType fehlt.",
        };
      const sharedTypes = new Set([
        "Resource",
        "DomainResource",
        "Binary",
        "Bundle",
        "Parameters",
        "OperationOutcome",
      ]);
      const validType =
        sharedTypes.has(parsed.resourceType) ||
        data.catalogs[editorVersion].some(
          (item) => item.name === parsed.resourceType,
        );
      if (!validType)
        return {
          valid: false,
          message: `resourceType „${parsed.resourceType}“ ist im geladenen ${editorVersion}-Katalog nicht als Ressource gefunden.`,
        };
      return {
        valid: true,
        message: `${parsed.resourceType}${parsed.id ? `/${parsed.id}` : ""}: JSON lesbar und Ressourcentyp in ${editorVersion} gefunden. Keine Profil- oder Terminologievalidierung.`,
      };
    } catch {
      return {
        valid: false,
        message:
          "JSON-Syntaxfehler: prüfe Klammern, Anführungszeichen und Kommas.",
      };
    }
  }

  const currentViewTitle =
    navItems.find((item) => item.id === view)?.label ?? "Übersicht";
  const result = editorResult();

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setView("catalog");
        window.setTimeout(() => {
          document
            .querySelector<HTMLInputElement>(".catalog-search input")
            ?.focus();
        }, 0);
      } else if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (event.target as HTMLElement).tagName,
        )
      ) {
        event.preventDefault();
        setQuery("");
        setView("catalog");
        window.setTimeout(() => {
          document
            .querySelector<HTMLInputElement>(".catalog-search input")
            ?.focus();
        }, 0);
      } else if (event.key === "Escape" && selectedResource) {
        setSelectedResource(null);
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [selectedResource]);

  return (
    <div className="app-shell">
      {mobileOpen && (
        <button
          className="mobile-backdrop"
          aria-label="Menü schliessen"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <button
          className="brand"
          onClick={() => openView("overview")}
          aria-label="FHIR Lernraum Übersicht"
        >
          <span className="brand-mark">
            <span />
          </span>
          <span className="brand-copy">
            <strong>
              FHIR<span>LAB</span>
            </strong>
            <small>eHealth Suisse · Lernraum</small>
          </span>
        </button>
        <div className="workspace-label">
          LERNUMGEBUNG <ChevronDown size={13} />
        </div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Hauptnavigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-link ${view === item.id ? "nav-active" : ""}`}
                onClick={() => openView(item.id)}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.label}</span>
                {item.id === "course" && (
                  <span className="nav-count">
                    {completedCount}/{lessons.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-section-label">DEIN LERNPFAD</div>
        <button className="path-card" onClick={() => openView("course")}>
          <div className="path-card-top">
            <span>FHIR IG AUTHORING</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="progress-track">
            <span style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="path-card-bottom">
            <span>
              {completedCount} von {lessons.length} Lektionen
            </span>
            <ArrowRight size={14} />
          </div>
        </button>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">
              <CircleHelp size={16} />
            </div>
            <div>
              <strong>Brauchst du Hilfe?</strong>
              <span>Entdecke die FHIR-Doku</span>
            </div>
            <ArrowUpRight size={14} />
          </div>
          <div className="sidebar-user">
            <div className="avatar">eH</div>
            <div className="user-copy">
              <strong>eHealth Suisse</strong>
              <span>Team-Arbeitsbereich</span>
            </div>
            <Menu size={16} />
          </div>
        </div>
      </aside>

      <div className="content-shell">
        <header className="topbar">
          <button
            className="mobile-menu"
            aria-label="Menü öffnen"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumbs">
            <span>Lernraum</span>
            <ChevronRight size={14} />
            <strong>{currentViewTitle}</strong>
          </div>
          <label className="top-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ressourcen, Themen suchen ..."
            />
            <kbd>
              <Command size={10} /> K
            </kbd>
          </label>
          <div className="topbar-divider" />
          <button
            className="version-switch"
            onClick={() => setVersion(version === "R4" ? "R6" : "R4")}
            title="Katalogversion wechseln"
          >
            <span className="version-dot" />
            FHIR {version}
            <ChevronDown size={14} />
          </button>
        </header>

        <main className="main-content">
          {view === "overview" && (
            <Overview
              completedCount={completedCount}
              progressPercent={progressPercent}
              savedResources={savedResources}
              onNavigate={openView}
              onSelectResource={setSelectedResource}
              suggestions={suggestions}
              completedLessons={completedLessons}
              suggestionQuery={suggestionQuery}
              setSuggestionQuery={setSuggestionQuery}
              onSuggestionSelect={(resource) => setSelectedResource(resource)}
              version={version}
              resources={resources}
              onStartLesson={() => openView("course")}
            />
          )}
          {view === "course" && (
            <Course
              lesson={lesson}
              activeLesson={activeLesson}
              setActiveLesson={(index) => {
                setActiveLesson(index);
                setLessonAnswer(null);
              }}
              completedLessons={completedLessons}
              lessonAnswer={lessonAnswer}
              setLessonAnswer={setLessonAnswer}
              onFinishLesson={finishLesson}
              onNavigate={openView}
            />
          )}
          {view === "catalog" && (
            <Catalog
              data={data}
              version={version}
              setVersion={setVersion}
              resources={filteredResources}
              totalCount={resources.length}
              categories={categories}
              categoryFilter={categoryFilter}
              setCategoryFilter={setCategoryFilter}
              catalogFilter={catalogFilter}
              setCatalogFilter={setCatalogFilter}
              query={query}
              setQuery={setQuery}
              onSelect={setSelectedResource}
              savedResources={savedResources}
              onToggleSaved={toggleSaved}
            />
          )}
          {view === "compare" && (
            <Compare
              changedCount={changedCount}
              rows={comparison}
              query={query}
              setQuery={setQuery}
              onlyChanged={onlyChanged}
              setOnlyChanged={setOnlyChanged}
              onSelectResource={setSelectedResource}
              data={data}
            />
          )}
          {view === "playground" && (
            <Playground
              editorMode={editorMode}
              setEditorMode={setEditorMode}
              editorVersion={editorVersion}
              setEditorVersion={setEditorVersion}
              editorText={editorText}
              setEditorText={setEditorText}
              fshText={fshText}
              setFshText={setFshText}
              result={result}
              copied={copied}
              onCopy={() =>
                copyExample(
                  editorMode === "JSON"
                    ? JSON.parse(editorText || "{}")
                    : editorText,
                )
              }
            />
          )}
        </main>
        <footer className="app-footer">
          <span>
            FHIR LAB <span className="footer-dot">·</span> Für bessere
            Interoperabilität entwickelt
          </span>
          <span>
            <a href={data.sources.R4.url} target="_blank" rel="noreferrer">
              FHIR R4 {data.sources.R4.version}
            </a>
            <span className="footer-dot">·</span>
            <a href={data.sources.R6.url} target="_blank" rel="noreferrer">
              R6 {data.sources.R6.version}
            </a>
          </span>
        </footer>
      </div>

      {selectedResource && (
        <ResourceModal
          resource={selectedResource}
          version={version}
          saved={savedResources.includes(selectedResource.name)}
          onClose={() => setSelectedResource(null)}
          onSave={() => toggleSaved(selectedResource.name)}
          onTry={() => loadExample(selectedResource)}
          onCopy={() => copyExample(getSample(selectedResource))}
          copied={copied}
        />
      )}
    </div>
  );
}

type OverviewProps = {
  completedCount: number;
  progressPercent: number;
  savedResources: string[];
  onNavigate: (view: View) => void;
  onSelectResource: (resource: Resource) => void;
  suggestions: Array<{ resource: Resource; score: number; reasons: string[] }>;
  completedLessons: string[];
  suggestionQuery: string;
  setSuggestionQuery: (value: string) => void;
  onSuggestionSelect: (resource: Resource) => void;
  version: FhirVersion;
  resources: Resource[];
  onStartLesson: () => void;
};

function Overview(props: OverviewProps) {
  const {
    completedCount,
    progressPercent,
    savedResources,
    onNavigate,
    onSelectResource,
    suggestions,
    completedLessons,
    suggestionQuery,
    setSuggestionQuery,
    onSuggestionSelect,
    version,
    resources,
    onStartLesson,
  } = props;
  const featured = [
    "Patient",
    "Observation",
    "Condition",
    "ImplementationGuide",
  ]
    .map((name) => resources.find((resource) => resource.name === name))
    .filter((resource): resource is Resource => Boolean(resource));
  const nextLessonIndex = lessons.findIndex(
    (item) => !completedLessons.includes(item.id),
  );
  const nextLesson = lessons[nextLessonIndex < 0 ? 0 : nextLessonIndex];
  return (
    <>
      <section className="welcome-banner">
        <div className="welcome-orb orb-one" />
        <div className="welcome-orb orb-two" />
        <div className="welcome-content">
          <div className="eyebrow light-eyebrow">
            <span className="eyebrow-line" /> DEIN FHIR-ARBEITSPLATZ
          </div>
          <h1>
            Guten Tag. Bereit,
            <br />
            <em>FHIR</em> weiterzudenken?
          </h1>
          <p>
            Dein interaktiver Lernraum für FHIR-Austauschformate und
            Implementation Guides.
          </p>
          <button className="button button-light" onClick={onStartLesson}>
            Lernpfad fortsetzen <ArrowRight size={16} />
          </button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="art-ring ring-large" />
          <div className="art-ring ring-small" />
          <div className="art-center">
            <span>FHIR</span>
            <small>R4 · R6</small>
          </div>
          <span className="art-node node-a">Patient</span>
          <span className="art-node node-b">Observation</span>
          <span className="art-node node-c">Profile</span>
          <span className="art-connector conn-a" />
          <span className="art-connector conn-b" />
          <span className="art-connector conn-c" />
        </div>
        <div className="banner-index">01 — 06</div>
      </section>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon stat-green">
            <BookOpen size={17} />
          </div>
          <div className="stat-label">LERNFORTSCHRITT</div>
          <div className="stat-value">
            {progressPercent}
            <span>%</span>
          </div>
          <div className="stat-caption">
            <span className="mini-progress">
              <i style={{ width: `${progressPercent}%` }} />
            </span>
            {completedCount} von {lessons.length} Modulen abgeschlossen
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon stat-lilac">
            <Columns3 size={17} />
          </div>
          <div className="stat-label">FHIR-RESSOURCEN</div>
          <div className="stat-value">
            {resources.length}
            <span className="stat-unit"> Typen</span>
          </div>
          <div className="stat-caption">Ressourcen in {version} im Katalog</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon stat-amber">
            <Bookmark size={17} />
          </div>
          <div className="stat-label">GEMERKT</div>
          <div className="stat-value">
            {savedResources.length}
            <span className="stat-unit"> Ress.</span>
          </div>
          <div className="stat-caption">Deine persönliche Merkliste</div>
        </div>
      </div>

      <div className="section-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> ENTDECKEN
          </div>
          <h2>Finde die passende Ressource</h2>
          <p>Suche direkt oder beschreibe deinen Anwendungsfall.</p>
        </div>
        <button className="text-link" onClick={() => onNavigate("catalog")}>
          Alle Ressourcen <ArrowRight size={15} />
        </button>
      </div>
      <section className="finder-panel">
        <div className="finder-top">
          <div className="finder-icon">
            <Sparkles size={17} />
          </div>
          <div>
            <strong>Ressourcen-Match</strong>
            <span>Beschreibe, welche Information du austauschen möchtest</span>
          </div>
          <span className="local-badge">
            <span /> LOKALE SUCHE
          </span>
        </div>
        <div className="finder-input-wrap">
          <Lightbulb size={17} />
          <input
            value={suggestionQuery}
            onChange={(event) => setSuggestionQuery(event.target.value)}
            placeholder="z. B. Ich möchte Laborwerte und Vitalzeichen übermitteln ..."
          />
          <button className="finder-submit" aria-label="Vorschläge anzeigen">
            <ArrowRight size={17} />
          </button>
        </div>
        <div className="finder-foot">
          <span>TRY:</span>
          {[
            "Blutdruck messen",
            "Medikament verschreiben",
            "Klinischen Bericht teilen",
          ].map((example) => (
            <button key={example} onClick={() => setSuggestionQuery(example)}>
              {example}
            </button>
          ))}
        </div>
        {suggestionQuery.trim() && (
          <div className="suggestion-results">
            <div className="suggestion-heading">
              {suggestions.length
                ? `${suggestions.length} passende Vorschläge`
                : "Keine passenden Ressourcen gefunden"}
            </div>
            {suggestions.length > 0 && (
              <div className="suggestion-disclaimer">
                Stichwortbasierte Hinweise, keine medizinische oder semantische
                Validierung. Treffer begründen sich aus diesen Begriffen:
              </div>
            )}
            {suggestions.map(({ resource, reasons }) => (
              <button
                className="suggestion-row"
                key={resource.name}
                onClick={() => onSuggestionSelect(resource)}
              >
                <span className="suggestion-resource-icon">
                  <FileJson2 size={15} />
                </span>
                <span className="suggestion-resource-copy">
                  <strong>{resource.name}</strong>
                  <small>{resource.description}</small>
                </span>
                <span className="match-reason">
                  Passt zu:{" "}
                  {reasons.length
                    ? reasons.slice(0, 2).join(", ")
                    : "Beschreibung"}
                </span>
                <ArrowUpRight size={14} />
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="section-heading resources-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> OFT GENUTZT
          </div>
          <h2>Gute erste Anlaufstellen</h2>
        </div>
        <button className="text-link" onClick={() => onNavigate("catalog")}>
          Katalog öffnen <ArrowRight size={15} />
        </button>
      </div>
      <div className="featured-grid">
        {featured.map((resource, index) => (
          <button
            key={resource.name}
            className="featured-card"
            onClick={() => onSelectResource(resource)}
          >
            <div className={`featured-icon feature-${index}`}>
              <FileJson2 size={18} />
            </div>
            <div className="feature-meta">
              <span>{resource.category}</span>
              {resource.chCore && <span className="ch-badge">CH CORE</span>}
            </div>
            <strong>{resource.name}</strong>
            <p>{resource.description}</p>
            <span className="feature-open">
              Details ansehen <ArrowUpRight size={13} />
            </span>
          </button>
        ))}
      </div>

      <div className="bottom-cards">
        <button className="continue-card" onClick={onStartLesson}>
          <div className="continue-top">
            <span className="continue-icon">
              <Play size={15} fill="currentColor" />
            </span>
            <span className="continue-label">WEITERLERNEN</span>
            <span className="continue-duration">
              <Clock3 size={12} /> {nextLesson.duration.toUpperCase()}
            </span>
          </div>
          <strong>{nextLesson.title}</strong>
          <span className="continue-description">{nextLesson.subtitle}</span>
          <span className="continue-action">
            Lektion öffnen <ArrowRight size={14} />
          </span>
        </button>
        <div className="compare-promo">
          <div className="compare-promo-icon">
            <Columns3 size={18} />
          </div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> VERSIONEN VERSTEHEN
          </div>
          <strong>
            Was ändert sich
            <br />
            zwischen R4 und R6?
          </strong>
          <p>
            Vergleiche Ressourcentypen und entdecke neue oder weggefallene
            Inhalte.
          </p>
          <button className="text-link" onClick={() => onNavigate("compare")}>
            Zum Versionsvergleich <ArrowRight size={15} />
          </button>
          <span className="compare-big-type">
            R4<span>↔</span>R6
          </span>
        </div>
      </div>
    </>
  );
}

type CourseProps = {
  lesson: (typeof lessons)[number];
  activeLesson: number;
  setActiveLesson: (index: number) => void;
  completedLessons: string[];
  lessonAnswer: number | null;
  setLessonAnswer: (answer: number) => void;
  onFinishLesson: () => void;
  onNavigate: (view: View) => void;
};

function Course({
  lesson,
  activeLesson,
  setActiveLesson,
  completedLessons,
  lessonAnswer,
  setLessonAnswer,
  onFinishLesson,
  onNavigate,
}: CourseProps) {
  const LessonIcon = lesson.icon;
  const isComplete = completedLessons.includes(lesson.id);
  return (
    <>
      <div className="page-kicker">
        <span className="eyebrow-line" /> INTERAKTIVER LERNPFAD{" "}
        <span className="page-kicker-note">6 MODULE · CA. 1,5 STUNDEN</span>
      </div>
      <div className="page-title-row">
        <div>
          <h1>FHIR IG Authoring</h1>
          <p>Vom FHIR-Grundwissen zum eigenen Implementation Guide.</p>
        </div>
        <span className="course-progress-pill">
          <span>{completedLessons.length}</span> / {lessons.length}{" "}
          abgeschlossen
        </span>
      </div>
      <div className="course-layout">
        <aside className="lesson-sidebar">
          <div className="lesson-sidebar-title">
            DEIN LERNPFAD{" "}
            <span>
              {completedLessons.length}/{lessons.length}
            </span>
          </div>
          {lessons.map((item, index) => {
            const complete = completedLessons.includes(item.id);
            return (
              <button
                key={item.id}
                className={`lesson-item ${activeLesson === index ? "lesson-active" : ""}`}
                onClick={() => setActiveLesson(index)}
              >
                <span
                  className={`lesson-number ${complete ? "lesson-done" : ""}`}
                >
                  {complete ? <Check size={13} /> : item.number}
                </span>
                <span className="lesson-item-copy">
                  <strong>{item.title}</strong>
                  <small>
                    {item.duration} · {item.level}
                  </small>
                </span>
                {activeLesson === index && <ChevronRight size={15} />}
              </button>
            );
          })}
          <div className="course-sidebar-tip">
            <Lightbulb size={16} />
            <strong>Pro-Tipp</strong>
            <span>
              Arbeite die Module in Reihenfolge durch und probiere die Beispiele
              im Spielplatz aus.
            </span>
          </div>
        </aside>
        <article className="lesson-content">
          <div className="lesson-breadcrumb">
            <span>FHIR IG Authoring</span>
            <ChevronRight size={13} />
            <strong>Modul {lesson.number}</strong>
          </div>
          <div className="lesson-title-line">
            <div className="lesson-large-icon">
              <LessonIcon size={21} />
            </div>
            <div>
              <div className="eyebrow">
                MODUL {lesson.number} <span className="eyebrow-divider">/</span>{" "}
                {lesson.level.toUpperCase()}
              </div>
              <h2>{lesson.title}</h2>
              <p>{lesson.subtitle}</p>
            </div>
            <span className="duration-chip">
              <Clock3 size={13} /> {lesson.duration}
            </span>
          </div>
          <p className="lesson-intro">{lesson.description}</p>
          <div className="lesson-sections">
            {lesson.sections.map((section, index) => (
              <section className="lesson-section" key={section.title}>
                <span className="section-number">0{index + 1}</span>
                <div>
                  <h3>{section.title}</h3>
                  <p>{section.text}</p>
                </div>
              </section>
            ))}
          </div>
          <section className="quiz-card">
            <div className="quiz-head">
              <span>
                <CircleHelp size={17} />
              </span>
              <div>
                <strong>Wissens-Check</strong>
                <small>Teste kurz, was du mitgenommen hast</small>
              </div>
            </div>
            <p>{lesson.quiz}</p>
            <div className="quiz-options">
              {lesson.answers.map((answer, index) => (
                <button
                  key={answer}
                  className={`quiz-option ${lessonAnswer === index ? (index === lesson.correct ? "quiz-correct" : "quiz-wrong") : ""}`}
                  onClick={() => setLessonAnswer(index)}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>
                  {answer}
                  {lessonAnswer === index &&
                    (index === lesson.correct ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <X size={16} />
                    ))}
                </button>
              ))}
            </div>
            {lessonAnswer !== null && (
              <div
                className={`quiz-feedback ${lessonAnswer === lesson.correct ? "feedback-success" : "feedback-error"}`}
              >
                {lessonAnswer === lesson.correct
                  ? "Richtig! Gut gemacht."
                  : "Noch nicht ganz. Schau dir die Abschnitte oben noch einmal an."}
              </div>
            )}
          </section>
          <div className="lesson-footer">
            <button
              className="button button-outline"
              disabled={activeLesson === 0}
              onClick={() => setActiveLesson(Math.max(0, activeLesson - 1))}
            >
              <ArrowLeft size={15} /> Vorherige Lektion
            </button>
            <button
              className="button button-primary"
              onClick={() => {
                if (lessonAnswer !== lesson.correct) return;
                onFinishLesson();
                if (activeLesson < lessons.length - 1)
                  setActiveLesson(activeLesson + 1);
                else onNavigate("overview");
              }}
              disabled={lessonAnswer !== lesson.correct}
            >
              {isComplete ? "Weiterlernen" : "Lektion abschliessen"}{" "}
              {isComplete ? <ArrowRight size={15} /> : <Check size={15} />}
            </button>
          </div>
          <div className="lesson-next">
            <span>NÄCHSTE LEKTION</span>
            <button
              disabled={activeLesson === lessons.length - 1}
              onClick={() =>
                setActiveLesson(Math.min(lessons.length - 1, activeLesson + 1))
              }
            >
              {lessons[Math.min(lessons.length - 1, activeLesson + 1)].title}{" "}
              <ArrowRight size={14} />
            </button>
          </div>
        </article>
      </div>
    </>
  );
}

type CatalogProps = {
  data: CatalogData;
  version: FhirVersion;
  setVersion: (version: FhirVersion) => void;
  resources: Resource[];
  totalCount: number;
  categories: string[];
  categoryFilter: string;
  setCategoryFilter: (category: string) => void;
  catalogFilter: "all" | "ch";
  setCatalogFilter: (filter: "all" | "ch") => void;
  query: string;
  setQuery: (query: string) => void;
  onSelect: (resource: Resource) => void;
  savedResources: string[];
  onToggleSaved: (name: string) => void;
};

function Catalog({
  data,
  version,
  setVersion,
  resources,
  totalCount,
  categories,
  categoryFilter,
  setCategoryFilter,
  catalogFilter,
  setCatalogFilter,
  query,
  setQuery,
  onSelect,
  savedResources,
  onToggleSaved,
}: CatalogProps) {
  return (
    <>
      <div className="page-kicker">
        <span className="eyebrow-line" /> FHIR-NACHschlagewerk{" "}
        <span className="page-kicker-note">
          DATEN AUS DEN OFFIZIELLEN SPEZIFIKATIONEN
        </span>
      </div>
      <div className="page-title-row catalog-title-row">
        <div>
          <h1>Ressourcenkatalog</h1>
          <p>
            Finde die passende FHIR-Ressource und entdecke ihre Rolle im
            Austausch.
          </p>
        </div>
        <div className="release-toggle">
          <button
            className={version === "R4" ? "release-active" : ""}
            onClick={() => setVersion("R4")}
          >
            R4
          </button>
          <button
            className={version === "R6" ? "release-active" : ""}
            onClick={() => setVersion("R6")}
          >
            R6 <span className="release-preview">CI</span>
          </button>
        </div>
      </div>
      {version === "R6" && (
        <div className="version-notice">
          <span className="notice-icon">
            <Activity size={15} />
          </span>
          <span>
            <strong>R6 Snapshot · {data.sources.R6.version}</strong> Diese
            Ressourcenspezifikation ist ein laufender Vorabstand und kann sich
            bis zur finalen Veröffentlichung ändern.
          </span>
          <a href={data.sources.R6.url} target="_blank" rel="noreferrer">
            Quelle <ArrowUpRight size={13} />
          </a>
        </div>
      )}
      <div className="catalog-toolbar">
        <div className="catalog-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nach Name, Beschreibung oder Stichwort suchen ..."
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Suche löschen">
              <X size={14} />
            </button>
          )}
          <kbd>/</kbd>
        </div>
        <div className="catalog-filters">
          <label className="category-select">
            <Filter size={14} />
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
            <ChevronDown size={13} />
          </label>
          <div className="filter-toggle">
            <button
              className={catalogFilter === "all" ? "filter-active" : ""}
              onClick={() => setCatalogFilter("all")}
            >
              Alle
            </button>
            <button
              className={catalogFilter === "ch" ? "filter-active" : ""}
              onClick={() => setCatalogFilter("ch")}
            >
              CH Core <span className="ch-dot" />
            </button>
          </div>
        </div>
      </div>
      <div className="catalog-results-head">
        <span>
          <strong>{resources.length}</strong> von {totalCount} Ressourcen
        </span>
        <span className="catalog-legend">
          <i /> In CH Core profiliert <span className="legend-info">?</span>
        </span>
      </div>
      {resources.length ? (
        <div className="catalog-grid">
          {resources.map((resource) => (
            <ResourceCard
              key={resource.name}
              resource={resource}
              onSelect={() => onSelect(resource)}
              saved={savedResources.includes(resource.name)}
              onSave={() => onToggleSaved(resource.name)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={24} />
          <strong>Keine Ressourcen gefunden</strong>
          <span>Ändere deine Suchbegriffe oder Filter.</span>
          <button
            className="text-link"
            onClick={() => {
              setQuery("");
              setCategoryFilter("Alle Kategorien");
              setCatalogFilter("all");
            }}
          >
            Filter zurücksetzen
          </button>
        </div>
      )}
      <div className="catalog-source-note">
        <span className="source-dot" /> Ressourcendefinitionen:{" "}
        <a href={data.sources[version].url} target="_blank" rel="noreferrer">
          FHIR {version} {data.sources[version].version}
        </a>
        <span>·</span> CH-Core-Profilzuordnung:{" "}
        <a href={data.sources.chCore.url} target="_blank" rel="noreferrer">
          Version {data.sources.chCore.version}
        </a>
      </div>
    </>
  );
}

function ResourceCard({
  resource,
  onSelect,
  saved,
  onSave,
}: {
  resource: Resource;
  onSelect: () => void;
  saved: boolean;
  onSave: () => void;
}) {
  return (
    <article className="resource-card">
      <div className="resource-card-top">
        <span className="resource-category">{resource.category}</span>
        <button
          className={`save-button ${saved ? "is-saved" : ""}`}
          aria-label={saved ? "Aus Merkliste entfernen" : "Ressource merken"}
          onClick={onSave}
        >
          <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <button className="resource-card-main" onClick={onSelect}>
        <span className="resource-type-icon">
          <FileJson2 size={17} />
        </span>
        <strong>{resource.name}</strong>
        <p>{resource.description}</p>
        <span className="resource-card-bottom">
          {resource.chCore ? (
            <span className="ch-badge">
              <i /> CH CORE PROFIL
            </span>
          ) : (
            <span className="not-profiled">Basisressource</span>
          )}
          <ArrowUpRight size={14} />
        </span>
      </button>
    </article>
  );
}

function ResourceModal({
  resource,
  version,
  saved,
  onClose,
  onSave,
  onTry,
  onCopy,
  copied,
}: {
  resource: Resource;
  version: FhirVersion;
  saved: boolean;
  onClose: () => void;
  onSave: () => void;
  onTry: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  const sample = getSample(resource);
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="resource-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resource-modal-title"
      >
        <div className="modal-topline">
          <span>
            <span className="modal-dot" /> {version} RESOURCE REFERENCE
          </span>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Schliessen"
          >
            <X size={18} />
          </button>
        </div>
        <div className="modal-heading">
          <div className="resource-type-icon modal-resource-icon">
            <FileJson2 size={18} />
          </div>
          <div>
            <div className="modal-category">{resource.category}</div>
            <h2 id="resource-modal-title">{resource.name}</h2>
          </div>
          <button
            className={`save-button modal-save ${saved ? "is-saved" : ""}`}
            onClick={onSave}
          >
            <Bookmark size={15} fill={saved ? "currentColor" : "none"} />{" "}
            {saved ? "Gemerkt" : "Merken"}
          </button>
        </div>
        <p className="modal-description">{resource.description}</p>
        <div className="modal-usage">
          <span>WANN VERWENDEN?</span>
          <p>{usageFor(resource.name)}</p>
        </div>
        <div className="example-heading">
          <div>
            <span className="eyebrow-line" /> BEISPIELRESSOURCE
          </div>
          {resource.examples.length > 0 && (
            <span className="example-count">
              {resource.examples.length} offizielle Beispiele verfügbar
            </span>
          )}
          <button onClick={onCopy}>
            <Copy size={13} /> {copied ? "Kopiert" : "JSON kopieren"}
          </button>
        </div>
        {resource.examples.length > 0 && (
          <div className="official-example-list">
            {resource.examples.map((example) => (
              <a
                key={example.url}
                href={example.url}
                target="_blank"
                rel="noreferrer"
              >
                {example.summary} <ArrowUpRight size={11} />
              </a>
            ))}
          </div>
        )}
        <pre className="example-code">
          <code>{JSON.stringify(sample, null, 2)}</code>
        </pre>
        <div className="modal-footer">
          <a
            className="button button-outline"
            href={resource.url}
            target="_blank"
            rel="noreferrer"
          >
            FHIR-Spezifikation <ArrowUpRight size={14} />
          </a>
          <button className="button button-primary" onClick={onTry}>
            Im Spielplatz öffnen <Play size={14} />
          </button>
        </div>
      </section>
    </div>
  );
}

function usageFor(name: string) {
  const descriptions: Record<string, string> = {
    Patient:
      "Verwende Patient für demografische und administrative Angaben zu einer Person, die Gesundheitsleistungen erhält.",
    Observation:
      "Verwende Observation für Messungen und einfache Aussagen wie Vitalzeichen, Laborwerte oder klinische Befunde.",
    Condition:
      "Verwende Condition, um Diagnosen, gesundheitliche Probleme und klinische Zustände einer Person zu dokumentieren.",
    MedicationRequest:
      "Verwende MedicationRequest, um eine Verordnung oder Anforderung für ein Medikament zu übermitteln.",
    Encounter:
      "Verwende Encounter, um einen Kontakt zwischen Patient und Gesundheitsfachpersonen zu beschreiben.",
    ImplementationGuide:
      "Verwende ImplementationGuide, um Profile, Beispiele, Terminologien und Regeln eines Austauschformats zu bündeln.",
    StructureDefinition:
      "Verwende StructureDefinition, um Ressourcen, Datentypen, Profile und Extensions strukturell zu definieren.",
    Bundle:
      "Verwende Bundle, um mehrere Ressourcen als Dokument, Transaktion, Suchresultat oder Sammlung zusammenzufassen.",
  };
  return (
    descriptions[name] ??
    `Verwende ${name}, wenn du die dazugehörige fachliche Information strukturiert und interoperabel austauschen möchtest. Prüfe die Spezifikation und passende Profile für die konkreten Anforderungen.`
  );
}

type CompareProps = {
  data: CatalogData;
  changedCount: number;
  rows: Array<{ name: string; r4?: Resource; r6?: Resource }>;
  query: string;
  setQuery: (query: string) => void;
  onlyChanged: boolean;
  setOnlyChanged: (value: boolean) => void;
  onSelectResource: (resource: Resource) => void;
};

function Compare({
  data,
  changedCount,
  rows,
  query,
  setQuery,
  onlyChanged,
  setOnlyChanged,
  onSelectResource,
}: CompareProps) {
  const r4Resources = rows
    .map((row) => row.r4)
    .filter((resource): resource is Resource => Boolean(resource));
  const r6Resources = rows
    .map((row) => row.r6)
    .filter((resource): resource is Resource => Boolean(resource));
  const r4Total = r4Resources.length;
  const r6Total = r6Resources.length;
  const added = r6Resources.filter(
    (resource) => !r4Resources.some((item) => item.name === resource.name),
  );
  const removed = r4Resources.filter(
    (resource) => !r6Resources.some((item) => item.name === resource.name),
  );
  const changedResources = r4Resources.filter(
    (resource) =>
      Boolean(resource.elementChanges?.length) &&
      r6Resources.some((item) => item.name === resource.name),
  );
  const [summaryFilter, setSummaryFilter] = useState<
    "all" | "added" | "removed" | "elements"
  >("all");
  const filteredRows = rows.filter((row) => {
    if (summaryFilter === "added") return !row.r4 && Boolean(row.r6);
    if (summaryFilter === "removed") return Boolean(row.r4) && !row.r6;
    if (summaryFilter === "elements")
      return Boolean(
        row.r4?.elementChanges?.length || row.r6?.elementChanges?.length,
      );
    return true;
  });
  const displayedRows = filteredRows.slice(0, 70);
  const [expandedResource, setExpandedResource] = useState<string | null>(null);
  return (
    <>
      <div className="page-kicker">
        <span className="eyebrow-line" /> SPEZIFIKATIONS-VERGLEICH{" "}
        <span className="page-kicker-note">
          R4 STABILE VERSION · R6 SNAPSHOT
        </span>
      </div>
      <div className="page-title-row">
        <div>
          <h1>R4 trifft auf R6</h1>
          <p>
            Vergleiche Ressourcentypen, Elementpfade, Kardinalitäten und
            Datentypen zwischen zwei Versionen.
          </p>
        </div>
        <span className="compare-status">
          <span /> {changedCount} Änderungen an Ressourcentypen und Elementen
        </span>
      </div>
      <div className="comparison-summary">
        <div className="comparison-version">
          <div className="release-label">
            STABILE VERÖFFENTLICHUNG <span className="stable-pill">STABLE</span>
          </div>
          <strong>FHIR R4</strong>
          <span>{data.sources.R4.version}</span>
          <div className="comparison-count">
            {r4Total}
            <small>Ressourcen</small>
          </div>
        </div>
        <div className="comparison-middle">
          <span className="comparison-arrow">↔</span>
          <span>ELEMENT-VERGLEICH</span>
          <div className="comparison-track">
            <i />
          </div>
          <small>Pfad · Kardinalität · Typ</small>
        </div>
        <div className="comparison-version comparison-r6">
          <div className="release-label">
            VORABSTAND <span className="draft-pill">SNAPSHOT</span>
          </div>
          <strong>FHIR R6</strong>
          <span>{data.sources.R6.version}</span>
          <div className="comparison-count">
            {r6Total}
            <small>Ressourcen</small>
          </div>
        </div>
      </div>
      <div className="change-summary">
        <button
          className="change-summary-item"
          onClick={() => {
            setSummaryFilter("added");
            setOnlyChanged(false);
            setQuery("");
          }}
        >
          <span className="change-symbol added-symbol">
            <Plus size={14} />
          </span>
          <strong>{added.length} neu in R6</strong>
          <span>
            {added
              .slice(0, 4)
              .map((resource) => resource.name)
              .join(", ")}
            {added.length > 4 ? ` +${added.length - 4} weitere` : ""}
          </span>
        </button>
        <button
          className="change-summary-item"
          onClick={() => {
            setSummaryFilter("removed");
            setOnlyChanged(false);
            setQuery("");
          }}
        >
          <span className="change-symbol removed-symbol">
            <ArrowDown size={14} />
          </span>
          <strong>{removed.length} nicht mehr in R6</strong>
          <span>
            {removed
              .slice(0, 4)
              .map((resource) => resource.name)
              .join(", ")}
            {removed.length > 4 ? ` +${removed.length - 4} weitere` : ""}
          </span>
        </button>
        <button
          className="change-summary-item"
          onClick={() => {
            setSummaryFilter("elements");
            setOnlyChanged(false);
            setQuery("");
          }}
        >
          <span className="change-symbol changed-symbol">
            <Activity size={14} />
          </span>
          <strong>
            {changedResources.length} Ressourcen mit Elementänderungen
          </strong>
          <span>Pfad, Kardinalität oder Datentyp weicht ab</span>
        </button>
      </div>
      <div className="comparison-table-heading">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" /> RESSOURCEN-INDEX
          </div>
          <h2>Ressourcen im Detail</h2>
        </div>
        <label className="only-changed">
          <input
            type="checkbox"
            checked={onlyChanged}
            onChange={(event) => setOnlyChanged(event.target.checked)}
          />{" "}
          Nur geänderte Ressourcentypen und Elemente
          {summaryFilter !== "all" && (
            <button
              className="summary-filter-clear"
              onClick={(event) => {
                event.preventDefault();
                setSummaryFilter("all");
                setOnlyChanged(false);
              }}
            >
              Filter löschen
            </button>
          )}
        </label>
      </div>
      <div className="comparison-toolbar">
        <label className="comparison-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ressource suchen ..."
          />
          {query && (
            <button onClick={() => setQuery("")}>
              <X size={13} />
            </button>
          )}
        </label>
        <span>{filteredRows.length} Ergebnisse</span>
      </div>
      <div className="comparison-table">
        <div className="comparison-table-head">
          <span>RESSOURCETYP</span>
          <span>FHIR R4</span>
          <span>
            FHIR R6 <span className="tiny-draft">SNAPSHOT</span>
          </span>
          <span>ÄNDERUNG</span>
        </div>
        {displayedRows.map((row) => {
          const status = !row.r4
            ? "Neu in R6"
            : !row.r6
              ? "Entfernt in R6"
              : row.r4.elementChanges?.length
                ? "Elemente geändert"
                : "Unverändert";
          const resourceChanges =
            row.r4?.elementChanges ?? row.r6?.elementChanges ?? [];
          const resourceIsExpanded = expandedResource === row.name;
          return (
            <div className="comparison-entry" key={row.name}>
              <div
                className="comparison-row"
                role="button"
                tabIndex={0}
                aria-expanded={resourceIsExpanded}
                onClick={() =>
                  setExpandedResource(resourceIsExpanded ? null : row.name)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setExpandedResource(resourceIsExpanded ? null : row.name);
                  }
                }}
              >
                <div className="comparison-resource">
                  <ChevronRight
                    className={
                      resourceIsExpanded
                        ? "row-chevron expanded"
                        : "row-chevron"
                    }
                    size={13}
                  />
                  <span className="resource-type-icon">
                    <FileJson2 size={14} />
                  </span>
                  <strong>{row.name}</strong>
                </div>
                <div>
                  {row.r4 ? (
                    <span className="present-chip">
                      <Check size={12} /> Verfügbar
                    </span>
                  ) : (
                    <span className="absent-chip">—</span>
                  )}
                </div>
                <div>
                  {row.r6 ? (
                    <span className="present-chip">
                      <Check size={12} /> Verfügbar
                    </span>
                  ) : (
                    <span className="absent-chip">—</span>
                  )}
                </div>
                <div>
                  <span
                    className={`change-pill ${status === "Neu in R6" ? "change-added" : status === "Entfernt in R6" ? "change-removed" : status === "Elemente geändert" ? "change-updated" : "change-same"}`}
                  >
                    {status}
                  </span>
                </div>
              </div>
              {resourceIsExpanded && (
                <div className="element-changes">
                  <div className="element-changes-resource">
                    <button onClick={() => onSelectResource(row.r4 ?? row.r6!)}>
                      Ressource und Beispiele öffnen <ArrowUpRight size={12} />
                    </button>
                  </div>
                  {resourceChanges.length ? (
                    <>
                      <div className="element-changes-heading">
                        ELEMENTPFAD · R4 → R6
                      </div>
                      {resourceChanges.map((change) => (
                        <div
                          className="element-change"
                          key={`${change.path}-${change.kind}`}
                        >
                          <code>{change.path}</code>
                          <span
                            className={`element-change-kind element-${change.kind}`}
                          >
                            {change.kind === "added"
                              ? "NEU"
                              : change.kind === "removed"
                                ? "ENTFERNT"
                                : "GEÄNDERT"}
                          </span>
                          {change.before && (
                            <span className="element-before">
                              {change.before}
                            </span>
                          )}
                          {change.kind === "changed" && (
                            <ArrowRight size={12} />
                          )}
                          {change.after && (
                            <span className="element-after">
                              {change.after}
                            </span>
                          )}
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="element-changes-heading">
                      RESSOURCENTYP{" "}
                      {row.r4 ? "IN R6 NICHT MEHR VORHANDEN" : "NEU IN R6"}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filteredRows.length > 70 && (
          <div className="table-overflow-note">
            Zeige die ersten 70 Einträge. Suche, um weitere Ergebnisse
            einzugrenzen.
          </div>
        )}
        {filteredRows.length === 0 && (
          <div className="table-empty">
            Keine Ressourcen entsprechen dieser Suche.
          </div>
        )}
      </div>
      <p className="comparison-disclaimer">
        Der Elementvergleich basiert auf den Snapshot-Definitionen der
        offiziellen FHIR-Kernpakete. Er vergleicht Elementpfade, Kardinalitäten
        und Datentypen; Änderungen an Bindings und Invarianten sind hier nicht
        enthalten. R6 ist ein Vorabstand.
      </p>
    </>
  );
}

type PlaygroundProps = {
  editorMode: "JSON" | "FSH";
  setEditorMode: (mode: "JSON" | "FSH") => void;
  editorVersion: FhirVersion;
  setEditorVersion: (version: FhirVersion) => void;
  editorText: string;
  setEditorText: (text: string) => void;
  fshText: string;
  setFshText: (text: string) => void;
  result: { valid: boolean; message: string };
  copied: boolean;
  onCopy: () => void;
};

function Playground({
  editorMode,
  setEditorMode,
  editorVersion,
  setEditorVersion,
  editorText,
  setEditorText,
  fshText,
  setFshText,
  result,
  copied,
  onCopy,
}: PlaygroundProps) {
  return (
    <>
      <div className="page-kicker">
        <span className="eyebrow-line" /> INTERAKTIVER FHIR-SPIELPLATZ{" "}
        <span className="page-kicker-note">LOKAL · KEINE DATENÜBERTRAGUNG</span>
      </div>
      <div className="page-title-row playground-title-row">
        <div>
          <h1>Ausprobieren & lernen</h1>
          <p>
            Bearbeite FHIR-JSON oder FSH und sieh dir das Ergebnis direkt an.
          </p>
        </div>
        <span className="playground-local">
          <span /> LOKAL IN DEINEM BROWSER
        </span>
      </div>
      <div className="playground-notice">
        <Lightbulb size={16} />
        <span>
          Der Strukturcheck prüft JSON-Syntax, Ressourcentyp und eine
          grundlegende FSH-Form. Er ersetzt keinen offiziellen FHIR-Validator,
          Sushi oder den IG Publisher.
        </span>
      </div>
      <div className="editor-toolbar">
        <div className="editor-tabs">
          <button
            className={editorMode === "JSON" ? "editor-tab-active" : ""}
            onClick={() => setEditorMode("JSON")}
          >
            <FileJson2 size={14} /> FHIR JSON
          </button>
          <button
            className={editorMode === "FSH" ? "editor-tab-active" : ""}
            onClick={() => setEditorMode("FSH")}
          >
            <Code2 size={14} /> FSH
          </button>
        </div>
        <label className="editor-release">
          FHIR VERSION{" "}
          <select
            value={editorVersion}
            onChange={(event) =>
              setEditorVersion(event.target.value as FhirVersion)
            }
          >
            <option value="R4">R4 · 4.0.1</option>
            <option value="R6">R6 · CI Build</option>
          </select>
          <ChevronDown size={12} />
        </label>
        <button className="copy-editor" onClick={onCopy}>
          <Copy size={13} /> {copied ? "Kopiert" : "Kopieren"}
        </button>
      </div>
      <div className="editor-workspace">
        <div className="editor-pane">
          <div className="pane-title">
            <span className="pane-language">
              <i className="language-dot" />{" "}
              {editorMode === "JSON" ? "JSON" : "FHIR SHORTHAND"}
            </span>
            <span>Bearbeitbarer Quelltext</span>
          </div>
          <div className="code-editor">
            <div className="line-numbers">
              {(editorMode === "JSON" ? editorText : fshText)
                .split("\n")
                .map((_, index) => (
                  <span key={index}>{index + 1}</span>
                ))}
            </div>
            <textarea
              spellCheck={false}
              aria-label={`${editorMode} editor`}
              value={editorMode === "JSON" ? editorText : fshText}
              onChange={(event) =>
                editorMode === "JSON"
                  ? setEditorText(event.target.value)
                  : setFshText(event.target.value)
              }
            />
          </div>
          <div
            className={`validation-status ${result.valid ? "validation-valid" : "validation-invalid"}`}
          >
            <span className="validation-mark">
              {result.valid ? (
                <CheckCircle2 size={15} />
              ) : (
                <CircleHelp size={15} />
              )}
            </span>
            <span>
              <strong>
                {result.valid ? "Plausibilitätscheck" : "Prüfung erforderlich"}
              </strong>
              <small>{result.message}</small>
            </span>
          </div>
        </div>
        <div className="preview-pane">
          <div className="pane-title">
            <span className="pane-language">
              <i className="preview-dot" />{" "}
              {editorMode === "JSON" ? "VORSCHAU" : "FSH-ENTWURF"}
            </span>
            <span>
              {editorMode === "JSON" ? "FHIR-Ressource" : "Syntax-Muster"}
            </span>
          </div>
          {editorMode === "JSON" ? (
            <JsonPreview
              text={editorText}
              valid={result.valid}
              version={editorVersion}
            />
          ) : (
            <div className="fsh-preview">
              <div className="fsh-preview-mark">
                <Code2 size={20} />
              </div>
              <strong>
                {/^Profile:\s*(.+)$/m.exec(fshText)?.[1] ?? "Profil-Vorschau"}
              </strong>
              <span>
                {/^Parent:\s*(.+)$/m.exec(fshText)?.[1] ??
                  "Parent-Ressource angeben"}
              </span>
              <div className="fsh-rule-list">
                {fshText
                  .split("\n")
                  .filter((line) => line.trim().startsWith("*"))
                  .map((line, index) => (
                    <div key={index}>
                      <Check size={12} />
                      {line.trim().replace(/^\*\s*/, "")}
                    </div>
                  ))}
              </div>
              <p>
                Dies ist eine vereinfachte Textvorschau, keine
                Sushi-Kompilierung.
              </p>
            </div>
          )}
        </div>
      </div>
      <div className="editor-exercise">
        <div className="exercise-icon">
          <Sparkles size={16} />
        </div>
        <div>
          <strong>Deine Aufgabe</strong>
          <p>
            {editorMode === "JSON"
              ? "Ergänze im Patient-Beispiel eine Adresse mit Strasse, Ort und Schweizer Postleitzahl."
              : "Definiere ein Profil auf Basis von Patient und mache die Geschlechtsangabe verpflichtend."}
          </p>
        </div>
        <button
          onClick={() => {
            if (editorMode === "JSON")
              setEditorText(
                JSON.stringify(
                  {
                    ...examples.Patient,
                    address: [
                      {
                        line: ["Musterstrasse 1"],
                        city: "Bern",
                        postalCode: "3000",
                        country: "CH",
                      },
                    ],
                  },
                  null,
                  2,
                ),
              );
            else
              setFshText(
                'Profile: MyPatient\nParent: Patient\nId: my-patient\nTitle: "My Patient Profile"\nDescription: "Patient-Profil für den Übungsfall"\n* gender 1..1\n',
              );
          }}
        >
          Beispiel laden <ArrowRight size={14} />
        </button>
      </div>
      <div className="playground-reference">
        <div className="reference-symbol">
          <Terminal size={16} />
        </div>
        <div>
          <strong>Weiter mit professionellen Werkzeugen</strong>
          <p>
            Für vollständige FHIR- und Profilvalidierung nutze den offiziellen
            FHIR Validator, Sushi und den IG Publisher.
          </p>
        </div>
        <a href="https://fshschool.org/" target="_blank" rel="noreferrer">
          FSH School <ArrowUpRight size={13} />
        </a>
      </div>
    </>
  );
}

function JsonPreview({
  text,
  valid,
  version,
}: {
  text: string;
  valid: boolean;
  version: FhirVersion;
}) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }
  if (!valid || !parsed || typeof parsed !== "object")
    return (
      <div className="preview-empty">
        <FileJson2 size={22} />
        <strong>Vorschau nicht verfügbar</strong>
        <span>Behebe die Hinweise im Strukturcheck.</span>
      </div>
    );
  const resource = parsed as Record<string, unknown>;
  const resourceType = String(resource.resourceType ?? "Resource");
  const summaryFields = Object.entries(resource)
    .filter(([key]) => !["resourceType", "id", "meta", "text"].includes(key))
    .slice(0, 5);
  return (
    <div className="resource-preview">
      <div className="preview-resource-head">
        <div className="preview-resource-icon">
          <FileJson2 size={16} />
        </div>
        <div>
          <strong>{resourceType}</strong>
          <span>
            {resource.id ? `${resourceType}/${resource.id}` : "Neue Ressource"}
          </span>
        </div>
        <span className="preview-ok">
          <Check size={12} /> JSON
        </span>
      </div>
      <div className="preview-resource-body">
        <span className="preview-section-caption">RESSOURCENFELDER</span>
        {summaryFields.map(([key, value]) => (
          <div className="preview-field" key={key}>
            <span>{key}</span>
            <strong>
              {typeof value === "object"
                ? Array.isArray(value)
                  ? `${value.length} Element${value.length === 1 ? "" : "e"}`
                  : "{ … }"
                : String(value)}
            </strong>
          </div>
        ))}
      </div>
      <div className="preview-resource-bottom">
        <span>
          <i /> {Object.keys(resource).length} Felder erkannt
        </span>
        <span>{version} kompatibler Ressourcentyp</span>
      </div>
    </div>
  );
}

export default App;
