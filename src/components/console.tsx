"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Code2,
  Copy,
  Fingerprint,
  Globe2,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  LogIn,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Workflow,
  X,
} from "lucide-react";
import type { Entity, Resource } from "@/lib/models";

type Row = Entity & {
  _id?: string;
  slug?: string;
  name?: string;
  email?: string;
  description?: string;
  status?: string;
  enabled?: boolean;
  type?: string;
  demoIdentity?: boolean;
  roleIds?: string[];
  permissions?: string[];
  identifier?: string;
  clientId?: string;
  callbackUrls?: string[];
  logoutUrls?: string[];
  allowedOrigins?: string[];
  domains?: string[];
  connection?: string;
  event?: string;
  category?: string;
  outcome?: string;
  userEmail?: string;
  timestamp?: string;
  stage?: string;
  trigger?: string;
  strategy?: string;
  note?: string;
  eventId?: string;
  domain?: string;
  region?: string;
  plan?: string;
  customDomain?: string;
  sessionLifetime?: number;
  loginFlow?: string;
  loginCount?: number;
  lastLoginAt?: string | null;
};

type ResourceData = Partial<Record<Resource, Row[]>>;
const EMPTY_ROWS: Row[] = [];
type Editor = { resource: Resource; row?: Row } | null;
type FieldSpec = {
  key: string;
  label: string;
  kind?: "textarea" | "select" | "list" | "number" | "toggle";
  options?: string[];
  hint?: string;
};

const resourceNames: Resource[] = ["applications", "apis", "users", "roles", "connections", "actions", "logs", "tenant"];

const pages = [
  { section: "overview", label: "Overview", icon: LayoutDashboard, group: "TENANT" },
  { section: "applications", label: "Applications", icon: Box, group: "BUILD" },
  { section: "apis", label: "APIs", icon: Code2, group: "BUILD" },
  { section: "users", label: "User management", icon: UsersRound, group: "IDENTITY" },
  { section: "roles", label: "Roles & permissions", icon: Shield, group: "IDENTITY" },
  { section: "connections", label: "Connections", icon: Fingerprint, group: "IDENTITY" },
  { section: "actions", label: "Actions & flows", icon: Workflow, group: "EXTENSIBILITY" },
  { section: "logs", label: "Logs", icon: Activity, group: "MONITOR" },
  { section: "quickstarts", label: "Quickstarts", icon: BookOpen, group: "RESOURCES" },
  { section: "settings", label: "Tenant settings", icon: Settings2, group: "RESOURCES" },
] as const;

const pageCopy: Record<string, { title: string; subtitle: string; resource?: Resource }> = {
  overview: { title: "Welcome back, Maya", subtitle: "Here’s what’s happening in your tenant today." },
  applications: { title: "Applications", subtitle: "Register and configure apps that use your identity platform.", resource: "applications" },
  apis: { title: "APIs", subtitle: "Define resources and permissions for your protected APIs.", resource: "apis" },
  users: { title: "User management", subtitle: "Browse identities, manage access, and run a safe local simulation.", resource: "users" },
  roles: { title: "Roles & permissions", subtitle: "Bundle permissions into roles and assign them to users.", resource: "roles" },
  connections: { title: "Connections", subtitle: "Choose how users are represented in this demo tenant.", resource: "connections" },
  actions: { title: "Actions & flows", subtitle: "Review safe, local-only stages in your login flow.", resource: "actions" },
  logs: { title: "Logs", subtitle: "A searchable record of tenant management and simulation events.", resource: "logs" },
  quickstarts: { title: "Quickstarts", subtitle: "Get a head start integrating a fictional app with this reference tenant." },
  settings: { title: "Tenant settings", subtitle: "Configure the demo tenant and its local login-flow behavior.", resource: "tenant" },
};

const fields: Partial<Record<Resource, FieldSpec[]>> = {
  applications: [
    { key: "name", label: "Application name" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "type", label: "Application type", kind: "select", options: ["Regular Web App", "Single Page App", "Native"] },
    { key: "callbackUrls", label: "Allowed callback URLs", kind: "list", hint: "Separate multiple URLs with commas." },
    { key: "logoutUrls", label: "Allowed logout URLs", kind: "list", hint: "Separate multiple URLs with commas." },
    { key: "allowedOrigins", label: "Allowed web origins", kind: "list", hint: "Separate multiple origins with commas." },
  ],
  apis: [
    { key: "name", label: "API name" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "identifier", label: "Identifier", hint: "Use a URL such as https://api.example.test." },
    { key: "signingAlgorithm", label: "Signing algorithm", kind: "select", options: ["RS256", "HS256"] },
    { key: "tokenLifetime", label: "Token lifetime (seconds)", kind: "number" },
    { key: "permissions", label: "Permissions", kind: "list", hint: "Separate permission names with commas." },
  ],
  users: [
    { key: "name", label: "Full name" },
    { key: "email", label: "Email address" },
    { key: "username", label: "Username" },
    { key: "status", label: "Directory status", kind: "select", options: ["active", "blocked"] },
    { key: "connection", label: "Connection" },
  ],
  roles: [
    { key: "name", label: "Role name" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "permissions", label: "Permissions", kind: "list", hint: "Separate permission names with commas." },
  ],
  connections: [
    { key: "name", label: "Connection name" },
    { key: "type", label: "Connection type", kind: "select", options: ["Database", "Social", "Enterprise"] },
    { key: "domains", label: "Email domains", kind: "list", hint: "Separate domains with commas." },
    { key: "strategy", label: "Strategy" },
    { key: "note", label: "Configuration note", kind: "textarea" },
    { key: "enabled", label: "Enabled", kind: "toggle" },
  ],
  actions: [
    { key: "name", label: "Action name" },
    { key: "trigger", label: "Trigger", kind: "select", options: ["post-login", "credentials-exchange"] },
    { key: "stage", label: "Flow stage", kind: "select", options: ["login", "access", "complete"] },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "enabled", label: "Enabled", kind: "toggle" },
  ],
  tenant: [
    { key: "name", label: "Tenant name" },
    { key: "domain", label: "Tenant domain" },
    { key: "region", label: "Region" },
    { key: "customDomain", label: "Custom domain" },
    { key: "sessionLifetime", label: "Session lifetime (hours)", kind: "number" },
    { key: "loginFlow", label: "Login flow", kind: "select", options: ["login", "login-access", "login-access-complete"] },
  ],
};

