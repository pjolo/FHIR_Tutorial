import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

type ExampleLink = { url: string; summary: string };
type CatalogResource = {
  name: string;
  description: string;
  category: string;
  url: string;
  chCore: boolean;
  examples: ExampleLink[];
  sample?: { resourceType?: string };
  recommendationTags?: string[];
  elementChanges?: Array<{ path: string; kind: string }>;
};
type Catalog = {
  sources: Record<string, { url: string; version: string; stability?: string }>;
  catalogs: Record<"R4" | "R6", CatalogResource[]>;
  recommendations: Record<string, string[]>;
};

const catalog = JSON.parse(
  await readFile(new URL("../data/resources.json", import.meta.url), "utf8"),
) as Catalog;

test("catalog metadata tracks R4, R6, and CH Core versions", () => {
  assert.equal(catalog.sources.R4.version, "4.0.1");
  assert.match(catalog.sources.R6.version, /^6\.0\.0-/);
  assert.equal(catalog.sources.chCore.version, "7.0.0");
  assert.ok(catalog.sources.R6.stability);
});

test("R4 and R6 resource types are unique and examples use the matching resourceType", () => {
  for (const version of ["R4", "R6"] as const) {
    const resources = catalog.catalogs[version];
    assert.ok(resources.length > 100);
    assert.equal(
      new Set(resources.map((resource) => resource.name)).size,
      resources.length,
    );
    for (const resource of resources) {
      assert.ok(resource.description.length > 0);
      assert.ok(resource.category.length > 0);
      for (const example of resource.examples) {
        assert.ok(
          example.url.startsWith(
            catalog.sources[version].url.replace("resourcelist.html", ""),
          ),
        );
        assert.ok(example.summary.length > 0);
      }
      if (resource.sample)
        assert.equal(resource.sample.resourceType, resource.name);
    }
  }
});

test("CH Core markers are based on published CH Core resource profiles", () => {
  const r4 = new Map(
    catalog.catalogs.R4.map((resource) => [resource.name, resource]),
  );
  for (const name of [
    "Patient",
    "Condition",
    "Organization",
    "Practitioner",
    "MedicationRequest",
    "Immunization",
    "DocumentReference",
  ]) {
    assert.equal(
      r4.get(name)?.chCore,
      true,
      `${name} should be marked in CH Core`,
    );
  }
  assert.equal(r4.get("Observation")?.chCore, false);
  assert.equal(r4.get("Appointment")?.chCore, false);
  assert.ok(catalog.catalogs.R6.every((resource) => !resource.chCore));
});

test("R4/R6 element diffs identify real structural changes", () => {
  const patient = catalog.catalogs.R4.find(
    (resource) => resource.name === "Patient",
  );
  const observation = catalog.catalogs.R4.find(
    (resource) => resource.name === "Observation",
  );
  assert.ok(
    patient?.elementChanges?.some(
      (change) => change.path === "Patient.contact.additionalName",
    ),
  );
  assert.ok(
    observation?.elementChanges?.some(
      (change) => change.path === "Observation.bodyStructure",
    ),
  );
});
