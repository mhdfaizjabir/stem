import { simulateRequestSchema } from "@/lib/schemas";
import { prepareWokwiProject, runWokwiSimulation } from "@/lib/wokwi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = simulateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid simulation request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { action, sessionId, spec } = parsed.data;
  const result =
    action === "run"
      ? await runWokwiSimulation(spec, sessionId)
      : await prepareWokwiProject({
          sessionId,
          diagramJson: spec.wokwiDiagram,
          sketchSource: spec.code.source,
        });

  return Response.json(result);
}
