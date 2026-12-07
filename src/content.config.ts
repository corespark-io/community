import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { resourceSchema } from "./content/resourceSchema.ts";

const resources = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "./src/data/resources" }),
  schema: resourceSchema,
});

const guides = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/guides" }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(159),
    updated: z.coerce.date(),
    sources: z.array(z.object({ name: z.string(), url: z.url() })).min(1),
    related: z.array(z.string()).default([]),
  }),
});

export const collections = { resources, guides };
