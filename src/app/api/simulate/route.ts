import { z } from "zod";
import { NextResponse } from "next/server";
import { simulateLogin } from "@/lib/service";

const requestSchema = z.object({ userId: z.string().trim().min(1) });

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const result = await simulateLogin(body.userId);
    return NextResponse.json({ data: result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Select a seeded test identity." }, { status: 400 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The simulation could not be completed." },
      { status: 400 },
    );
  }
}
