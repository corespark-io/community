import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { resourceSchema } from "./content/resourceSchema.ts";

const resources = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "./src/data/resources" }),
  schema: resourceSchema,
});

export const collections = { resources };
