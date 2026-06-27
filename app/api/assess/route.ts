import { assessRequestSchema } from "@/lib/schemas";
import { runAssessment } from "@/lib/assessment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = assessRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid assess request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const response = await runAssessment(parsed.data);
  return Response.json(response);
}
