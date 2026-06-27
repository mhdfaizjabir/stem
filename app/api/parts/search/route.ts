import { partsSearchRequestSchema } from "@/lib/schemas";
import { searchQatarParts } from "@/lib/parts-sourcing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = partsSearchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid parts search request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const result = await searchQatarParts(parsed.data.bom);
  return Response.json(result);
}
