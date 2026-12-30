import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getRecommendationMatches } from "../../scripts/recommendation-search.ts";
import { recommendationTags } from "../../scripts/recommendation-tags.ts";

const resources = [
  {
    name: "Patient",
    description:
      "Demographics and administrative information about a person receiving care.",
  },
  {
    name: "Observation",
    description: "Measurements and simple assertions about a patient.",
  },
  {
    name: "Condition",
    description:
      "A clinical condition, problem, diagnosis, or clinical concept.",
  },
  {
    name: "Encounter",
    description: "An interaction between a patient and healthcare provider.",
  },
  {
    name: "ServiceRequest",
    description:
      "A request for a service such as diagnostic investigations or treatments.",
  },
  {
    name: "MedicationRequest",
    description: "An order or request for supply of medication.",
  },
];
const synonyms = {
  Patient: ["stammdaten", "patientendaten"],
  Observation: [
    "messung",
    "messwert",
    "laborwert",
    "vitalzeichen",
    "blutdruck",
  ],
  Condition: ["diagnose", "erkrankung"],
  Encounter: ["behandlungskontakt", "konsultation"],
  ServiceRequest: ["untersuchung anfordern", "überweisung"],
  MedicationRequest: ["verordnung", "rezept"],
};

test("German user stories recommend relevant resources with reasons", () => {
  const matches = getRecommendationMatches(
    resources,
    "Ich möchte Laborwerte und Vitalzeichen übermitteln",
    synonyms,
    recommendationTags,
  );
  assert.equal(matches[0]?.resource.name, "Observation");
  assert.ok(matches[0]?.reasons.includes("vitalzeichen"));
});

test("recommendation search filters prompt words and matches patient data", () => {
  assert.deepEqual(
    getRecommendationMatches(
      resources,
      "ich möchte daten erfassen",
      synonyms,
      recommendationTags,
    ),
    [],
  );
  assert.equal(
    getRecommendationMatches(
      resources,
      "Patientendaten verwalten",
      synonyms,
      recommendationTags,
    )[0]?.resource.name,
    "Patient",
  );
});

test("recommendation matching distinguishes requests from clinical results", () => {
  const matches = getRecommendationMatches(
    resources,
    "diagnostische Untersuchung anfordern",
    synonyms,
    recommendationTags,
  );
  assert.equal(matches[0]?.resource.name, "ServiceRequest");
});
