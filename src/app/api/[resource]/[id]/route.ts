import { z } from "zod";
import { NextResponse } from "next/server";
import { deleteResource, updateResource } from "@/lib/service";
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

export async function PATCH(request: Request, context: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await context.params;
  if (!isResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  if (resource === "logs") return NextResponse.json({ error: "Audit events are read-only." }, { status: 405 });
  try {
    const data = await updateResource(resource, id, await request.json());
    if (!data) return NextResponse.json({ error: "Item not found." }, { status: 404 });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await context.params;
  if (!isResource(resource)) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  if (resource === "logs" || resource === "tenant") {
    return NextResponse.json({ error: "This resource cannot be deleted." }, { status: 405 });
  }
  try {
    const deleted = await deleteResource(resource, id);
    if (!deleted) return NextResponse.json({ error: "Item not found." }, { status: 404 });
    return NextResponse.json({ data: { id, deleted: true } });
  } catch (error) {
    return errorResponse(error);
  }
}
