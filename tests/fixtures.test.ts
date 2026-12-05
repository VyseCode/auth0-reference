import assert from "node:assert/strict";
import test from "node:test";
import { seedFixtures } from "../src/lib/fixtures";

test("the source-controlled tenant fixture has stable resource counts and unique keys", () => {
  assert.equal(seedFixtures.applications?.length, 3);
  assert.equal(seedFixtures.apis?.length, 2);
  assert.equal(seedFixtures.users?.length, 6);
  assert.equal(seedFixtures.roles?.length, 4);
  assert.equal(seedFixtures.connections?.length, 3);
  assert.equal(seedFixtures.actions?.length, 3);
  assert.equal(seedFixtures.logs?.length, 5);
  assert.equal(seedFixtures.tenant?.length, 1);

  for (const [resource, records] of Object.entries(seedFixtures)) {
    const key = resource === "logs" ? "eventId" : "slug";
    const values = (records ?? []).map((record) => record[key]);
    assert.equal(new Set(values).size, values.length, `${resource} keys should be unique`);
  }
});

test("simulator identities are fictional and no fixture stores credential material", () => {
  const users = seedFixtures.users ?? [];
  assert.ok(users.every((user) => user.demoIdentity === true));
  assert.ok(users.every((user) => String(user.email).endsWith("example.test")));

  const sensitiveKeys = new Set(["password", "clientsecret", "secret", "accesstoken", "refreshtoken"]);
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    for (const [key, nested] of Object.entries(value)) {
      assert.equal(sensitiveKeys.has(key.toLowerCase()), false, `fixture key "${key}" must not store credentials`);
      visit(nested);
    }
  };
  visit(seedFixtures);
});
