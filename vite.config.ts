import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { gzipSync } from "node:zlib";
import { syncCatalog } from "./scripts/sync-catalog.ts";
import { resolve } from "node:path";

export default defineConfig({
  base: process.env.GITHUB_ACTIONS
    ? `/${process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "FHIR_Tutorial"}/`
    : "/",
  plugins: [
    react(),
    {
      name: "fhir-catalog-sync",
      async buildStart() {
        await syncCatalog();
      },
      generateBundle(_, bundle) {
        const asset = Object.values(bundle).find(
          (item) =>
            item.type === "asset" && item.fileName.endsWith("resources.json"),
        );
        if (asset?.type === "asset") {
          const bytes =
            typeof asset.source === "string"
              ? Buffer.from(asset.source)
              : Buffer.from(asset.source);
          this.info(
            `FHIR catalogue: ${Math.round(bytes.length / 1024)} kB raw, ${Math.round(gzipSync(bytes).byteLength / 1024)} kB gzip`,
          );
        }
      },
      async configureServer(server) {
        await syncCatalog();
        server.watcher.add(
          resolve(import.meta.dirname, "src/data/resources.json"),
        );
        server.watcher.on("change", async (path) => {
          if (
            path === resolve(import.meta.dirname, "src/data/resources.json")
          ) {
            await syncCatalog();
          }
        });
      },
    },
  ],
});
