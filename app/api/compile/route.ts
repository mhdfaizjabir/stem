import { compileRequestSchema } from "@/lib/schemas";
import { compileGeneratedSketch } from "@/lib/arduino-cli";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = compileRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid compile request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const result = await compileGeneratedSketch({
    code: parsed.data.spec.code.source,
    filename: parsed.data.spec.code.filename,
    boardTarget: parsed.data.spec.board.fqbn,
    boardName: parsed.data.spec.board.name,
  });
  return Response.json(result);
}
