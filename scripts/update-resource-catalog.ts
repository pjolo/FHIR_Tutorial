import { knownChCoreProfiles } from "./ch-core-profiles.ts";
import { recommendationTags } from "./recommendation-tags.ts";
import { simplifyExample } from "./simplify-example.ts";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { extract } from "tar";
import yauzl from "yauzl";

type ElementInfo = { path: string; min: string; max: string; types: string };
type ElementChange = {
  path: string;
  kind: "added" | "removed" | "changed";
  before?: string;
  after?: string;
};
type CatalogResource = {
  name: string;
  description: string;
  category: string;
  url: string;
  examples?: Array<{ url: string; summary: string }>;
  chCore: boolean;
  sample?: Record<string, unknown>;
  elementChanges?: ElementChange[];
};

type ExampleCatalog = {
  examples: Map<string, Array<{ url: string; summary: string }>>;
  samples: Map<string, Record<string, unknown>>;
};

const r4PackageVersion = "4.0.1";
const r4Index = {
  url: "https://hl7.org/fhir/R4/resourcelist.html",
  docs: "https://hl7.org/fhir/R4/",
};
const r4Examples = {
  url: "https://hl7.org/fhir/R4/examples-json.zip",
  docs: "https://hl7.org/fhir/R4/",
};
const r6Registry = "https://packages2.fhir.org/packages/hl7.fhir.r6.core";
const chCoreVersion = "7.0.0";

const categoryRules: Array<[string, RegExp]> = [
  [
    "Foundation",
    /^(ActivityDefinition|ActorDefinition|ArtifactAssessment|AuditEvent|Basic|Binary|Bundle|CapabilityStatement|CatalogEntry|CompartmentDefinition|DocumentManifest|ExampleScenario|GraphDefinition|ImplementationGuide|MessageDefinition|MessageHeader|OperationDefinition|OperationOutcome|Parameters|SearchParameter|StructureDefinition|StructureMap|Subscription|SubscriptionStatus|SubscriptionTopic)$/,
  ],
  [
    "Terminologie",
    /^(CodeSystem|ConceptMap|NamingSystem|TerminologyCapabilities|ValueSet)$/,
  ],
  ["Sicherheit & Datenschutz", /^(AuditEvent|Consent|Provenance)$/],
  [
    "Geräte & Produkte",
    /^(Device|DeviceAlert|DeviceAssociation|DeviceDefinition|DeviceMetric|DeviceRequest)$/,
  ],
  ["Dokumente", /^(Composition|DocumentReference|DocumentManifest)$/],
  [
    "Personen & Organisationen",
    /^(Endpoint|Group|HealthcareService|Location|Organization|OrganizationAffiliation|Patient|Person|Practitioner|PractitionerRole|RelatedPerson)$/,
  ],
  [
    "Versorgung & Workflow",
    /^(Appointment|AppointmentResponse|CarePlan|CareTeam|Communication|CommunicationRequest|DeviceRequest|Encounter|EpisodeOfCare|Flag|Goal|RequestGroup|RequestOrchestration|Schedule|ServiceRequest|Slot|Task|VerificationResult)$/,
  ],
  [
    "Diagnostik & Befunde",
    /^(AdverseEvent|AllergyIntolerance|BodyStructure|ClinicalImpression|Condition|DetectedIssue|DiagnosticReport|FamilyMemberHistory|Imaging|Media|MolecularSequence|Observation|ObservationDefinition|Procedure|Questionnaire|QuestionnaireResponse|Specimen|SpecimenDefinition)$/,
  ],
  [
    "Medikation & Impfungen",
    /^(AdministrableProductDefinition|BiologicallyDerivedProduct|ClinicalUseDefinition|Ingredient|Immunization|Medication|MedicationAdministration|MedicationDispense|MedicationKnowledge|MedicationRequest|MedicationStatement|MedicinalProduct|MedicinalProductAuthorization|MedicinalProductContraindication|MedicinalProductIndication|MedicinalProductIngredient|MedicinalProductInteraction|MedicinalProductManufactured|MedicinalProductPackaged|MedicinalProductPharmaceutical|MedicinalProductUndesirableEffect|PackagedProductDefinition|ManufacturedItemDefinition|Substance|SubstanceDefinition|SubstancePolymer|SubstanceProtein|SubstanceReferenceInformation|SubstanceSourceMaterial|SubstanceSpecification|NutritionProduct|NutritionOrder)$/,
  ],
  [
    "Abrechnung & Versicherung",
    /^(Account|ChargeItem|ChargeItemDefinition|Claim|ClaimResponse|Coverage|CoverageEligibilityRequest|CoverageEligibilityResponse|EnrollmentRequest|EnrollmentResponse|ExplanationOfBenefit|InsurancePlan|Invoice|PaymentNotice|PaymentReconciliation|Contract)$/,
  ],
  [
    "Forschung & Qualität",
    /^(EffectEvidenceSynthesis|Evidence|EvidenceVariable|Measure|MeasureReport|Research|ResearchDefinition|ResearchElementDefinition|ResearchStudy|ResearchSubject|RiskAssessment|RiskEvidenceSynthesis|TestReport|TestScript)$/,
  ],
  ["FHIR-Basis & Metadaten", /^(CanonicalResource|DomainResource|MetadataResource|Resource)$/],
  ["Planung & Definition", /^(EventDefinition|Library|PlanDefinition)$/],
  ["Versorgungsnachweis", /^(DeviceUseStatement|ImagingSelection|ImagingStudy|Linkage|List|SupplyDelivery|SupplyRequest|VisionPrescription)$/],
  ["Impfempfehlungen", /^(ImmunizationEvaluation|ImmunizationRecommendation)$/],
  ["Hilfs- und Antwortressourcen", /^(GuidanceResponse)$/],
];

