// src/lib/devnetProof.ts
// Solana Devnet'e, bütçe motorunun hesapladığı boyutta GERÇEK bir v1 işlemi gönderir.
// Gereken paket: @solana/kit 8.0.0 veya üstü (npm install @solana/kit@^8)
// Not: @solana/web3.js 1.x v1 işlem OLUŞTURUP GÖNDEREMEZ, bu yüzden kullanılmıyor.

import {
  address,
  appendTransactionMessageInstruction,
  compileTransaction,
  createKeyPairSignerFromPrivateKeyBytes,
  createSolanaRpc,
  createTransactionMessage,
  devnet,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  getTransactionEncoder,
  lamports,
  pipe,
  setTransactionMessageComputeUnitLimit,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  setTransactionMessageLoadedAccountsDataSizeLimit,
  signTransactionMessageWithSigners,
} from "@solana/kit";
import {
  SIGNATURE_ALGORITHMS,
  SOLANA_V1_MAX_BYTES,
  calculateBudget,
  getLocalizedAlgorithmLabel,
  type AlgorithmId,
  type KeyMode,
  type Locale,
  type PayloadId,
} from "./quantumBudget";

const CUSTOM_DEVNET_RPC = process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC?.trim();

export const DEVNET_RPC_URL = CUSTOM_DEVNET_RPC || "https://api.devnet.solana.com";
export const DEVNET_RPC_URLS = [
  ...(CUSTOM_DEVNET_RPC ? [CUSTOM_DEVNET_RPC] : []),
  "https://api.devnet.solana.com",
  "https://solana-devnet.g.alchemy.com/v2/demo",
] as const;
export const FAUCET_URL = "https://faucet.solana.com";

const MEMO_PROGRAM_ADDRESS = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
const KEY_STORAGE_NAME = "solana-v1-quantum-packer:devnet-test-key";

// Bakiye eşiği: 5.000 lamport ücret + hesabın rent-exempt kalması için pay (0.001 SOL).
const MIN_BALANCE_LAMPORTS = 1000000;
const LAMPORTS_PER_SOL_NUM = 1000000000;
// v1 işlemlerde bu iki limit varsayılan olarak 0'dır, açıkça verilmezse işlem reddedilir.
const COMPUTE_UNIT_LIMIT = 1400000;
const LOADED_ACCOUNTS_DATA_LIMIT = 262144; // 256 KiB
const CONFIRM_TRIES = 30; // 30 x 1 sn

export type ProofInput = {
  algorithmId: AlgorithmId;
  payloadId: PayloadId;
  keyMode: KeyMode;
  customText?: string;
  useWorstCaseSignature?: boolean;
  locale?: Locale;
};

export type ProofSuccess = {
  ok: true;
  signature: string;
  targetBytes: number;
  actualBytes: number;
  explorerUrl: string;
  address: string;
};

export type ProofFailure = {
  ok: false;
  kind: "overflow" | "balance" | "network";
  message: string;
  suggestions: string[];
  address?: string;
};

export type ProofResult = ProofSuccess | ProofFailure;

function createRpcClient(url: string) {
  const targetUrl =
    typeof window !== "undefined"
      ? new URL("/api/devnet-rpc", window.location.origin).toString()
      : url;
  return createSolanaRpc(devnet(targetUrl));
}

