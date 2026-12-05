import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { connectToDatabase } from "./db";
import { modelsByResource, type Entity, type Resource } from "./models";
import { parseResource, slugify } from "./validation";

type PublicEntity = Entity & { _id?: unknown; slug?: string };

function publicRecord<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function recordKey(id: string): Record<string, unknown> {
  return mongoose.isValidObjectId(id) ? { _id: id } : { slug: id };
}

export async function listResource(resource: Resource): Promise<Entity[]> {
  await connectToDatabase();
  const query = modelsByResource[resource].find();
  if (resource === "logs") query.sort({ timestamp: -1 }).limit(250);
  else query.sort({ name: 1 });
  return publicRecord(await query.lean()) as Entity[];
}

export async function createResource(resource: Resource, value: unknown): Promise<Entity> {
  await connectToDatabase();
  const data = parseResource(resource, value);
  const name = String(data.name ?? "");
  const slug = resource === "tenant" ? "northstar-development" : slugify(name);
  if (!slug) throw new Error("Name must contain at least one letter or number");

  if (resource === "tenant") {
    const tenantModel = modelsByResource.tenant;
    const tenant = await tenantModel.findOneAndUpdate(
      { slug },
      { $set: { ...data, slug } },
      { returnDocument: "after", upsert: true, runValidators: true },
    ).lean();
    return publicRecord(tenant);
  }

  if (resource === "applications") {
    data.clientId = `demo_${randomUUID().replaceAll("-", "").slice(0, 20)}`;
  }
  if (resource === "apis" && !data.identifier) {
    data.identifier = `https://api.${slug}.auth0.local`;
  }
  const created = await modelsByResource[resource].create({ ...data, slug });
  const result = publicRecord(created);
  await appendLog({
    event: `${resource}.created`,
    category: "Management",
    outcome: "success",
    description: `Created ${String(data.name)} in ${resource}.`,
  });
  return result;
}

export async function updateResource(resource: Resource, id: string, value: unknown): Promise<Entity | null> {
  await connectToDatabase();
  const data = parseResource(resource, value, true);
  const updated = await modelsByResource[resource].findOneAndUpdate(
    recordKey(id),
    { $set: data },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!updated) return null;
  await appendLog({
    event: `${resource}.updated`,
    category: "Management",
    outcome: "success",
    description: `Updated ${String((updated as PublicEntity).name ?? id)} in ${resource}.`,
  });
  return publicRecord(updated);
}

export async function deleteResource(resource: Resource, id: string): Promise<boolean> {
  if (resource === "logs" || resource === "tenant") throw new Error(`${resource} cannot be deleted`);
  await connectToDatabase();
  const deleted = await modelsByResource[resource].findOneAndDelete(recordKey(id)).lean();
  if (!deleted) return false;
  if (resource === "roles") {
    await modelsByResource.users.updateMany({}, { $pull: { roleIds: String((deleted as PublicEntity).slug) } });
  }
  await appendLog({
    event: `${resource}.deleted`,
    category: "Management",
    outcome: "success",
    description: `Deleted ${String((deleted as PublicEntity).name ?? id)} from ${resource}.`,
  });
  return true;
}

export async function appendLog(input: {
  event: string;
  category: "Authentication" | "Management" | "System";
  outcome: "success" | "failure" | "info";
  description: string;
  userEmail?: string;
}): Promise<Entity> {
  await connectToDatabase();
  const entry = await modelsByResource.logs.create({
    ...input,
    eventId: randomUUID(),
    ip: "127.0.0.1",
    timestamp: new Date(),
  });
  return publicRecord(entry);
}

export async function assignRole(userId: string, roleId: string, assigned: boolean): Promise<Entity | null> {
  await connectToDatabase();
  const user = modelsByResource.users;
  const role = await modelsByResource.roles.findOne(recordKey(roleId)).lean();
  if (!role) throw new Error("Role not found");
  const userQuery = recordKey(userId);
  const update = assigned
    ? { $addToSet: { roleIds: String((role as PublicEntity).slug) } }
    : { $pull: { roleIds: String((role as PublicEntity).slug) } };
  const updated = await user.findOneAndUpdate(userQuery, update, { returnDocument: "after" }).lean();
  if (!updated) return null;
  await appendLog({
    event: assigned ? "user.role_assigned" : "user.role_removed",
    category: "Management",
    outcome: "success",
    description: `${assigned ? "Assigned" : "Removed"} role ${String((role as PublicEntity).name)} for ${String((updated as PublicEntity).email)}.`,
  });
  return publicRecord(updated);
}

export async function simulateLogin(
  userId: string,
): Promise<{ outcome: "success" | "failure"; event: Entity; flowStages: string[] }> {
  await connectToDatabase();
  const user = (await modelsByResource.users.findOne(recordKey(userId)).lean()) as PublicEntity | null;
  if (!user || user.demoIdentity !== true) throw new Error("Choose one of the seeded demo identities");
  const tenant = await modelsByResource.tenant.findOne({ slug: "northstar-development" }).lean() as PublicEntity | null;
  const configuredStages = String(tenant?.loginFlow ?? "login-access-complete")
    .split("-")
    .filter((stage) => ["login", "access", "complete"].includes(stage));
  const enabledActions = await modelsByResource.actions.find({
    enabled: true,
    stage: { $in: configuredStages },
  }).select({ stage: 1 }).lean();
  const flowStages = configuredStages.map((stage) => {
    const actionCount = enabledActions.filter((action) => action.stage === stage).length;
    return `${stage}:${actionCount}`;
  });
  const allowed = user.status === "active";
  const outcome = allowed ? "success" : "failure";
  const event = await appendLog({
    event: allowed ? "simulated_login.succeeded" : "simulated_login.denied",
    category: "Authentication",
    outcome,
    description: allowed
      ? `Local login simulation allowed ${String(user.email)} through ${configuredStages.join(" → ")}. No credentials or tokens were used.`
      : `Local login simulation denied blocked identity ${String(user.email)} during ${configuredStages.join(" → ")}. No credentials or tokens were used.`,
    userEmail: String(user.email),
  });
  if (allowed) {
    await modelsByResource.users.updateOne(recordKey(userId), {
      $inc: { loginCount: 1 },
      $set: { lastLoginAt: new Date() },
    });
  }
  return { outcome, event, flowStages };
}