function categoryFor(name: string) {
  return (
    categoryRules.find(([, pattern]) => pattern.test(name))?.[0] ?? "Weitere"
  );
}

async function getR6Version() {
  const response = await fetch(r6Registry);
  if (!response.ok) {
    throw new Error(
      `FHIR-R6 Paketindex konnte nicht geladen werden (${response.status})`,
    );
  }
  const metadata = (await response.json()) as {
    "dist-tags"?: { latest?: string };
  };
  const version = metadata["dist-tags"]?.latest;
  if (!version) throw new Error("Aktuelle Version des FHIR-R6-Pakets fehlt");
  return version;
}

function unescapeHtml(value: string) {
  return value
    .replace(/&#(?:x([\da-f]+)|(\d+));/gi, (_, hex: string, decimal: string) =>
      String.fromCodePoint(Number.parseInt(hex ?? decimal, hex ? 16 : 10)),
    )
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, "> &");
}

async function getResourceIndex(url: string, docs: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `FHIR-Index konnte nicht geladen werden (${response.status}): ${url}`,
    );
  }
  const html = await response.text();
  const version =
    html.match(/<title>[^<]*?FHIR v?([\w.-]+)/i)?.[1] ?? "unbekannt";
  const resources = new Map<
    string,
    Omit<
      CatalogResource,
      | "chCore"
      | "category"
      | "elementChanges"
      | "examples"
      | "sample"
      | "recommendationTags"
    >
  >();
  const alphabetical =
    html.match(
      /<div\s+id=["']tabs-2["'][^>]*>([\s\S]*?)(?=<\/div>\s*<div\s+id=["']tabs-3|<\/div>\s*<\/div>)/i,
    )?.[1] ?? "";
  const anchors = alphabetical.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi);

  for (const match of anchors) {
    const attributes = match[1] ?? "";
    const name = unescapeHtml((match[2] ?? "").replace(/<[^>]*>/g, "")).trim();
    const href = /\bhref=["']([^"']+)["']/i.exec(attributes)?.[1];
    const title = /\btitle=["']([^"']*)["']/i.exec(attributes)?.[1];
    if (!href || !/^[A-Z][A-Za-z0-9]+$/.test(name) || resources.has(name)) {
      continue;
    }
    resources.set(name, {
      name,
      description: unescapeHtml(title ?? `FHIR-Ressource ${name}.`)
        .replace(/\s+/g, " ")
        .trim(),
      url: new URL(href, docs).toString(),
    });
  }

  if (resources.size < 80) {
    throw new Error(
      `Unerwartet wenige Ressourcen im FHIR-Index: ${resources.size} (${url})`,
    );
  }
  return { version, resources };
}

async function getPackage(packageId: string, version: string) {
  const response = await fetch(
    `https://packages2.fhir.org/packages/${packageId}/${version}`,
  );
  if (!response.ok) {
    throw new Error(
      `FHIR-Paket ${packageId}#${version} konnte nicht geladen werden (${response.status})`,
    );
  }
  const temp = await mkdtemp(join(tmpdir(), "fhir-package-"));
  const archivePath = join(temp, "package.tgz");
  try {
    await writeFile(archivePath, Buffer.from(await response.arrayBuffer()));
    await extract({ file: archivePath, cwd: temp });
    return { temp, packagePath: join(temp, "package") };
  } catch (error) {
    await rm(temp, { recursive: true, force: true });
    throw error;
  }
}