async function runWithRpc<T>(
  fn: (rpc: ReturnType<typeof createRpcClient>) => Promise<T>
): Promise<T> {
  if (typeof window !== "undefined") {
    return fn(createRpcClient(DEVNET_RPC_URL));
  }
  let lastError: unknown;
  for (const rpcUrl of DEVNET_RPC_URLS) {
    try {
      return await fn(createRpcClient(rpcUrl));
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

function errorText(e: unknown): string {
  if (e instanceof Error) {
    const parts: string[] = [e.message];
    const anyErr = e as Error & {
      cause?: unknown;
      context?: { logs?: unknown; [k: string]: unknown };
    };
    if (anyErr.cause) {
      parts.push("cause: " + errorText(anyErr.cause));
    }
    if (anyErr.context) {
      if (Array.isArray(anyErr.context.logs) && anyErr.context.logs.length > 0) {
        parts.push("logs: " + anyErr.context.logs.join(" | "));
      } else {
        const ctx = JSON.stringify(anyErr.context, (_k, v) =>
          typeof v === "bigint" ? v.toString() : v
        );
        if (ctx && ctx !== "{}") parts.push("context: " + ctx);
      }
    }
    return parts.join(" — ");
  }
  return String(e);
}

function solText(lamportsValue: bigint): string {
  return (Number(lamportsValue) / LAMPORTS_PER_SOL_NUM).toFixed(4) + " SOL";
}

export function explorerUrlFor(signature: string): string {
  return "https://explorer.solana.com/tx/" + signature + "?cluster=devnet";
}

// Test anahtarı: 32 baytlık tohum localStorage'da tutulur. SADECE Devnet için, gerçek para koyma.
export async function getTestSigner() {
  let seed: Uint8Array | null = null;
  try {
    const saved = localStorage.getItem(KEY_STORAGE_NAME);
    if (saved) {
      const arr = JSON.parse(saved) as number[];
      if (arr.length === 32) seed = new Uint8Array(arr);
    }
  } catch {
    // localStorage yok veya bozuk: yeni anahtar üretilecek
  }
  if (!seed) {
    seed = crypto.getRandomValues(new Uint8Array(32));
    try {
      localStorage.setItem(KEY_STORAGE_NAME, JSON.stringify(Array.from(seed)));
    } catch {
      // kaydedilemedi: anahtar sadece bu oturumda geçerli
    }
  }
  return createKeyPairSignerFromPrivateKeyBytes(seed);
}

export async function getDevnetBalance(addressText: string): Promise<bigint> {
  const res = await fetch(
    `/api/devnet-balance?address=${encodeURIComponent(addressText)}`,
    { cache: "no-store" }
  );
  const data = (await res.json()) as { lamports?: string; error?: string };
  if (!res.ok || !data.lamports) {
    throw new Error(data.error || "Balance fetch failed");
  }
  return BigInt(data.lamports);
}

// Devnet faucet'i sık sık sınır koyar veya RPC üzerinden kapatır. Hata olursa FAUCET_URL'e yönlendir.
export async function requestDevnetAirdrop(addressText: string): Promise<string> {
  let lastError: unknown;

  for (const rpcUrl of DEVNET_RPC_URLS) {
    try {
      const rpc = createRpcClient(rpcUrl);
      const sig = await rpc
        .requestAirdrop(address(addressText), lamports(BigInt(LAMPORTS_PER_SOL_NUM)))
        .send();

      for (let i = 0; i < 15; i++) {
        try {
          const { value } = await rpc.getSignatureStatuses([sig]).send();
          const status = value[0];
          if (
            status &&
            !status.err &&
            (status.confirmationStatus === "confirmed" ||
              status.confirmationStatus === "finalized")
          ) {
            break;
          }
        } catch {
          // geçici durum sorgu hatası beklemeye devam eder
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      return sig;
    } catch (e) {
      lastError = e;
    }
  }

  const raw = errorText(lastError);
  throw new Error(
    `RPC airdrop kullanılamıyor (${raw}). Lütfen ${FAUCET_URL} üzerinden Devnet SOL isteyin.`
  );
}

// Memo programına giden, istenen uzunlukta (ASCII 'Q') veri yüklü talimat.
function makeMemoInstruction(memoLength: number) {
  const data = new Uint8Array(memoLength);
  data.fill(81);
  return { programAddress: address(MEMO_PROGRAM_ADDRESS), data };
}

function buildMessage(
  signer: Awaited<ReturnType<typeof getTestSigner>>,
  latestBlockhash: { blockhash: string; lastValidBlockHeight: bigint },
  memoLength: number
) {
  return pipe(
    createTransactionMessage({ version: 1 }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) =>
      setTransactionMessageLifetimeUsingBlockhash(
        latestBlockhash as Parameters<typeof setTransactionMessageLifetimeUsingBlockhash>[0],
        m
      ),
    (m) => setTransactionMessageComputeUnitLimit(COMPUTE_UNIT_LIMIT, m),
    (m) => setTransactionMessageLoadedAccountsDataSizeLimit(LOADED_ACCOUNTS_DATA_LIMIT, m),
    (m) => appendTransactionMessageInstruction(makeMemoInstruction(memoLength), m)
  );
}

// İşlemin ağdaki gerçek bayt boyutu (imza alanı dahil).
function measureBytes(
  signer: Awaited<ReturnType<typeof getTestSigner>>,
  latestBlockhash: { blockhash: string; lastValidBlockHeight: bigint },
  memoLength: number
): number {
  const message = buildMessage(signer, latestBlockhash, memoLength);
  return getTransactionEncoder().encode(compileTransaction(message)).length;
}

function overflowSuggestions(input: ProofInput): string[] {
  const list: string[] = [];
  const custom = input.customText || "";
  const worstCase = Boolean(input.useWorstCaseSignature);
  const locale: Locale = input.locale || "tr";

  if (input.keyMode === "full") {
    const withKeyId = calculateBudget(
      input.algorithmId,
      input.payloadId,
      "key-id",
      custom,
      worstCase
    );
    if (withKeyId.status !== "overflow") {
      list.push(
        locale === "en"
          ? "Use a 32-byte key reference (Key-ID): total becomes " + withKeyId.totalBytes + " bytes."
          : "32 bayt anahtar referansı (Key-ID) kullan: toplam " + withKeyId.totalBytes + " bayt olur."
      );
    }
  }

  const fits: { label: string; total: number }[] = [];
  for (const algo of SIGNATURE_ALGORITHMS) {
    if (!algo.quantumResistant || algo.id === input.algorithmId) continue;
    const r = calculateBudget(algo.id, input.payloadId, input.keyMode, custom, worstCase);
    if (r.status !== "overflow") {
      fits.push({
        label: getLocalizedAlgorithmLabel(algo, locale),
        total: r.totalBytes,
      });
    }
  }
  fits.sort((a, b) => a.total - b.total);
  for (const f of fits.slice(0, 2)) {
    list.push(
      locale === "en"
        ? "Switch to " + f.label + ": total becomes " + f.total + " bytes."
        : f.label + " algoritmasına geç: toplam " + f.total + " bayt olur."
    );
  }

  if (list.length === 0) {
    list.push(
      locale === "en"
        ? "Reduce payload size or split the signature across multiple transactions."
        : "İşlem yükünü küçült veya imzayı birden fazla işleme böl."
    );
  }
  return list;
}

export async function sendBudgetProof(input: ProofInput): Promise<ProofResult> {
  const locale: Locale = input.locale || "tr";
  const budget = calculateBudget(
    input.algorithmId,
    input.payloadId,
    input.keyMode,
    input.customText || "",
    Boolean(input.useWorstCaseSignature)
  );

  let currentAddress: string | undefined;
  try {
    const signer = await getTestSigner();
    currentAddress = signer.address;
  } catch {
    currentAddress = undefined;
  }

  // 1) OVERFLOW KİLİDİ: ağa hiçbir şey gönderilmez, hata simüle edilir.
  if (budget.status === "overflow") {
    return {
      ok: false,
      kind: "overflow",
      address: currentAddress,
      message:
        locale === "en"
          ? "Transaction too large: " +
            budget.totalBytes +
            " > " +
            SOLANA_V1_MAX_BYTES +
            " (" +
            budget.overflowBytes +
            " bytes over). Nothing was sent to Devnet; this error is simulated."
          : "Transaction too large: " +
            budget.totalBytes +
            " > " +
            SOLANA_V1_MAX_BYTES +
            " (" +
            budget.overflowBytes +
            " bayt aşım). Ağ bu işlemi reddederdi. " +
            "Bu hata simüle edildi, ağa hiçbir şey gönderilmedi.",
      suggestions: overflowSuggestions(input),
    };
  }

  try {
    const signer = await getTestSigner();
    const addr = signer.address;
    currentAddress = addr;

    // 2) BAKİYE KONTROLÜ
    const balance = await getDevnetBalance(addr);
    if (balance < BigInt(MIN_BALANCE_LAMPORTS)) {
      return {
        ok: false,
        kind: "balance",
        address: addr,
        message:
          locale === "en"
            ? "Insufficient Devnet balance: " +
              solText(balance) +
              ". At least " +
              solText(BigInt(MIN_BALANCE_LAMPORTS)) +
              " is required."
            : "Devnet bakiyesi yetersiz: " +
              solText(balance) +
              ". En az " +
              solText(BigInt(MIN_BALANCE_LAMPORTS)) +
              " gerekli.",
        suggestions:
          locale === "en"
            ? [
                "Send Devnet SOL to this address: " + addr,
                "Faucet: " + FAUCET_URL + " (network: Devnet)",
                "Or request an airdrop; public Devnet RPC frequently rate-limits airdrops.",
              ]
            : [
                "Bu adrese Devnet SOL gönder: " + addr,
                "Faucet: " + FAUCET_URL + " (ağ: Devnet)",
                "Ya da requestDevnetAirdrop() ile airdrop iste; public Devnet sık sık sınır koyar.",
              ],
      };
    }

    // 3) HEDEF BAYTA GÖRE MEMO UZUNLUĞUNU BUL
    const { value: latestBlockhash } = await runWithRpc((rpc) =>
      rpc.getLatestBlockhash().send()
    );

    const target = budget.totalBytes;
    let memoLength = 0;
    let size = measureBytes(signer, latestBlockhash, memoLength);
    // İşlemin temel başlık/imza/hesap boyutu hedeften büyükse memoLength 0 kalır ve gerçek boyut korunur.
    if (size < target) {
      for (let i = 0; i < 4; i++) {
        const diff = target - size;
        if (diff === 0) break;
        memoLength = Math.max(0, memoLength + diff);
        size = measureBytes(signer, latestBlockhash, memoLength);
      }
    }
    if (size > SOLANA_V1_MAX_BYTES) {
      return {
        ok: false,
        kind: "overflow",
        address: addr,
        message:
          locale === "en"
            ? "Transaction too large: " +
              size +
              " > " +
              SOLANA_V1_MAX_BYTES +
              " (including transaction header)."
            : "Transaction too large: " +
              size +
              " > " +
              SOLANA_V1_MAX_BYTES +
              " (işlem başlığı dahil).",
        suggestions: overflowSuggestions(input),
      };
    }

    // 4) İMZALA, GÖNDER, ONAYI BEKLE
    const signed = await signTransactionMessageWithSigners(
      buildMessage(signer, latestBlockhash, memoLength)
    );
    const signature = getSignatureFromTransaction(signed);
    const wire = getBase64EncodedWireTransaction(signed);

    await runWithRpc((rpc) =>
      rpc.sendTransaction(wire, { encoding: "base64", preflightCommitment: "confirmed" }).send()
    );

    for (let i = 0; i < CONFIRM_TRIES; i++) {
      const { value } = await runWithRpc((rpc) =>
        rpc.getSignatureStatuses([signature]).send()
      );
      const status = value[0];
      if (status) {
        if (status.err) {
          const errText = JSON.stringify(status.err, (_k, v) =>
            typeof v === "bigint" ? v.toString() : v
          );
          return {
            ok: false,
            kind: "network",
            address: addr,
            message:
              locale === "en"
                ? "Transaction failed on-chain: " + errText
                : "İşlem zincirde hata verdi: " + errText,
            suggestions: [],
          };
        }
        if (
          status.confirmationStatus === "confirmed" ||
          status.confirmationStatus === "finalized"
        ) {
          return {
            ok: true,
            signature,
            targetBytes: target,
            actualBytes: size,
            explorerUrl: explorerUrlFor(signature),
            address: addr,
          };
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    return {
      ok: false,
      kind: "network",
      address: addr,
      message:
        locale === "en"
          ? "No confirmation within 30 seconds. The transaction may still land on-chain: " +
            explorerUrlFor(signature)
          : "30 saniyede onay gelmedi. İşlem yine de zincire girmiş olabilir: " +
            explorerUrlFor(signature),
      suggestions: [
        locale === "en"
          ? "Open the Explorer link and check transaction status."
          : "Explorer bağlantısını açıp durumu kontrol et.",
      ],
    };
  } catch (e) {
    const text = errorText(e);
    const hints: string[] = [];
    if (text.indexOf("MaxLoadedAccountsDataSizeExceeded") >= 0) {
      hints.push(
        locale === "en"
          ? "Increase LOADED_ACCOUNTS_DATA_LIMIT in devnetProof.ts."
          : "LOADED_ACCOUNTS_DATA_LIMIT değerini artır (devnetProof.ts)."
      );
    }
    if (text.indexOf("429") >= 0 || text.toLowerCase().indexOf("too many requests") >= 0) {
      hints.push(
        locale === "en"
          ? "Hit public Devnet RPC rate limit; wait briefly and retry."
          : "Public Devnet RPC sınırına takıldın, biraz bekleyip tekrar dene."
      );
    }
    return {
      ok: false,
      kind: "network",
      address: currentAddress,
      message:
        locale === "en"
          ? "Devnet transaction failed: " + text
          : "Devnet işlemi başarısız: " + text,
      suggestions: hints,
    };
  }
}