const headings: Record<Resource, string[]> = {
  applications: ["Application", "Type", "Client ID", "Status", "Actions"],
  apis: ["API", "Identifier", "Algorithm", "Permissions", "Actions"],
  users: ["User", "Connection", "Roles", "Status", "Actions"],
  roles: ["Role", "Permissions", "Members", "Actions"],
  connections: ["Connection", "Type", "Domains", "Status", "Actions"],
  actions: ["Action", "Trigger", "Stage", "Status", "Actions"],
  logs: ["Event", "Category", "Description", "User", "Outcome", "Time"],
  tenant: ["Setting", "Value"],
};

const formTitle: Record<Resource, string> = {
  applications: "application",
  apis: "API",
  users: "user",
  roles: "role",
  connections: "connection",
  actions: "action",
  logs: "event",
  tenant: "tenant",
};

const readable = (value: unknown) => (value === undefined || value === null || value === "" ? "—" : String(value));
const itemId = (row: Row) => String(row.slug ?? row._id ?? "");
const labelize = (value: string) => value.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatTime(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.valueOf())
    ? String(value)
    : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function Button({
  children,
  onClick,
  variant = "secondary",
  type = "button",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button className={`button button-${variant}`} type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "blue" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: typeof UsersRound;
  trend?: "up" | "down";
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon"><Icon size={17} /></span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">
        {trend === "up" ? <ArrowUpRight size={14} className="positive" /> : trend === "down" ? <ArrowDownRight size={14} /> : null}
        <span>{detail}</span>
      </div>
    </div>
  );
}

