import { NextRequest, NextResponse } from "next/server";
import { address, createSolanaRpc, devnet } from "@solana/kit";

const RPC_URLS = [
  "https://api.devnet.solana.com",
  "https://solana-devnet.g.alchemy.com/v2/demo",
];

export async function GET(req: NextRequest) {
  const addr = req.nextUrl.searchParams.get("address");
  if (!addr) {
    return NextResponse.json({ error: "Missing address" }, { status: 400 });
  }

  let lastError: unknown;
  for (const url of RPC_URLS) {
    try {
      const rpc = createSolanaRpc(devnet(url));
      const { value } = await rpc.getBalance(address(addr)).send();
      return NextResponse.json({ lamports: value.toString() });
    } catch (err) {
      lastError = err;
    }
  }

  return NextResponse.json(
    { error: lastError instanceof Error ? lastError.message : "RPC fetch failed" },
    { status: 502 }
  );
}
