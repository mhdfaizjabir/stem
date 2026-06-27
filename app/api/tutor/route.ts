import { tutorRequestSchema } from "@/lib/schemas";
import { runTutor } from "@/lib/tutor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = tutorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid tutor request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const response = await runTutor(parsed.data);
  return Response.json(response);
}
