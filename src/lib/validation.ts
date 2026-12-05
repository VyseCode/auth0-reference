import { z } from "zod";
import type { Resource } from "./models";

const name = z.string().trim().min(2, "Use at least 2 characters").max(80);
const shortText = z.string().trim().max(280).optional().default("");
const stringList = z.array(z.string().trim().min(1).max(240)).max(20).optional().default([]);

const schemas = {
  applications: z.object({
    name,
    description: shortText,
    type: z.enum(["Regular Web App", "Single Page App", "Native"]).default("Single Page App"),
    callbackUrls: stringList,
    logoutUrls: stringList,
    allowedOrigins: stringList,
    status: z.enum(["active", "disabled"]).default("active"),
  }),
  apis: z.object({
    name,
    description: shortText,
    identifier: z.string().trim().url().max(240).optional(),
    signingAlgorithm: z.enum(["RS256", "HS256"]).default("RS256"),
    tokenLifetime: z.coerce.number().int().min(60).max(86400).default(86400),
    permissions: stringList,
  }),
  users: z.object({
    name,
    email: z.string().trim().email().max(254),
    username: z.string().trim().max(80).optional().default(""),
    picture: z.string().trim().url().optional().or(z.literal("")).default(""),
    status: z.enum(["active", "blocked"]).default("active"),
    connection: z.string().trim().min(1).max(80).default("Username-Password-Authentication"),
    roleIds: z.array(z.string().trim().min(1)).max(20).optional().default([]),
  }),
  roles: z.object({
    name,
    description: shortText,
    permissions: stringList,
  }),
  connections: z.object({
    name,
    type: z.enum(["Database", "Social", "Enterprise"]).default("Database"),
    enabled: z.coerce.boolean().default(true),
    domains: stringList,
    strategy: z.string().trim().max(80).optional().default(""),
    note: shortText,
  }),
  actions: z.object({
    name,
    trigger: z.enum(["post-login", "credentials-exchange"]).default("post-login"),
    stage: z.enum(["login", "access", "complete"]).default("login"),
    enabled: z.coerce.boolean().default(true),
    description: shortText,
    order: z.coerce.number().int().min(1).max(99).default(1),
  }),
  tenant: z.object({
    name: z.string().trim().min(2).max(80),
    domain: z.string().trim().min(3).max(120),
    region: z.string().trim().min(2).max(80),
    plan: z.string().trim().min(2).max(40).default("Developer"),
    customDomain: z.string().trim().max(120).optional().default(""),
    sessionLifetime: z.coerce.number().int().min(5).max(10080).default(72),
    loginFlow: z.enum(["login", "login-access", "login-access-complete"]).default("login-access-complete"),
  }),
} as const;

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function parseResource(resource: Resource, value: unknown, partial = false): Record<string, unknown> {
  if (resource === "logs") throw new Error("Audit events are read-only");
  const schema = schemas[resource];
  const parsed = partial ? schema.partial().parse(value) : schema.parse(value);
  if (Object.keys(parsed).length === 0) throw new Error("Provide at least one field to update");
  return parsed as Record<string, unknown>;
}
