import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";

export async function GET() {
  try {
    await connectToDatabase();
    return NextResponse.json({ status: "ok", database: "auth0_ref", mode: "local reference simulation" });
  } catch {
    return NextResponse.json(
      { status: "error", database: "auth0_ref", message: "Local MongoDB is unavailable." },
      { status: 503 },
    );
  }
}
