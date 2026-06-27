import { diagnoseRequestSchema } from "@/lib/schemas";
import { runDiagnosis } from "@/lib/diagnosis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = diagnoseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid diagnose request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const response = runDiagnosis(parsed.data);
  return Response.json(response);
}
