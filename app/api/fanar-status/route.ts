import { isFanarConfigured, getFanarConfig } from "@/lib/fanar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Reports whether Fanar is configured. NEVER returns the API key itself. */
export async function GET() {
  const configured = isFanarConfigured();
  const { model, baseUrl } = getFanarConfig();
  return Response.json({
    configured,
    model: configured ? model : null,
    baseUrl: configured ? baseUrl : null,
  });
}
