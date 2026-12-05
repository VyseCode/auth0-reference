import { z } from "zod";
import { NextResponse } from "next/server";
import { createResource, listResource } from "@/lib/service";
import type { Resource } from "@/lib/models";

const resourceNames = new Set<Resource>([
  "applications",
  "apis",
  "users",
  "roles",
  "connections",
  "actions",
  "logs",
  "tenant",
]);

function isResource(value: string): value is Resource {
  return resourceNames.has(value as Resource);
}

function errorResponse(error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json({ error: "Please review the highlighted fields.", issues: error.issues }, { status: 400 });
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
    return NextResponse.json({ error: "An item with that name or identifier already exists." }, { status: 409 });
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "Something went wrong." },
    { status: 400 },
  );
}

export async function GET(_request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!isResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  try {
    return NextResponse.json({ data: await listResource(resource) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ resource: string }> }) {
  const { resource } = await context.params;
  if (!isResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  if (resource === "logs") return NextResponse.json({ error: "Audit events are read-only." }, { status: 405 });
  try {
    return NextResponse.json({ data: await createResource(resource, await request.json()) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