export default function Console({ section }: { section: string }) {
  const router = useRouter();
  const currentPage = pageCopy[section] ?? pageCopy.overview;
  const [data, setData] = useState<ResourceData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState<Editor>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [logFilter, setLogFilter] = useState("all");
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});
  const [simUser, setSimUser] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<{ outcome: string; event: Row; flowStages: string[] } | null>(null);
  const [simError, setSimError] = useState("");
  const [copied, setCopied] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const entries = await Promise.all(
        resourceNames.map(async (resource) => {
          const response = await fetch(`/api/${resource}`);
          const payload = (await response.json()) as { data?: Row[]; error?: string };
          if (!response.ok) throw new Error(payload.error ?? `Could not load ${resource}.`);
          return [resource, payload.data ?? []] as const;
        }),
      );
      setData(Object.fromEntries(entries) as ResourceData);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load tenant data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  const applications = data.applications ?? [];
  const apis = data.apis ?? [];
  const users = data.users ?? [];
  const roles = data.roles ?? [];
  const actions = data.actions ?? [];
  const logs = data.logs ?? EMPTY_ROWS;
  const tenant = data.tenant?.[0];
  const demoUsers = users.filter((user) => user.demoIdentity === true);
  const selectedDemoUser = demoUsers.find((user) => itemId(user) === simUser) ?? demoUsers[0];
  const latestLogs = useMemo(() => logs.slice(0, 5), [logs]);

  function openEditor(resource: Resource, row?: Row) {
    const resourceFields = fields[resource] ?? [];
    const values: Record<string, string> = {};
    for (const field of resourceFields) {
      const value = row?.[field.key];
      values[field.key] = Array.isArray(value) ? value.join(", ") : value === undefined || value === null ? "" : String(value);
    }
    if (!row) {
      if (resource === "applications") values.type = "Single Page App";
      if (resource === "apis") {
        values.signingAlgorithm = "RS256";
        values.tokenLifetime = "86400";
      }
      if (resource === "users") {
        values.status = "active";
        values.connection = "Username-Password-Authentication";
      }
      if (resource === "connections") {
        values.type = "Database";
        values.enabled = "true";
      }
      if (resource === "actions") {
        values.trigger = "post-login";
        values.stage = "login";
        values.enabled = "true";
      }
    }
    setError("");
    setFormValues(values);
    setEditor({ resource, row });
  }

  function makePayload(resource: Resource, values: Record<string, string>) {
    const payload: Record<string, unknown> = {};
    for (const field of fields[resource] ?? []) {
      const value = values[field.key] ?? "";
      if (field.kind === "list") payload[field.key] = value.split(",").map((part) => part.trim()).filter(Boolean);
      else if (field.kind === "number") payload[field.key] = Number(value);
      else if (field.kind === "toggle") payload[field.key] = value === "true";
      else payload[field.key] = value.trim();
    }
    if (resource === "apis" && !payload.identifier) delete payload.identifier;
    return payload;
  }

  async function saveEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    setSaving(true);
    setError("");
    try {
      const id = editor.row ? itemId(editor.row) : "";
      const response = await fetch(`/api/${editor.resource}${id ? `/${encodeURIComponent(id)}` : ""}`, {
        method: id ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(makePayload(editor.resource, formValues)),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not save changes.");
      setEditor(null);
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function removeRow(resource: Resource, row: Row) {
    if (!window.confirm(`Delete “${row.name ?? row.email ?? "this item"}”? This action cannot be undone.`)) return;
    setError("");
    try {
      const response = await fetch(`/api/${resource}/${encodeURIComponent(itemId(row))}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not delete item.");
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete item.");
    }
  }

  async function assignRole(user: Row, roleId: string, assigned: boolean) {
    if (!roleId) return;
    setError("");
    try {
      const response = await fetch("/api/assignments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: itemId(user), roleId, assigned }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not update role.");
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update role.");
    }
  }

  async function runSimulation() {
    if (!selectedDemoUser) {
      setSimError("No seeded test identities are available. Run npm run seed first.");
      return;
    }
    setSimulating(true);
    setSimError("");
    setSimResult(null);
    try {
      const response = await fetch("/api/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: itemId(selectedDemoUser) }),
      });
      const payload = (await response.json()) as {
        data?: { outcome: string; event: Row; flowStages: string[] };
        error?: string;
      };
      if (!response.ok || !payload.data) throw new Error(payload.error ?? "Simulation could not run.");
      setSimResult(payload.data);
      await reload();
    } catch (caught) {
      setSimError(caught instanceof Error ? caught.message : "Simulation could not run.");
    } finally {
      setSimulating(false);
    }
  }

  async function toggleField(resource: Resource, row: Row, field: string) {
    const response = await fetch(`/api/${resource}/${encodeURIComponent(itemId(row))}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ [field]: !row[field] }),
    });
    const payload = (await response.json()) as { error?: string };
    if (!response.ok) setError(payload.error ?? "Could not update the setting.");
    else await reload();
  }

  async function copySnippet(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  }

  function openCreate(resource: Resource) {
    openEditor(resource);
  }

  function visibleLogs() {
    const normalized = query.toLowerCase();
    return logs.filter((log) => {
      const matchesQuery = [log.event, log.description, log.userEmail, log.category].some((value) =>
        String(value ?? "").toLowerCase().includes(normalized),
      );
      return matchesQuery && (logFilter === "all" || log.outcome === logFilter);
    });
  }

  const selectedNav = section === "overview" ? "/" : `/${section}`;

  function renderTable(resource: Resource, items: Row[]) {
    const searchable = items.filter((row) => {
      const text = `${row.name ?? ""} ${row.email ?? ""} ${row.description ?? ""} ${row.identifier ?? ""}`.toLowerCase();
      return text.includes(query.toLowerCase());
    });
    if (loading) {
      return <div className="loading-state"><span className="spinner" /> Loading {formTitle[resource].toLowerCase()} data…</div>;
    }
    if (searchable.length === 0) {
      return (
        <div className="empty-state">
          <div className="empty-icon"><Search size={20} /></div>
          <strong>{query ? "No matching records" : `No ${resource} yet`}</strong>
          <p>{query ? "Try a different search term." : "Create your first item to see it here."}</p>
          {!query && resource !== "logs" && resource !== "tenant" ? (
            <Button variant="primary" onClick={() => openCreate(resource)}><Plus size={15} /> Create {formTitle[resource]}</Button>
          ) : null}
        </div>
      );
    }

    return (
      <div className="table-scroll">
        <table className={`data-table table-${resource}`}>
          <thead><tr>{headings[resource].map((heading) => <th key={heading}>{heading}</th>)}</tr></thead>
          <tbody>
            {searchable.map((row) => {
              const id = itemId(row);
              if (resource === "applications") {
                return (
                  <tr key={id}>
                    <td><div className="primary-cell"><span className="row-icon app-icon"><Box size={16} /></span><span><strong>{row.name}</strong><small>{row.description}</small></span></div></td>
                    <td>{readable(row.type)}</td>
                    <td><code className="mono-chip">{row.clientId}</code></td>
                    <td><Badge tone={row.status === "active" ? "green" : "amber"}>{labelize(String(row.status ?? "active"))}</Badge></td>
                    <td><RowActions onEdit={() => openEditor(resource, row)} onDelete={() => void removeRow(resource, row)} /></td>
                  </tr>
                );
              }
              if (resource === "apis") {
                return (
                  <tr key={id}>
                    <td><div className="primary-cell"><span className="row-icon api-icon"><Code2 size={16} /></span><span><strong>{row.name}</strong><small>{row.description}</small></span></div></td>
                    <td><code className="plain-code">{row.identifier}</code></td>
                    <td><Badge tone="blue">{readable(row.signingAlgorithm)}</Badge></td>
                    <td>{Array.isArray(row.permissions) ? `${row.permissions.length} scopes` : "0 scopes"}</td>
                    <td><RowActions onEdit={() => openEditor(resource, row)} onDelete={() => void removeRow(resource, row)} /></td>
                  </tr>
                );
              }
              if (resource === "users") {
                const userRoles = roles.filter((role) => row.roleIds?.includes(String(role.slug)));
                return (
                  <tr key={id}>
                    <td><div className="primary-cell"><span className="avatar">{initials(String(row.name ?? row.email ?? "U"))}</span><span><strong>{row.name}</strong><small>{row.email}</small></span></div></td>
                    <td><span className="connection-name"><span className="connection-dot" />{row.connection}</span></td>
                    <td>
                      <div className="role-chips">
                        {userRoles.map((role) => <button className="role-chip" key={String(role.slug)} title={`Remove ${role.name}`} onClick={() => void assignRole(row, String(role.slug), false)}>{role.name}<X size={11} /></button>)}
                        {roles.length > userRoles.length ? (
                          <select
                            className="role-select"
                            aria-label={`Assign a role to ${row.name}`}
                            value={selectedRoles[id] ?? ""}
                            onChange={(event) => {
                              const roleId = event.target.value;
                              setSelectedRoles((current) => ({ ...current, [id]: roleId }));
                              if (roleId) void assignRole(row, roleId, true);
                            }}
                          >
                            <option value="">+ Assign</option>
                            {roles.filter((role) => !row.roleIds?.includes(String(role.slug))).map((role) => <option value={String(role.slug)} key={String(role.slug)}>{role.name}</option>)}
                          </select>
                        ) : null}
                      </div>
                    </td>
                    <td><Badge tone={row.status === "active" ? "green" : "red"}>{labelize(String(row.status ?? "active"))}</Badge></td>
                    <td><RowActions onEdit={() => openEditor(resource, row)} onDelete={() => void removeRow(resource, row)} /></td>
                  </tr>
                );
              }
              if (resource === "roles") {
                const members = users.filter((user) => user.roleIds?.includes(String(row.slug))).length;
                return (
                  <tr key={id}>
                    <td><div className="primary-cell"><span className="row-icon role-icon"><Shield size={16} /></span><span><strong>{row.name}</strong><small>{row.description}</small></span></div></td>
                    <td><div className="permission-list">{(row.permissions ?? []).slice(0, 3).map((permission) => <code key={permission}>{permission}</code>)}{(row.permissions?.length ?? 0) > 3 ? <span>+{(row.permissions?.length ?? 0) - 3}</span> : null}</div></td>
                    <td><span className="member-count"><UsersRound size={14} />{members} {members === 1 ? "member" : "members"}</span></td>
                    <td><RowActions onEdit={() => openEditor(resource, row)} onDelete={() => void removeRow(resource, row)} /></td>
                  </tr>
                );
              }
              if (resource === "connections") {
                return (
                  <tr key={id}>
                    <td><div className="primary-cell"><span className="row-icon connection-icon"><Fingerprint size={16} /></span><span><strong>{row.name}</strong><small>{row.strategy || row.note}</small></span></div></td>
                    <td>{readable(row.type)}</td>
                    <td>{row.domains?.join(", ") || "Any email domain"}</td>
                    <td><Badge tone={row.enabled ? "green" : "neutral"}>{row.enabled ? "Enabled" : "Disabled"}</Badge></td>
                    <td><div className="row-action-group"><Button variant="quiet" onClick={() => void toggleField(resource, row, "enabled")}>{row.enabled ? "Disable" : "Enable"}</Button><RowActions onEdit={() => openEditor(resource, row)} onDelete={() => void removeRow(resource, row)} /></div></td>
                  </tr>
                );
              }
              if (resource === "actions") {
                return (
                  <tr key={id}>
                    <td><div className="primary-cell"><span className="row-icon flow-icon"><Workflow size={16} /></span><span><strong>{row.name}</strong><small>{row.description}</small></span></div></td>
                    <td><Badge tone="blue">{labelize(String(row.trigger ?? ""))}</Badge></td>
                    <td><span className="stage-pill">{labelize(String(row.stage ?? ""))}</span></td>
                    <td><Badge tone={row.enabled ? "green" : "neutral"}>{row.enabled ? "Active" : "Inactive"}</Badge></td>
                    <td><div className="row-action-group"><Button variant="quiet" onClick={() => void toggleField(resource, row, "enabled")}>{row.enabled ? "Disable" : "Enable"}</Button><RowActions onEdit={() => openEditor(resource, row)} onDelete={() => void removeRow(resource, row)} /></div></td>
                  </tr>
                );
              }
              return (
                <tr key={id}>
                  <td><div className="event-title"><strong>{row.event}</strong><small>{row.eventId}</small></div></td>
                  <td>{readable(row.category)}</td>
                  <td className="log-description">{row.description}</td>
                  <td>{row.userEmail || "System"}</td>
                  <td><Badge tone={row.outcome === "success" ? "green" : row.outcome === "failure" ? "red" : "neutral"}>{labelize(String(row.outcome ?? "info"))}</Badge></td>
                  <td>{formatTime(row.timestamp)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function renderOverview() {
    const activeUsers = users.filter((user) => user.status === "active").length;
    const successfulSimulations = logs.filter((log) => log.event === "simulated_login.succeeded").length;
    return (
      <>
        <div className="welcome-strip">
          <div className="welcome-copy">
            <div className="eyebrow"><Sparkles size={14} /> DEVELOPER TENANT</div>
            <h2>Build identity into your apps.</h2>
            <p>Your sandbox is ready. Register an application, explore the directory, or test a safe local login flow.</p>
            <div className="welcome-actions"><Link className="button button-primary" href="/applications"><Plus size={15} /> Create an application</Link><Link className="text-link" href="/quickstarts">Explore quickstarts <ArrowRight size={14} /></Link></div>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-core"><Fingerprint size={36} /></div><span className="orbit-node node-a"><ShieldCheck size={17} /></span><span className="orbit-node node-b"><KeyRound size={16} /></span><span className="orbit-node node-c"><UsersRound size={16} /></span>
          </div>
        </div>

        <div className="stat-grid">
          <StatCard label="Applications" value={applications.length} detail="Registered clients" icon={Box} trend="up" />
          <StatCard label="Active users" value={activeUsers} detail={`${users.length} total identities`} icon={UsersRound} trend="up" />
          <StatCard label="APIs" value={apis.length} detail="Protected resources" icon={Code2} />
          <StatCard label="Login events" value={successfulSimulations} detail="Successful simulations" icon={Activity} />
        </div>

        <div className="overview-grid">
          <section className="panel app-panel">
            <div className="panel-heading"><div><h3>Applications</h3><p>Your registered apps in this tenant</p></div><Link href="/applications" className="small-link">View all <ArrowRight size={13} /></Link></div>
            <div className="application-cards">
              {applications.slice(0, 3).map((app, index) => (
                <Link href="/applications" className="application-card" key={itemId(app)}>
                  <span className={`app-mark mark-${index}`}><Box size={18} /></span><span className="app-copy"><strong>{app.name}</strong><small>{app.type}</small></span><ChevronRight size={16} className="muted-icon" />
                </Link>
              ))}
              <button className="application-card create-card" onClick={() => openCreate("applications")}><span className="create-mark"><Plus size={17} /></span><span className="app-copy"><strong>Register application</strong><small>Start a new integration</small></span><ChevronRight size={16} className="muted-icon" /></button>
            </div>
          </section>
          <section className="panel activity-panel">
            <div className="panel-heading"><div><h3>Recent activity</h3><p>Latest tenant events</p></div><Link href="/logs" className="small-link">All logs <ArrowRight size={13} /></Link></div>
            <div className="activity-list">
              {latestLogs.map((log) => <ActivityItem key={String(log.eventId)} log={log} />)}
              {latestLogs.length === 0 && !loading ? <p className="empty-inline">No activity recorded yet.</p> : null}
            </div>
          </section>
        </div>

        <section className="panel simulator-panel">
          <div className="simulator-intro"><div className="simulator-icon"><LogIn size={19} /></div><div><h3>Try a login simulation</h3><p>Test an outcome with a seeded identity. No credentials or real tokens.</p></div></div>
          <div className="simulator-controls">
            <label className="sr-only" htmlFor="sim-user">Select a seeded test identity</label>
            <select id="sim-user" value={selectedDemoUser ? itemId(selectedDemoUser) : ""} onChange={(event) => setSimUser(event.target.value)} disabled={demoUsers.length === 0}>
              {demoUsers.map((user) => <option key={itemId(user)} value={itemId(user)}>{user.name} · {user.status}</option>)}
            </select>
            <Button variant="primary" onClick={() => void runSimulation()} disabled={simulating || demoUsers.length === 0}>{simulating ? <span className="spinner spinner-light" /> : <LogIn size={15} />} {simulating ? "Running…" : "Run simulation"}</Button>
          </div>
          {simError ? <div className="inline-error">{simError}</div> : null}
          {simResult ? <SimulationResult result={simResult} user={selectedDemoUser} /> : <div className="simulation-note"><LockKeyhole size={13} /> Simulation only · no password input · no token issued</div>}
        </section>
      </>
    );
  }

  function renderUsers() {
    return (
      <>
        <div className="callout blue-callout"><span className="callout-icon"><ShieldCheck size={17} /></span><span><strong>Safe identity simulator</strong><small>Run a success or denial scenario using seeded demo identities only. This never collects passwords or creates real authentication tokens.</small></span><a href="#login-simulator">Learn more <ArrowRight size={13} /></a></div>
        <section className="panel resource-panel">
          <div className="panel-heading"><div><h3>Directory</h3><p>{users.length} identities · {users.filter((user) => user.demoIdentity).length} seeded simulator identities</p></div><div className="heading-actions"><SearchInput value={query} onChange={setQuery} placeholder="Search users" /><Button variant="primary" onClick={() => openCreate("users")}><Plus size={15} /> Add user</Button></div></div>
          {renderTable("users", users)}
        </section>
        <section id="login-simulator" className="panel simulator-panel users-simulator">
          <div className="simulator-intro"><div className="simulator-icon"><LogIn size={19} /></div><div><h3>Login simulator</h3><p>Select a seeded test identity to produce a fake local event.</p></div></div>
          <div className="simulator-controls"><select aria-label="Select a seeded test identity" value={selectedDemoUser ? itemId(selectedDemoUser) : ""} onChange={(event) => setSimUser(event.target.value)}><option value="" disabled>Select identity</option>{demoUsers.map((user) => <option key={itemId(user)} value={itemId(user)}>{user.name} · {user.status}</option>)}</select><Button variant="primary" onClick={() => void runSimulation()} disabled={simulating || demoUsers.length === 0}>{simulating ? "Running…" : "Run simulation"}</Button></div>
          <div className="simulation-note"><LockKeyhole size={13} /> Test identities: maya.chen@example.test (allow) and sam.rivera@example.test (deny). No passwords are accepted, stored, or sent.</div>
          {simError ? <div className="inline-error">{simError}</div> : null}
          {simResult ? <SimulationResult result={simResult} user={selectedDemoUser} /> : null}
        </section>
      </>
    );
  }

  function renderActions() {
    const stages = [
      { key: "login", title: "Login", summary: "Before authentication completes", step: "01" },
      { key: "access", title: "Access", summary: "Apply authorization rules", step: "02" },
      { key: "complete", title: "Complete", summary: "After the flow finishes", step: "03" },
    ];
    return (
      <>
        <div className="flow-banner"><div className="flow-banner-icon"><Workflow size={19} /></div><div><strong>Local flow preview</strong><p>Actions here are descriptive toggles only; no code runs and no external authentication is configured.</p></div><Badge tone="blue">Simulation mode</Badge></div>
        <div className="flow-stage-list">
          {stages.map((stage) => {
            const stageActions = actions.filter((action) => action.stage === stage.key);
            return (
              <section className="panel flow-stage" key={stage.key}>
                <div className="stage-marker">{stage.step}</div>
                <div className="stage-content"><div className="panel-heading"><div><h3>{stage.title}</h3><p>{stage.summary}</p></div><Button variant="secondary" onClick={() => openCreate("actions")}><Plus size={14} /> Add action</Button></div>
                  {stageActions.length === 0 ? <p className="empty-inline">No actions in this stage. Add one to describe a flow rule.</p> : stageActions.map((action) => (
                    <div className="flow-action-row" key={itemId(action)}><span className="flow-action-icon"><Workflow size={16} /></span><span className="flow-action-copy"><strong>{action.name}</strong><small>{action.description} · {labelize(String(action.trigger))}</small></span><Badge tone={action.enabled ? "green" : "neutral"}>{action.enabled ? "On" : "Off"}</Badge><button className={`switch ${action.enabled ? "switch-on" : ""}`} aria-label={`${action.enabled ? "Disable" : "Enable"} ${action.name}`} onClick={() => void toggleField("actions", action, "enabled")}><span /></button><RowActions onEdit={() => openEditor("actions", action)} onDelete={() => void removeRow("actions", action)} /></div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </>
    );
  }

  function renderQuickstarts() {
    const app = applications[0];
    const quickstarts = [
      { id: "react", title: "React", description: "Add a sign-in experience to a React single-page app.", icon: "R", color: "quick-react", language: "React" },
      { id: "next", title: "Next.js", description: "Protect routes in a full-stack Next.js application.", icon: "N", color: "quick-next", language: "Next.js" },
      { id: "node", title: "Node.js API", description: "Validate access to a protected API resource.", icon: "JS", color: "quick-node", language: "Node.js" },
      { id: "express", title: "Express", description: "Add authentication middleware to an Express server.", icon: "EX", color: "quick-express", language: "Express" },
    ];
    return (
      <>
        <div className="quickstart-hero"><div className="quickstart-hero-mark"><Code2 size={24} /></div><div><span className="eyebrow">GET STARTED</span><h2>Bring your app to life</h2><p>Follow a step-by-step guide built around the Northstar Web demo client.</p></div><Link href="/applications" className="button button-secondary">Manage applications <ArrowRight size={14} /></Link></div>
        <div className="quickstart-grid">
          {quickstarts.map((quickstart) => (
            <article className="panel quickstart-card" key={quickstart.id}><div className="quickstart-card-top"><span className={`quickstart-logo ${quickstart.color}`}>{quickstart.icon}</span><Badge tone="neutral">Quickstart</Badge></div><h3>{quickstart.title}</h3><p>{quickstart.description}</p><div className="quickstart-actions"><Button variant="quiet" onClick={() => void copySnippet(quickstart.id, JSON.stringify({ domain: tenant?.domain, clientId: app?.clientId, appType: quickstart.language }, null, 2))}>{copied === quickstart.id ? <Check size={14} /> : <Copy size={14} />}{copied === quickstart.id ? "Copied" : "Copy sample config"}</Button><Link className="text-link" href="/applications">View app <ArrowRight size={13} /></Link></div></article>
          ))}
        </div>
        <div className="callout amber-callout"><span className="callout-icon"><CircleHelp size={17} /></span><span><strong>Reference-only quickstarts</strong><small>Snippets contain fictional tenant values. This project does not connect to Auth0 or issue credentials.</small></span></div>
      </>
    );
  }

  function renderSettings() {
    if (!tenant && !loading) {
      return <section className="panel empty-state"><Settings2 size={24} /><strong>Tenant settings are not seeded</strong><p>Run npm run seed to load the Northstar Labs demo tenant.</p></section>;
    }
    return (
      <>
        <div className="settings-top"><div className="tenant-profile"><div className="tenant-avatar"><Fingerprint size={26} /></div><div><span className="eyebrow">DEVELOPER TENANT</span><h2>{tenant?.name ?? "Northstar Labs"}</h2><p>{tenant?.domain ?? "northstar-dev.us.auth0.local"}</p></div><Badge tone="green">Active</Badge></div><Button variant="secondary" onClick={() => tenant && openEditor("tenant", tenant)}><Settings2 size={15} /> Edit settings</Button></div>
        <div className="settings-grid">
          <section className="panel settings-card"><div className="panel-heading"><div><h3>Tenant details</h3><p>General tenant configuration</p></div><Globe2 size={18} className="muted-icon" /></div><SettingRow label="Tenant name" value={tenant?.name} /><SettingRow label="Domain" value={tenant?.domain} code /><SettingRow label="Region" value={tenant?.region} /><SettingRow label="Plan" value={tenant?.plan} /><SettingRow label="Custom domain" value={tenant?.customDomain} code /></section>
          <section className="panel settings-card"><div className="panel-heading"><div><h3>Session & flow</h3><p>Local simulation options</p></div><LockKeyhole size={18} className="muted-icon" /></div><SettingRow label="Session lifetime" value={`${tenant?.sessionLifetime ?? 72} hours`} /><SettingRow label="Login flow" value={labelize(String(tenant?.loginFlow ?? "login-access-complete"))} /><SettingRow label="Actions enabled" value={`${actions.filter((action) => action.enabled).length} of ${actions.length}`} /><SettingRow label="External IdP" value="Not connected" /><SettingRow label="Token issuance" value="Disabled" /></section>
        </div>
        <div className="callout blue-callout"><span className="callout-icon"><ShieldCheck size={17} /></span><span><strong>All configuration is local demo data</strong><small>Settings are stored in MongoDB on this machine. No Auth0 tenant or external login provider is contacted.</small></span></div>
      </>
    );
  }

  function renderResourcePage(resource: Resource) {
    const collection = data[resource] ?? [];
    const title = resource === "logs" ? "Tenant events" : resource === "tenant" ? "Tenant" : `All ${resource}`;
    return (
      <section className="panel resource-panel">
        <div className="panel-heading"><div><h3>{title}</h3><p>{resource === "logs" ? `${logs.length} recent events · newest first` : `${collection.length} ${formTitle[resource].toLowerCase()}${collection.length === 1 ? "" : "s"} configured`}</p></div>
          <div className="heading-actions">{resource === "logs" ? <><SearchInput value={query} onChange={setQuery} placeholder="Search events" /><select className="filter-select" value={logFilter} onChange={(event) => setLogFilter(event.target.value)}><option value="all">All outcomes</option><option value="success">Success</option><option value="failure">Failure</option><option value="info">Info</option></select></> : null}
            {resource !== "logs" && resource !== "tenant" ? <><SearchInput value={query} onChange={setQuery} placeholder={`Search ${resource}`} /><Button variant="primary" onClick={() => openCreate(resource)}><Plus size={15} /> Create {formTitle[resource]}</Button></> : null}
            {resource === "tenant" && tenant ? <Button variant="primary" onClick={() => openEditor("tenant", tenant)}><Settings2 size={15} /> Edit settings</Button> : null}
          </div>
        </div>
        {resource === "actions" ? renderActions() : renderTable(resource, resource === "logs" ? visibleLogs() : collection)}
      </section>
    );
  }

  return (
    <div className="console-shell">
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark"><Fingerprint size={19} /></span><span className="brand-copy"><strong>auth0</strong><small>developer console</small></span></Link>
        <button className="tenant-switcher" onClick={() => router.push("/settings")} aria-label="View tenant settings">
          <span className="tenant-initial">N</span><span className="tenant-switch-copy"><strong>{tenant?.name ?? "Northstar Labs"}</strong><small>{tenant?.domain ?? "northstar-dev.us.auth0.local"}</small></span><ChevronDown size={15} />
        </button>
        <nav className="side-nav" aria-label="Tenant navigation">
          {(["TENANT", "BUILD", "IDENTITY", "EXTENSIBILITY", "MONITOR", "RESOURCES"] as const).map((group) => (
            <div className="nav-group" key={group}><span className="nav-group-title">{group}</span>
              {pages.filter((page) => page.group === group).map((page) => {
                const active = selectedNav === (page.section === "overview" ? "/" : `/${page.section}`);
                const Icon = page.icon;
                return <Link key={page.section} className={`nav-link ${active ? "nav-link-active" : ""}`} href={page.section === "overview" ? "/" : `/${page.section}`}><Icon size={17} strokeWidth={active ? 2.2 : 1.8} /><span>{page.label}</span>{page.section === "logs" ? <span className="nav-count">{logs.length}</span> : null}</Link>;
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom"><div className="support-card"><span className="support-icon"><CircleHelp size={17} /></span><strong>Need a hand?</strong><small>Explore docs and sample guides.</small><Link href="/quickstarts">Browse quickstarts <ArrowRight size={12} /></Link></div><div className="profile-row"><span className="profile-avatar">MC</span><span><strong>Maya Chen</strong><small>Tenant admin</small></span><MoreHorizontal size={17} /></div></div>
      </aside>

      <div className="console-main">
        <header className="topbar"><div className="breadcrumbs"><span>Northstar Labs</span><ChevronRight size={14} /><strong>{currentPage.title === "Welcome back, Maya" ? "Overview" : currentPage.title}</strong></div><div className="topbar-actions"><span className="region-pill"><span /> {tenant?.region ?? "US West"}</span><button className="icon-button" title="Search identities and events" aria-label="Search identities and events" onClick={() => ["applications", "apis", "users", "roles", "connections", "logs"].includes(section) ? document.getElementById("page-search")?.focus() : router.push("/users")}><Search size={17} /></button><Link className="icon-button" href="/quickstarts" title="Quickstarts"><CircleHelp size={17} /></Link><span className="topbar-divider" /><span className="profile-avatar profile-avatar-small" title="Maya Chen">MC</span></div></header>
        <main className="page-content">
          <div className="page-heading"><div><div className="eyebrow">{section === "overview" ? "TENANT OVERVIEW" : `${section.toUpperCase()} / NORTHSTAR LABS`}</div><h1>{currentPage.title}</h1><p>{currentPage.subtitle}</p></div>{currentPage.resource && !["logs", "tenant"].includes(currentPage.resource) ? <Button variant="primary" onClick={() => openCreate(currentPage.resource!)}><Plus size={15} /> Create {formTitle[currentPage.resource]}</Button> : null}</div>
          {error ? <div className="error-banner" role="alert"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div> : null}
          {loading && !Object.keys(data).length ? <div className="first-load"><span className="spinner" /><strong>Connecting to your local tenant…</strong><small>Loading demo configuration from MongoDB.</small></div> : null}
          {!loading && error && !Object.keys(data).length ? <div className="panel connection-error"><Shield size={22} /><h3>Couldn’t load the tenant</h3><p>Make sure local MongoDB is running and demo data has been seeded.</p><Button variant="primary" onClick={() => void reload()}>Retry connection</Button></div> : null}
          {section === "overview" ? renderOverview() : null}
          {section === "users" ? renderUsers() : null}
          {section === "actions" ? renderActions() : null}
          {section === "quickstarts" ? renderQuickstarts() : null}
          {section === "settings" ? renderSettings() : null}
          {currentPage.resource && !["users", "actions", "tenant"].includes(currentPage.resource) ? renderResourcePage(currentPage.resource) : null}
          <footer className="page-footer"><span>Auth0 reference console</span><span>Local simulation only <span className="footer-dot" /></span></footer>
        </main>
      </div>

      {editor ? <EditorModal editor={editor} values={formValues} setValues={setFormValues} saving={saving} onClose={() => setEditor(null)} onSubmit={saveEditor} /> : null}
    </div>
  );
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return <div className="row-actions"><button onClick={onEdit}>Edit</button><button onClick={onDelete} className="delete-action">Delete</button></div>;
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="search-field" htmlFor="page-search"><Search size={14} /><input id="page-search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}

function ActivityItem({ log }: { log: Row }) {
  const positive = log.outcome === "success";
  const isFailure = log.outcome === "failure";
  return <div className="activity-item"><span className={`activity-dot ${positive ? "activity-positive" : isFailure ? "activity-negative" : ""}`}>{positive ? <Check size={11} /> : isFailure ? <X size={11} /> : <Activity size={11} />}</span><span className="activity-copy"><strong>{labelize(String(log.event ?? ""))}</strong><small>{log.description}</small></span><span className="activity-time">{formatTime(log.timestamp)}</span></div>;
}

function SimulationResult({
  result,
  user,
}: {
  result: { outcome: string; event: Row; flowStages: string[] };
  user?: Row;
}) {
  const allowed = result.outcome === "success";
  const stages = result.flowStages.map((stage) => {
    const [name, count] = stage.split(":");
    const actions = Number(count);
    return `${labelize(name)} (${actions} ${actions === 1 ? "action" : "actions"})`;
  });
  return <div className={`simulation-result ${allowed ? "simulation-success" : "simulation-denied"}`} role="status"><span className="simulation-result-icon">{allowed ? <Check size={17} /> : <X size={17} />}</span><span><strong>{allowed ? "Simulation allowed" : "Simulation denied"}</strong><small>{user?.email} · {result.event.eventId}</small><small>Flow stages: {stages.join(" → ") || "Login"} · No password submitted or token generated.</small></span><Badge tone={allowed ? "green" : "red"}>{allowed ? "Success" : "Denied"}</Badge></div>;
}

function SettingRow({ label, value, code = false }: { label: string; value: unknown; code?: boolean }) {
  return <div className="setting-row"><span>{label}</span>{code ? <code>{readable(value)}</code> : <strong>{readable(value)}</strong>}</div>;
}

function EditorModal({
  editor,
  values,
  setValues,
  saving,
  onClose,
  onSubmit,
}: {
  editor: NonNullable<Editor>;
  values: Record<string, string>;
  setValues: (value: Record<string, string>) => void;
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const resourceFields = fields[editor.resource] ?? [];
  const isEditing = Boolean(editor.row);
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="editor-modal" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <div className="modal-heading"><div><span className="eyebrow">{isEditing ? "EDIT CONFIGURATION" : "NEW CONFIGURATION"}</span><h2 id="editor-title">{isEditing ? "Edit" : "Create"} {formTitle[editor.resource]}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button></div>
        <form onSubmit={onSubmit}>
          <div className="modal-fields">
            {resourceFields.map((field) => (
              <label className={`form-field ${field.kind === "toggle" ? "form-toggle" : ""}`} key={field.key}>
                <span>{field.label}</span>
                {field.kind === "select" ? <select required value={values[field.key] ?? field.options?.[0] ?? ""} onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}>{field.options?.map((option) => <option value={option} key={option}>{labelize(option)}</option>)}</select>
                  : field.kind === "textarea" || field.kind === "list" ? <textarea required={field.key === "name" || field.key === "permissions"} rows={field.kind === "list" ? 2 : 3} value={values[field.key] ?? ""} onChange={(event) => setValues({ ...values, [field.key]: event.target.value })} placeholder={field.kind === "list" ? "value-one, value-two" : ""} />
                    : field.kind === "toggle" ? <span className="toggle-field"><input type="checkbox" checked={(values[field.key] ?? "true") === "true"} onChange={(event) => setValues({ ...values, [field.key]: String(event.target.checked) })} /><span>Enabled in this demo tenant</span></span>
                      : <input required={field.key === "name" || field.key === "email" || field.key === "domain" || field.key === "region"} type={field.key === "email" ? "email" : field.kind === "number" ? "number" : "text"} min={field.kind === "number" ? "5" : undefined} value={values[field.key] ?? ""} onChange={(event) => setValues({ ...values, [field.key]: event.target.value })} placeholder={field.hint ?? ""} />}
                {field.hint && field.kind !== "list" ? <small>{field.hint}</small> : null}
              </label>
            ))}
          </div>
          <div className="modal-note"><LockKeyhole size={13} /> This reference app stores demo configuration locally. It does not create secrets.</div>
          <div className="modal-actions"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={saving}>{saving ? <span className="spinner spinner-light" /> : null}{saving ? "Saving…" : isEditing ? "Save changes" : `Create ${formTitle[editor.resource]}`}</Button></div>
        </form>
      </section>
    </div>
  );
}
