import { strict as assert } from "node:assert";
import { test } from "node:test";
import { knownChCoreProfiles } from "../../scripts/ch-core-profiles.ts";
import { readFile } from "node:fs/promises";

type Catalog = {
  catalogs: {
    R4: Array<{ name: string; chCore: boolean }>;
  };
};
const catalog = JSON.parse(
  await readFile(new URL("../data/resources.json", import.meta.url), "utf8"),
) as Catalog;

test("every CH Core 7.0.0 constrained resource is marked in the catalog", () => {
  assert.equal(knownChCoreProfiles.size, 23);
  for (const name of knownChCoreProfiles) {
    assert.equal(
      catalog.catalogs.R4.find((resource) => resource.name === name)?.chCore,
      true,
      `${name} has a CH Core resource profile`,
    );
  }
});