async function getChCoreTypes() {
  const { temp, packagePath } = await getPackage(
    "ch.fhir.ig.ch-core",
    chCoreVersion,
  );
  try {
    const files = await readdir(packagePath);
    const resourceTypes = new Set<string>();
    for (const file of files.filter(
      (name) =>
        name.startsWith("StructureDefinition-") && name.endsWith(".json"),
    )) {
      const definition = JSON.parse(
        await readFile(join(packagePath, file), "utf8"),
      ) as {
        type?: string;
        kind?: string;
        derivation?: string;
        url?: string;
      };
      if (
        definition.kind === "resource" &&
        definition.derivation === "constraint" &&
        definition.type &&
        definition.url?.startsWith(
          "http://fhir.ch/ig/ch-core/StructureDefinition/",
        )
      ) {
        resourceTypes.add(definition.type);
      }
    }
    return new Set([...resourceTypes, ...knownChCoreProfiles]);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

async function getExamples(url: string, docs: string): Promise<ExampleCatalog> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `FHIR-Beispiele konnten nicht geladen werden (${response.status}): ${url}`,
    );
  }
  const temp = await mkdtemp(join(tmpdir(), "fhir-examples-"));
  const archivePath = join(temp, "examples.zip");
  try {
    await writeFile(archivePath, Buffer.from(await response.arrayBuffer()));
    const examples = new Map<string, Array<{ url: string; summary: string }>>();
    const samples = new Map<string, Record<string, unknown>>();
    await new Promise<void>((resolve, reject) => {
      yauzl.open(archivePath, { lazyEntries: true }, (openError, zipfile) => {
        if (openError || !zipfile) {
          reject(
            openError ??
              new Error("FHIR-Beispielarchiv konnte nicht geöffnet werden"),
          );
          return;
        }
        zipfile.readEntry();
        zipfile.on("entry", (entry) => {
          if (!/-example[^/]*\.json$/i.test(entry.fileName)) {
            zipfile.readEntry();
            return;
          }
          zipfile.openReadStream(entry, (streamError, stream) => {
            if (streamError || !stream) {
              reject(
                streamError ??
                  new Error(
                    `FHIR-Beispiel konnte nicht gelesen werden: ${entry.fileName}`,
                  ),
              );
              return;
            }
            const chunks: Buffer[] = [];
            stream.on("data", (chunk: Buffer) => chunks.push(chunk));
            stream.on("error", reject);
            stream.on("end", () => {
              try {
                const sample = JSON.parse(
                  Buffer.concat(chunks).toString("utf8"),
                ) as Record<string, unknown> & { resourceType?: string };
                const name = sample.resourceType;
                if (name && /^[A-Z][A-Za-z0-9]+$/.test(name)) {
                  const current = examples.get(name) ?? [];
                  if (!samples.has(name)) {
                    samples.set(name, sample);
                  }
                  if (current.length < 5) {
                    current.push({
                      url: new URL(entry.fileName, docs).toString(),
                      summary: entry.fileName,
                    });
                    examples.set(name, current);
                  }
                }
                zipfile.readEntry();
              } catch {
                zipfile.readEntry();
              }
            });
          });
        });
        zipfile.on("end", resolve);
        zipfile.on("error", reject);
      });
    });
    if (examples.size < 40) {
      throw new Error(
        `Unerwartet wenige Beispiel-Ressourcentypen im FHIR-ZIP: ${examples.size}`,
      );
    }
    return { examples, samples };
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

async function getElementMap(packagePath: string) {
  const files = await readdir(packagePath);
  const result = new Map<string, ElementInfo[]>();
  for (const file of files.filter(
    (name) => name.startsWith("StructureDefinition-") && name.endsWith(".json"),
  )) {
    const definition = JSON.parse(
      await readFile(join(packagePath, file), "utf8"),
    ) as {
      type?: string;
      kind?: string;
      snapshot?: {
        element?: Array<{
          path?: string;
          min?: number;
          max?: string;
          type?: Array<{ code?: string }>;
        }>;
      };
    };
    if (
      definition.kind !== "resource" ||
      !definition.type ||
      !definition.snapshot?.element
    ) {
      continue;
    }
    result.set(
      definition.type,
      definition.snapshot.element
        .filter((element) => element.path)
        .map((element) => ({
          path: element.path!,
          min: String(element.min ?? 0),
          max: element.max ?? "*",
          types: [
            ...new Set(
              (element.type ?? [])
                .map((type) => type.code)
                .filter((code): code is string => Boolean(code)),
            ),
          ]
            .sort()
            .join(" | "),
        })),
    );
  }
  return result;
}

function compareElements(
  r4: ElementInfo[],
  r6: ElementInfo[],
): ElementChange[] {
  const oldMap = new Map(r4.map((element) => [element.path, element]));
  const newMap = new Map(r6.map((element) => [element.path, element]));
  const changes: ElementChange[] = [];
  for (const [path, before] of oldMap) {
    const after = newMap.get(path);
    if (!after) {
      changes.push({
        path,
        kind: "removed",
        before: `${before.min}..${before.max}${before.types ? ` · ${before.types}` : ""}`,
      });
    } else if (
      before.min !== after.min ||
      before.max !== after.max ||
      before.types !== after.types
    ) {
      changes.push({
        path,
        kind: "changed",
        before: `${before.min}..${before.max}${before.types ? ` · ${before.types}` : ""}`,
        after: `${after.min}..${after.max}${after.types ? ` · ${after.types}` : ""}`,
      });
    }
  }
  for (const [path, after] of newMap) {
    if (!oldMap.has(path)) {
      changes.push({
        path,
        kind: "added",
        after: `${after.min}..${after.max}${after.types ? ` · ${after.types}` : ""}`,
      });
    }
  }
  return changes.sort((a, b) => a.path.localeCompare(b.path));
}

const r6Version = await getR6Version();
const r6Docs = `https://hl7.org/fhir/${r6Version}/`;
const r6Index = { url: `${r6Docs}resourcelist.html`, docs: r6Docs };
const r6Examples = { url: `${r6Docs}examples-json.zip`, docs: r6Docs };
const [
  r4Catalog,
  r6Catalog,
  r4ExamplesByType,
  r6ExamplesByType,
  chCoreTypes,
  r4Package,
  r6Package,
] = await Promise.all([
  getResourceIndex(r4Index.url, r4Index.docs),
  getResourceIndex(r6Index.url, r6Index.docs),
  getExamples(r4Examples.url, r4Examples.docs),
  getExamples(r6Examples.url, r6Examples.docs),
  getChCoreTypes(),
  getPackage("hl7.fhir.r4.core", r4PackageVersion),
  getPackage("hl7.fhir.r6.core", r6Version),
]);

try {
  const [r4Elements, r6Elements] = await Promise.all([
    getElementMap(r4Package.packagePath),
    getElementMap(r6Package.packagePath),
  ]);
  const r4Names = new Set(r4Catalog.resources.keys());
  const r6Names = new Set(r6Catalog.resources.keys());
  const catalogs: Record<string, CatalogResource[]> = {};

  for (const [version, catalog] of [
    ["R4", r4Catalog],
    ["R6", r6Catalog],
  ] as const) {
    const referenceVersion = version === "R4" ? r6Names : r4Names;
    catalogs[version] = [...catalog.resources.values()]
      .map((resource) => {
        const elementChanges = referenceVersion.has(resource.name)
          ? compareElements(
              r4Elements.get(resource.name) ?? [],
              r6Elements.get(resource.name) ?? [],
            )
          : [];
        return {
          ...resource,
          category: categoryFor(resource.name),
          chCore: version === "R4" && chCoreTypes.has(resource.name),
          examples:
            (version === "R4"
              ? r4ExamplesByType
              : r6ExamplesByType
            ).examples.get(resource.name) ?? [],
          sample: simplifyExample(
            (version === "R4"
              ? r4ExamplesByType
              : r6ExamplesByType
            ).samples.get(resource.name),
          ) as Record<string, unknown> | undefined,
          ...(elementChanges.length ? { elementChanges } : {}),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  const output = {
    generatedAt: new Date().toISOString(),
    sources: {
      R4: {
        url: r4Index.url,
        version: r4Catalog.version,
        package: `hl7.fhir.r4.core#${r4PackageVersion}`,
      },
      R6: {
        url: r6Index.url,
        version: r6Catalog.version,
        package: `hl7.fhir.r6.core#${r6Version}`,
        stability: "Published snapshot; not a final normative release",
      },
      chCore: { url: "https://fhir.ch/ig/ch-core/", version: chCoreVersion },
    },
    recommendations: recommendationTags,
    comparison: {
      method:
        "FHIR core package StructureDefinition snapshots: resource element path, cardinality, and types",
    },
    catalogs,
  };

  const outputPath = "src/data/resources.json";
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`);
  console.log(
    `Katalog erstellt: ${catalogs.R4.length} R4-, ${catalogs.R6.length} R6-Ressourcen; ${chCoreTypes.size} CH-Core-Profile; ${catalogs.R4.filter((resource) => resource.elementChanges?.length).length} Ressourcen mit geänderten Elementen.`,
  );
} finally {
  await Promise.all([
    rm(r4Package.temp, { recursive: true, force: true }),
    rm(r6Package.temp, { recursive: true, force: true }),
  ]);
}
