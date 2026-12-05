import { model, models, Schema, type Model } from "mongoose";

export type Entity = Record<string, unknown>;
export type Resource =
  | "applications"
  | "apis"
  | "users"
  | "roles"
  | "connections"
  | "actions"
  | "logs"
  | "tenant";

const timestamps = { timestamps: true, versionKey: false } as const;

function register(name: string, schema: Schema): Model<Entity> {
  const existing = models[name] as Model<Entity> | undefined;
  return existing ?? (model(name, schema) as unknown as Model<Entity>);
}

const applicationSchema = new Schema<Entity>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    type: { type: String, enum: ["Regular Web App", "Single Page App", "Native"], required: true },
    clientId: { type: String, required: true, unique: true },
    callbackUrls: { type: [String], default: [] },
    logoutUrls: { type: [String], default: [] },
    allowedOrigins: { type: [String], default: [] },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
  },
  timestamps,
);

const apiSchema = new Schema<Entity>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    identifier: { type: String, required: true, unique: true },
    signingAlgorithm: { type: String, enum: ["RS256", "HS256"], default: "RS256" },
    tokenLifetime: { type: Number, min: 60, max: 86400, default: 86400 },
    permissions: { type: [String], default: [] },
  },
  timestamps,
);

const userSchema = new Schema<Entity>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, default: "" },
    picture: { type: String, default: "" },
    status: { type: String, enum: ["active", "blocked"], default: "active" },
    connection: { type: String, default: "Username-Password-Authentication" },
    roleIds: { type: [String], default: [] },
    demoIdentity: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: null },
    loginCount: { type: Number, default: 0 },
  },
  timestamps,
);

const roleSchema = new Schema<Entity>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    permissions: { type: [String], default: [] },
  },
  timestamps,
);

const connectionSchema = new Schema<Entity>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["Database", "Social", "Enterprise"], required: true },
    enabled: { type: Boolean, default: true },
    domains: { type: [String], default: [] },
    strategy: { type: String, default: "" },
    note: { type: String, default: "" },
  },
  timestamps,
);

const actionSchema = new Schema<Entity>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    trigger: { type: String, enum: ["post-login", "credentials-exchange"], required: true },
    stage: { type: String, enum: ["login", "access", "complete"], required: true },
    enabled: { type: Boolean, default: true },
    description: { type: String, default: "" },
    order: { type: Number, default: 1 },
  },
  timestamps,
);

const logSchema = new Schema<Entity>(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    event: { type: String, required: true },
    category: { type: String, enum: ["Authentication", "Management", "System"], default: "System" },
    outcome: { type: String, enum: ["success", "failure", "info"], default: "info" },
    description: { type: String, required: true },
    userEmail: { type: String, default: "" },
    ip: { type: String, default: "127.0.0.1" },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  timestamps,
);

const tenantSchema = new Schema<Entity>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    domain: { type: String, required: true },
    region: { type: String, required: true },
    plan: { type: String, default: "Developer" },
    customDomain: { type: String, default: "" },
    sessionLifetime: { type: Number, min: 5, max: 10080, default: 72 },
    loginFlow: { type: String, enum: ["login", "login-access", "login-access-complete"], default: "login-access-complete" },
  },
  timestamps,
);

export const modelsByResource: Record<Resource, Model<Entity>> = {
  applications: register("Application", applicationSchema),
  apis: register("ApiResource", apiSchema),
  users: register("DirectoryUser", userSchema),
  roles: register("Role", roleSchema),
  connections: register("Connection", connectionSchema),
  actions: register("FlowAction", actionSchema),
  logs: register("AuditEvent", logSchema),
  tenant: register("TenantConfig", tenantSchema),
};
