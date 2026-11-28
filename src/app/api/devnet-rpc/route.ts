import { NextRequest, NextResponse } from "next/server";

const FALLBACK_RPCS = [
  process.env.SOLANA_DEVNET_RPC_URL?.trim(),
  process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC?.trim(),
  "https://api.devnet.solana.com",
  "https://solana-devnet.g.alchemy.com/v2/demo",
].filter((u): u is string => Boolean(u && u.length > 0));

export async function POST(req: NextRequest) {
  let bodyText: string;
  try {
    bodyText = await req.text();
  } catch {
    return NextResponse.json({ error: "Invalid JSON-RPC payload" }, { status: 400 });
  }

  let lastErrorText = "RPC proxy failed";
  let lastStatus = 502;

  for (const rpcUrl of FALLBACK_RPCS) {
    try {
      const upstream = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyText,
        cache: "no-store",
      });

      const text = await upstream.text();
      if (upstream.ok) {
        return new NextResponse(text, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      lastStatus = upstream.status;
      lastErrorText = text || `HTTP ${upstream.status}`;
    } catch (err) {
      lastErrorText = err instanceof Error ? err.message : String(err);
    }
  }

  return NextResponse.json(
    { error: lastErrorText },
    { status: lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502 }
  );
}
