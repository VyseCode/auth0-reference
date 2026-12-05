import { connectToDatabase } from "../src/lib/db";
import { seedFixtures } from "../src/lib/fixtures";
import { modelsByResource, type Resource } from "../src/lib/models";

async function seed(): Promise<void> {
  await connectToDatabase();
  for (const [resourceName, items] of Object.entries(seedFixtures)) {
    const resource = resourceName as Resource;
    const collection = modelsByResource[resource];
    for (const item of items ?? []) {
      const field = resource === "logs" ? "eventId" : "slug";
      const key = item[field];
      if (typeof key !== "string") throw new Error(`Seed fixture for ${resource} is missing ${field}`);
      await collection.updateOne({ [field]: key }, { $setOnInsert: item }, { upsert: true });
    }
  }

  const counts = await Promise.all(
    Object.entries(modelsByResource).map(async ([resource, collection]) => [
      resource,
      await collection.countDocuments(),
    ] as const),
  );
  console.log("Auth0 reference demo data is ready:");
  for (const [resource, count] of counts) console.log(`  ${resource}: ${count}`);
}

seed()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  });
