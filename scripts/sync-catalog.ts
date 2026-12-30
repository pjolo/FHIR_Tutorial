import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { recommendationTags } from "./recommendation-tags.ts";

export async function syncCatalog() {
  const root = process.cwd();
  const catalogPath = resolve(root, "src/data/resources.json");
  const publicDataPath = resolve(root, "public/data");
  const publicCatalogPath = resolve(publicDataPath, "resources.json");
  const catalog = JSON.parse(await readFile(catalogPath, "utf8")) as {
    catalogs: Record<
      "R4" | "R6",
      Array<Record<string, unknown> & { name: string }>
    >;
    recommendations?: Record<string, string[]>;
  };
  catalog.recommendations = recommendationTags;
  await mkdir(publicDataPath, { recursive: true });
  await writeFile(publicCatalogPath, JSON.stringify(catalog) + "\n");
}
