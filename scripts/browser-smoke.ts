import assert from "node:assert/strict";
import { chromium } from "playwright";

async function main() {
const baseUrl = process.env.SMOKE_URL ?? "http://127.0.0.1:4028";
const executablePath = process.env.CHROME_BIN ?? "/usr/bin/google-chrome";
const browser = await chromium.launch({
  headless: true,
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const browserErrors: string[] = [];

page.on("pageerror", (error) => browserErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") browserErrors.push(message.text());
});

async function visit(path: string, title: string) {
  const response = await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
  assert.equal(response?.status(), 200, `${path} should return HTTP 200`);
  await page.getByRole("heading", { name: title, exact: true }).waitFor();
}

async function createByName(buttonName: string, label: string, value: string) {
  await page.getByRole("button", { name: buttonName, exact: true }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(label).fill(value);
  return dialog;
}

try {
  await visit("/", "Welcome back, Maya");
  assert.equal(await page.locator("input[type=password]").count(), 0, "the console must not collect passwords");
  await page.getByRole("button", { name: "Search identities and events" }).click();
  await page.waitForURL("**/users");
  await page.getByRole("heading", { name: "User management", exact: true }).waitFor();

  const routes = [
    ["/applications", "Applications"],
    ["/apis", "APIs"],
    ["/users", "User management"],
    ["/roles", "Roles & permissions"],
    ["/connections", "Connections"],
    ["/actions", "Actions & flows"],
    ["/logs", "Logs"],
    ["/quickstarts", "Quickstarts"],
    ["/settings", "Tenant settings"],
  ] as const;
  for (const [path, title] of routes) await visit(path, title);

  await visit("/applications", "Applications");
  let dialog = await createByName("Create application", "Application name", "Browser Smoke Web");
  await dialog.getByRole("button", { name: "Create application", exact: true }).click();
  const createdApp = page.locator("tr").filter({ hasText: "Browser Smoke Web" });
  await createdApp.waitFor();
  await createdApp.getByRole("button", { name: "Edit" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Application name").fill("Browser Smoke Web Updated");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  const updatedApp = page.locator("tr").filter({ hasText: "Browser Smoke Web Updated" });
  await updatedApp.waitFor();
  page.once("dialog", (browserDialog) => browserDialog.accept());
  await updatedApp.getByRole("button", { name: "Delete" }).click();
  await updatedApp.waitFor({ state: "detached" });

  await visit("/apis", "APIs");
  dialog = await createByName("Create API", "API name", "Browser Smoke API");
  await dialog.getByRole("button", { name: "Create API", exact: true }).click();
  await page.getByText("https://api.browser-smoke-api.auth0.local").waitFor();

  await visit("/roles", "Roles & permissions");
  dialog = await createByName("Create role", "Role name", "Browser Smoke Role");
  await dialog.getByLabel("Permissions").fill("read:smoke");
  await dialog.getByRole("button", { name: "Create role", exact: true }).click();
  const createdRole = page.locator("tr").filter({ hasText: "Browser Smoke Role" });
  await createdRole.waitFor();
  await createdRole.getByRole("button", { name: "Edit" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Description").fill("Updated by browser smoke test");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await page.getByText("Updated by browser smoke test").waitFor();
  page.once("dialog", (browserDialog) => browserDialog.accept());
  await page.locator("tr").filter({ hasText: "Browser Smoke Role" }).getByRole("button", { name: "Delete" }).click();
  await page.getByText("Browser Smoke Role").waitFor({ state: "detached" });

  await visit("/users", "User management");
  dialog = await createByName("Create user", "Full name", "Browser Smoke User");
  await dialog.getByLabel("Email address").fill("browser.smoke@example.test");
  await dialog.getByRole("button", { name: "Create user", exact: true }).click();
  await page.getByText("browser.smoke@example.test").waitFor();
  const mayaRow = page.locator("tr").filter({ hasText: "maya.chen@example.test" });
  const rolePicker = mayaRow.getByRole("combobox", { name: "Assign a role to Maya Chen" });
  await rolePicker.selectOption("developer");
  const developerChip = mayaRow.getByRole("button", { name: /Developer/ });
  await developerChip.waitFor();
  await developerChip.click();
  await mayaRow.getByRole("combobox", { name: "Assign a role to Maya Chen" }).waitFor();

  const simulator = page.getByRole("combobox", { name: "Select a seeded test identity" });
  await simulator.selectOption({ label: "Maya Chen · active" });
  await page.getByRole("button", { name: "Run simulation" }).click();
  await page.getByText("Simulation allowed").waitFor();
  await simulator.selectOption({ label: "Sam Rivera · blocked" });
  await page.getByRole("button", { name: "Run simulation" }).click();
  await page.getByText("Simulation denied").waitFor();
  const smokeUser = page.locator("tr").filter({ hasText: "browser.smoke@example.test" });
  page.once("dialog", (browserDialog) => browserDialog.accept());
  await smokeUser.getByRole("button", { name: "Delete" }).click();
  await smokeUser.waitFor({ state: "detached" });

  await visit("/connections", "Connections");
  const googleRow = page.locator("tr").filter({ hasText: "Google Workspace" });
  await googleRow.getByRole("button", { name: "Enable" }).click();
  await googleRow.getByText("Enabled").waitFor();
  await googleRow.getByRole("button", { name: "Disable" }).click();
  await googleRow.getByText("Disabled").waitFor();

  await visit("/actions", "Actions & flows");
  const trustedAction = page.locator(".flow-action-row").filter({ hasText: "Trusted device check" });
  await trustedAction.getByRole("button", { name: "Disable Trusted device check" }).click();
  await trustedAction.getByText("Off").waitFor();
  await trustedAction.getByRole("button", { name: "Enable Trusted device check" }).click();
  await trustedAction.getByText("On").waitFor();

  await visit("/logs", "Logs");
  await page.getByRole("combobox").selectOption("failure");
  await page.getByText("simulated_login.denied").first().waitFor();
  await page.getByRole("combobox").selectOption("all");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("simulated_login.succeeded").first().waitFor();

  await visit("/apis", "APIs");
  const smokeApi = page.locator("tr").filter({ hasText: "Browser Smoke API" });
  await smokeApi.waitFor();
  page.once("dialog", (browserDialog) => browserDialog.accept());
  await smokeApi.getByRole("button", { name: "Delete" }).click();
  await smokeApi.waitFor({ state: "detached" });
  assert.deepEqual(browserErrors, [], `browser console should be clean:\n${browserErrors.join("\n")}`);
  console.log("Browser smoke passed: 10 routes, application/API/role/user workflows, assignment, connection/action toggles, allow/deny simulation, filtered logs, and persisted Mongo data.");
} finally {
  await Promise.all([
    page.request.delete(`${baseUrl}/api/applications/browser-smoke-web-updated`).catch(() => null),
    page.request.delete(`${baseUrl}/api/apis/browser-smoke-api`).catch(() => null),
    page.request.delete(`${baseUrl}/api/roles/browser-smoke-role`).catch(() => null),
    page.request.delete(`${baseUrl}/api/users/browser-smoke-user`).catch(() => null),
    page.request.patch(`${baseUrl}/api/connections/google-oauth2`, { data: { enabled: false } }).catch(() => null),
    page.request.patch(`${baseUrl}/api/actions/trusted-device-check`, { data: { enabled: true } }).catch(() => null),
    page.request.post(`${baseUrl}/api/assignments`, { data: { userId: "maya-chen", roleId: "developer", assigned: false } }).catch(() => null),
  ]);
  await browser.close();
}
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
