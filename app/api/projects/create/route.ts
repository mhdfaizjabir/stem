import { projectBriefInputSchema } from "@/lib/schemas";
import { runOrchestrator } from "@/lib/orchestrator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = projectBriefInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid project brief.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const session = await runOrchestrator(parsed.data);
    return Response.json({ session });
  } catch (err) {
    return Response.json(
      {
        error: "Failed to build the project.",
        detail: err instanceof Error ? err.message : "unknown",
      },
      { status: 500 },
    );
  }
}
