import { z } from "zod";
import { NextResponse } from "next/server";
import { assignRole } from "@/lib/service";

const assignmentSchema = z.object({
  userId: z.string().trim().min(1),
  roleId: z.string().trim().min(1),
  assigned: z.boolean(),
});

export async function POST(request: Request) {
  try {
    const body = assignmentSchema.parse(await request.json());
    const user = await assignRole(body.userId, body.roleId, body.assigned);
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
    return NextResponse.json({ data: user });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Choose a user and role.", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update role assignment." },
      { status: 400 },
    );
  }
}
