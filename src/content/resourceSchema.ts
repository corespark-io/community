import { z } from "astro/zod";
import { RESOURCE_CATEGORIES, RESOURCE_COUNTIES } from "../consts.ts";

const httpUrl = z.url().refine((u) => /^https?:\/\//i.test(u), "must be an http(s) URL");

const categories = Object.keys(RESOURCE_CATEGORIES) as [string, ...string[]];
const counties = Object.keys(RESOURCE_COUNTIES) as [string, ...string[]];

export const resourceSchema = z.object({
  name: z.string().min(1),
  category: z.enum(categories),
  counties: z.array(z.enum(counties)).min(1),
  address: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  phone: z.string().optional(),
  website: httpUrl.optional(),
  email: z.string().optional(),
  hours: z.string().optional(),
  description: z.string().min(1),
  eligibilityNotes: z.string().optional(),
  populations: z.array(z.string()).optional(),
  programLength: z.string().optional(),
  cost: z.string().optional(),
  source: z.object({ name: z.string().min(1), url: httpUrl.optional() }),
});

export type ResourceData = z.infer<typeof resourceSchema>;
