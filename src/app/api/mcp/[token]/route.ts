import { handleRpc, userForMcpToken } from "@/lib/mcp";

export const maxDuration = 30;

type Ctx = { params: Promise<{ token: string }> };

/**
 * MCP endpoint (Streamable HTTP, stateless): one JSON-RPC message per POST, answered with JSON.
 * Add it in Claude → Settings → Connectors → Add custom connector, with the URL from Connections.
 */
export async function POST(req: Request, { params }: Ctx) {
  const me = await userForMcpToken((await params).token);
  if (!me) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Unknown or revoked Life OS connector link" } }, { status: 401 });
  const body = await req.json().catch(() => undefined);
  if (body === undefined) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleRpc(me, m)))).filter(Boolean);
    return out.length ? Response.json(out) : new Response(null, { status: 202 });
  }
  const out = await handleRpc(me, body);
  return out ? Response.json(out) : new Response(null, { status: 202 });
}

/** No server-initiated stream: this server only answers requests. */
export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

export function DELETE() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
