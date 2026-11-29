"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  SOLANA_V1_MAX_BYTES,
  KEY_HASH_REF_BYTES,
  SIGNATURE_ALGORITHMS,
  PAYLOAD_PRESETS,
  calculateBudget,
  type AlgorithmId,
  type PayloadId,
  type KeyMode,
  type BudgetResult,
} from "@/lib/quantumBudget";

import {
  getTestSigner,
  getDevnetBalance,
  requestDevnetAirdrop,
  sendBudgetProof,
  FAUCET_URL,
  type ProofResult,
} from "@/lib/devnetProof";

/* -------------------------------------------------------
   TRANSLATIONS
------------------------------------------------------- */

const translations = {
  tr: {
    title: "Solana v1 Kuantum Paket & Bütçe Test Aracı",
    subtitle: "Kuantum dayanıklı imzaların Solana üzerindeki gerçek etkisini keşfedin",
    configuration: "Konfigürasyon",
    algorithm: "İmza Algoritması",
    algorithmHint: "Kuantum dayanıklı veya klasik imza algoritması",
    payload: "İşlem Tipi (Payload)",
    payloadHint: "Taşınacak işlem yükünün tipi",
    keyId: "32 Bayt Kayıtlı Anahtar Referansı (Key-ID)",
    fullKey: "Tam Açık Anahtar",
    saving: "Key-ID sayesinde",
    saved: "bayt tasarruf sağlanıyor.",
    quantumReady: "Kuantum Güvenliğin Solana'da Yeni Çağı",
    budget: "4.096 Bayt Bütçe Durumu",
    fits: "Sığıyor",
    critical: "Kritik Sınır",
    overflow: "Taşıyor",
    signature: "İmza Boyutu",
    publicKey: "Açık Anahtar / Key-ID Boyutu",
    payloadSize: "İşlem Yükü (Payload)",
    remaining: "Kalan",
    excess: "Taşan Alan",
    comparison: "Algoritma Karşılaştırma Tablosu",
    source: "arXiv:2611.34229",
    algorithmName: "Algoritma",
    signatureColumn: "İmza B",
    keyColumn: "Anahtar B",
    total: "Toplam B",
    status: "v1 Durumu",
    speed: "Doğrulama Hızı (µs)",
    compatible: "Uygun",
    tight: "Kritik",
    tooLarge: "Taşıyor",
    details: "Detayları Gör",
    collapse: "Daha Az Göster",
    devnet: "Solana Devnet Kanıtı",
    devnetDescription: "İşleminizi Solana Devnet'e gönderin ve sonucu gerçek zamanlı görün.",
    send: "Solana Devnet'e Gönder ve Kanıtla",
    sending: "İşlem gönderiliyor...",
    wallet: "Test Cüzdanı Adresi",
    balance: "Bakiye",
    refresh: "Yenile",
    airdrop: "Airdrop İste",
    success: "İşlem Başarılı!",
    successDescription: "İşleminiz Solana Devnet üzerinde başarıyla onaylandı.",
    hash: "Transaction Hash",
    actualBytes: "Gerçekleşen Bayt",
    targetBytes: "Hedef Bayt",
    explorer: "Solana Explorer (Devnet)",
    overflowTitle: "Transaction too large",
    overflowDescription: "İşlem 4.096 bayt sınırını aştığı için Devnet'e gönderilmedi.",
    suggestion: "Çözüm önerileri",
    balanceError: "Bakiye yetersiz",
    networkError: "Ağ bağlantısı hatası",
    faucet: "Solana Devnet Faucet",
    noWallet: "Test cüzdanı yükleniyor...",
    noResult: "Henüz bir Devnet kanıtı oluşturulmadı.",
    awaiting: "Devnet Kanıt Bekleniyor",
    footer: "Solana • Kuantum Teknolojisi • Daha Güvenli Bir Gelecek",
    reference: "Kayıtlı anahtar referansı",
    classic: "Klasik",
    quantumResistant: "Kuantum Dayanıklı",
    hybrid: "Hibrit",
    copy: "Kopyala",
    copied: "Kopyalandı",
    copyFailed: "Kopyalama başarısız oldu.",
    memo: "Özel Memo Metni",
    memoPlaceholder: "Özel memo metninizi buraya yazın...",
    bytes: "Bayt",
    tableNote:
      "Tablo, seçili işlem yükü ve anahtar moduna göre canlı hesaplanır. Toplam = imza + anahtar + işlem yükü.",
    airdropSuccess: "Airdrop isteği gönderildi. Bakiye yenileniyor.",
    airdropError: "Airdrop isteği başarısız oldu.",
    budgetOverflow: "Bu konfigürasyon Solana v1 sınırına sığmıyor.",
    budgetCritical: "İşlem sınıra yakın. Kullanılabilir alan oldukça düşük.",
    noAddress: "Cüzdan adresi alınamadı.",
    sugAlgo: "Daha küçük imza boyutuna sahip bir algoritma seçin.",
    sugKey: "Tam açık anahtar yerine 32 bayt Key-ID kullanın.",
    sugPayload: "İşlem yükünü veya özel Memo metnini azaltın.",
  },

  en: {
    title: "Solana v1 Quantum Packet & Budget Test Tool",
    subtitle: "Explore the real impact of quantum-resistant signatures on Solana",
    configuration: "Configuration",
    algorithm: "Signature Algorithm",
    algorithmHint: "Quantum-resistant or classical signature algorithm",
    payload: "Transaction Type (Payload)",
    payloadHint: "The type of transaction payload to carry",
    keyId: "32-Byte Registered Key Reference (Key-ID)",
    fullKey: "Full Public Key",
    saving: "Key-ID saves",
    saved: "bytes.",
    quantumReady: "A New Era of Quantum Security on Solana",
    budget: "4,096-Byte Budget Status",
    fits: "Fits",
    critical: "Critical Limit",
    overflow: "Overflow",
    signature: "Signature Size",
    publicKey: "Public Key / Key-ID Size",
    payloadSize: "Transaction Payload",
    remaining: "Remaining",
    excess: "Overflow",
    comparison: "Algorithm Comparison Table",
    source: "arXiv:2611.34229",
    algorithmName: "Algorithm",
    signatureColumn: "Signature B",
    keyColumn: "Key B",
    total: "Total B",
    status: "v1 Status",
    speed: "Verification Speed (µs)",
    compatible: "Compatible",
    tight: "Critical",
    tooLarge: "Overflow",
    details: "View Details",
    collapse: "Show Less",
    devnet: "Solana Devnet Proof",
    devnetDescription: "Send your transaction to Solana Devnet and see the result in real time.",
    send: "Send to Solana Devnet & Verify",
    sending: "Sending transaction...",
    wallet: "Test Wallet Address",
    balance: "Balance",
    refresh: "Refresh",
    airdrop: "Request Airdrop",
    success: "Transaction Successful!",
    successDescription: "Your transaction was successfully confirmed on Solana Devnet.",
    hash: "Transaction Hash",
    actualBytes: "Actual Bytes",
    targetBytes: "Target Bytes",
    explorer: "Solana Explorer (Devnet)",
    overflowTitle: "Transaction too large",
    overflowDescription: "The transaction exceeded the 4,096-byte limit and was not sent to Devnet.",
    suggestion: "Suggestions",
    balanceError: "Insufficient balance",
    networkError: "Network connection error",
    faucet: "Solana Devnet Faucet",
    noWallet: "Loading test wallet...",
    noResult: "No Devnet proof has been created yet.",
    awaiting: "Awaiting Devnet Proof",
    footer: "Solana • Quantum Technology • A More Secure Future",
    reference: "Registered key reference",
    classic: "Classical",
    quantumResistant: "Quantum Resistant",
    hybrid: "Hybrid",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed.",
    memo: "Custom Memo Text",
    memoPlaceholder: "Enter your custom memo text...",
    bytes: "Bytes",
    tableNote:
      "The table is computed live from the selected payload and key mode. Total = signature + key + payload.",
    airdropSuccess: "Airdrop request sent. Refreshing balance.",
    airdropError: "Airdrop request failed.",
    budgetOverflow: "This configuration exceeds the Solana v1 limit.",
    budgetCritical: "The transaction is close to the limit. Available space is low.",
    noAddress: "Wallet address could not be retrieved.",
    sugAlgo: "Choose an algorithm with a smaller signature.",
    sugKey: "Use a 32-byte Key-ID instead of the full public key.",
    sugPayload: "Reduce the payload or custom Memo text.",
  },
};

const payloadTranslations: Record<PayloadId, { tr: string; en: string }> = {
  "sol-transfer": { tr: "Basit SOL Transferi", en: "Simple SOL Transfer" },
  "spl-transfer": { tr: "SPL Token Transferi", en: "SPL Token Transfer" },
  "defi-swap": { tr: "DeFi Swap / Çoklu Hesap", en: "DeFi Swap / Multiple Accounts" },
  "custom-memo": { tr: "Özel metin (UTF-8)", en: "Custom Text (UTF-8)" },
};

/* -------------------------------------------------------
   PARTICLES — deterministic positions (no hydration issues)
------------------------------------------------------- */

const PARTICLES = [
  { left: "3%", delay: "0s", duration: "14s", size: 3 },
  { left: "8%", delay: "2.1s", duration: "11s", size: 2 },
  { left: "14%", delay: "0.5s", duration: "16s", size: 4 },
  { left: "21%", delay: "3.8s", duration: "12s", size: 2 },
  { left: "27%", delay: "1.2s", duration: "15s", size: 3 },
  { left: "33%", delay: "5.5s", duration: "10s", size: 2 },
  { left: "39%", delay: "0.8s", duration: "13s", size: 3 },
  { left: "44%", delay: "4.2s", duration: "17s", size: 2 },
  { left: "50%", delay: "1.8s", duration: "11s", size: 4 },
  { left: "55%", delay: "6.1s", duration: "14s", size: 2 },
  { left: "61%", delay: "0.3s", duration: "16s", size: 3 },
  { left: "67%", delay: "3.4s", duration: "12s", size: 2 },
  { left: "72%", delay: "7.2s", duration: "15s", size: 3 },
  { left: "78%", delay: "2.6s", duration: "10s", size: 2 },
  { left: "83%", delay: "5.0s", duration: "13s", size: 4 },
  { left: "88%", delay: "1.5s", duration: "17s", size: 2 },
  { left: "93%", delay: "4.7s", duration: "11s", size: 3 },
  { left: "97%", delay: "0.9s", duration: "14s", size: 2 },
  { left: "11%", delay: "6.8s", duration: "16s", size: 2 },
  { left: "46%", delay: "3.1s", duration: "12s", size: 3 },
];

/* -------------------------------------------------------
   HELPERS
------------------------------------------------------- */

function formatNumber(value: number, language: "tr" | "en") {
  return value.toLocaleString(language === "tr" ? "tr-TR" : "en-US");
}

function shortenAddress(address: string) {
  if (address.length < 12) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function formatSol(lamports: bigint) {
  const whole = lamports / BigInt(1000000000);
  const fraction = lamports % BigInt(1000000000);
  return `${whole}.${fraction.toString().padStart(9, "0").slice(0, 3)}`;
}

function getStatusClass(status: BudgetResult["status"]) {
  if (status === "overflow") return "overflow";
  if (status === "critical") return "critical";
  return "ok";
}

/* Sayıyı hedefe doğru yumuşakça sayar (canlı his) */
function useAnimatedNumber(target: number, duration = 450) {
  const [value, setValue] = useState(target);
  const shown = useRef(target);

  useEffect(() => {
    const from = shown.current;
    if (from === target) return;

    const start = performance.now();
    let frame = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (target - from) * eased);
      shown.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

/* -------------------------------------------------------
   SİMGELER (Lucide tarzı, çizgi simgeler)
------------------------------------------------------- */

const ICONS = {
  gear: (
    <>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  pen: (
    <>
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </>
  ),
  cube: (
    <>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </>
  ),
  key: (
    <>
      <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4" />
    </>
  ),
  chart: (
    <>
      <path d="M3 3v18h18" />
      <path d="M18 17V9" />
      <path d="M13 17V5" />
      <path d="M8 17v-3" />
    </>
  ),
  scale: (
    <>
      <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="M7 21h10" />
      <path d="M12 3v18" />
      <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
    </>
  ),
  rocket: (
    <>
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </>
  ),
  send: (
    <>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </>
  ),
  wallet: (
    <>
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  external: (
    <>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  alert: (
    <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
  xCircle: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </>
  ),
  activity: (
    <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M3 16h5v5" />
    </>
  ),
  plus: (
    <>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </>
  ),
  moon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  gem: (
    <>
      <path d="M6 3h12l4 6-10 13L2 9Z" />
      <path d="M11 3 8 9l4 13 4-13-3-6" />
      <path d="M2 9h20" />
    </>
  ),
  swap: (
    <>
      <path d="M8 3 4 7l4 4" />
      <path d="M4 7h16" />
      <path d="m16 21 4-4-4-4" />
      <path d="M20 17H4" />
    </>
  ),
  atom: (
    <>
      <circle cx="12" cy="12" r="1" />
      <path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z" />
      <path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z" />
    </>
  ),
};

type IconName = keyof typeof ICONS;

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

function Mark({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="url(#qgrad)"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
      <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
      <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
    </svg>
  );
}

function GradientDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <linearGradient id="qgrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9a6bff" />
          <stop offset="55%" stopColor="#5b8cff" />
          <stop offset="100%" stopColor="#2de2a6" />
        </linearGradient>
        <linearGradient id="orbitgrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0" />
          <stop offset="35%" stopColor="#8b5cf6" />
          <stop offset="70%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#2de2a6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="slabgrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7c5cff" />
          <stop offset="100%" stopColor="#3a2a8f" />
        </linearGradient>
        <linearGradient id="beamgrad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function AtomArt() {
  const cx = 320;
  const cy = 75;
  const orbitPath = (rx: number, ry: number) =>
    `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0`;

  const orbits = [
    { angle: 0, rx: 160, ry: 30 },
    { angle: 60, rx: 80, ry: 28 },
    { angle: -60, rx: 80, ry: 28 },
  ];

  const dust: [number, number, number, string][] = [
    [96, 40, 1.6, "#c4a5ff"], [150, 112, 1.2, "#ffffff"], [210, 30, 1.8, "#7dd3fc"],
    [262, 128, 1.2, "#c4a5ff"], [372, 18, 1.4, "#ffffff"], [420, 126, 1.8, "#7dd3fc"],
    [478, 44, 1.2, "#c4a5ff"], [534, 104, 1.6, "#ffffff"], [588, 34, 1.4, "#7dd3fc"],
    [48, 96, 1.2, "#ffffff"], [610, 92, 1.2, "#c4a5ff"], [330, 140, 1.2, "#ffffff"],
  ];

  return (
    <div className="atom-art" aria-hidden="true">
      <svg viewBox="0 0 640 150" width="100%" height="100%">
        <defs>
          <linearGradient id="at-orbit" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c4a5ff" />
            <stop offset="50%" stopColor="#7c6cff" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id="at-streak" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0" />
            <stop offset="30%" stopColor="#8b5cf6" stopOpacity="0.9" />
            <stop offset="70%" stopColor="#38bdf8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* uzun, ince ışık yayları */}
        <ellipse cx={cx} cy={cy} rx="300" ry="44" fill="none" stroke="url(#at-streak)" strokeWidth="0.9" opacity="0.55" transform={`rotate(-7 ${cx} ${cy})`} />
        <ellipse cx={cx} cy={cy} rx="270" ry="30" fill="none" stroke="url(#at-streak)" strokeWidth="0.8" opacity="0.4" transform={`rotate(7 ${cx} ${cy})`} />

        {orbits.map((o, index) => {
          const path = orbitPath(o.rx, o.ry);
          return (
            <g key={index} transform={`rotate(${o.angle} ${cx} ${cy})`}>
              <path d={path} fill="none" stroke="#8b5cf6" strokeWidth="7" opacity="0.13" />
              <path d={path} fill="none" stroke="url(#at-orbit)" strokeWidth="1.6" opacity="0.95" />
              <circle cx={cx - o.rx} cy={cy} r="3.6" fill="#ffffff" className="atom-node" />
              <circle cx={cx + o.rx} cy={cy} r="2.6" fill="#7dd3fc" className="atom-node" />
              <circle cx={cx} cy={cy - o.ry} r="2.2" fill="#c4a5ff" className="atom-node" />
              <circle cx={cx} cy={cy + o.ry} r="2.2" fill="#c4a5ff" className="atom-node" />
              <circle r="4.4" fill="#ffffff" className="electron">
                <animateMotion
                  dur={`${7 + index * 2.5}s`}
                  repeatCount="indefinite"
                  path={path}
                  begin={`${-index * 2.3}s`}
                />
              </circle>
            </g>
          );
        })}

        {dust.map(([x, y, r, color], index) => (
          <circle key={index} cx={x} cy={y} r={r} fill={color} className="atom-dust" style={{ animationDelay: `${-index * 0.5}s` }} />
        ))}
      </svg>

      <div className="atom-halo" />
      <div className="atom-core">
        <Mark size={44} />
      </div>
    </div>
  );
}

/* Sol kart: holografik cam küp + neon platform + yörünge halkaları */
function PlatformArt() {
  const ring = "M18,102 a122,26 0 1,0 244,0 a122,26 0 1,0 -244,0";

  return (
    <svg viewBox="0 0 280 250" className="platform-svg" aria-hidden="true">
      <defs>
        <linearGradient id="pf-cage" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b79bff" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#6d4cff" stopOpacity="0.07" />
        </linearGradient>
        <linearGradient id="pf-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2f2390" />
          <stop offset="100%" stopColor="#150f45" />
        </linearGradient>
        <linearGradient id="pf-edge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#9945ff" />
          <stop offset="100%" stopColor="#14f195" />
        </linearGradient>
        <radialGradient id="pf-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="140" cy="212" rx="128" ry="32" fill="url(#pf-glow)" className="platform-glow" />
      <polygon points="108,172 172,172 218,36 62,36" fill="url(#beamgrad)" className="beam" />

      {/* platform */}
      <path d="M44 198 L140 230 L140 244 L44 212 Z" fill="#1a1250" />
      <path d="M236 198 L140 230 L140 244 L236 212 Z" fill="#241a68" />
      <path d="M140 166 L236 198 L140 230 L44 198 Z" fill="url(#pf-top)" stroke="url(#pf-edge)" strokeWidth="1.8" />
      <path d="M140 178 L206 200 L140 222 L74 200 Z" fill="none" stroke="#38bdf8" strokeWidth="1" opacity="0.55" />
      <path d="M190 226 L214 218" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" opacity="0.9" />
      <path d="M170 232 L182 228" stroke="#14f195" strokeWidth="3" strokeLinecap="round" opacity="0.9" />

      {/* holografik küp kafesi */}
      <g className="platform-cage">
        <polygon points="140,26 208,64 208,138 140,176 72,138 72,64" fill="url(#pf-cage)" stroke="#c4a5ff" strokeWidth="1.4" />
        <path d="M140 102 L72 64 M140 102 L208 64 M140 102 L140 176" stroke="#c4a5ff" strokeWidth="1" opacity="0.55" />
        <polygon
          points="140,26 208,64 208,138 140,176 72,138 72,64"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="0.8"
          opacity="0.5"
          transform="translate(140 102) scale(0.72) translate(-140 -102)"
        />
      </g>

      {/* yörünge halkaları */}
      {[-16, 16].map((angle, index) => (
        <g key={angle} transform={`rotate(${angle} 140 102)`} className="platform-orbit">
          <path d={ring} fill="none" stroke="url(#orbitgrad)" strokeWidth="1.2" opacity="0.9" />
          <circle r="3" fill="#ffffff" className="electron">
            <animateMotion dur={`${6 + index * 2.5}s`} repeatCount="indefinite" path={ring} begin={`${-index * 2.2}s`} />
          </circle>
        </g>
      ))}

      {/* logo */}
      <g className="platform-mark">
        <circle cx="140" cy="102" r="40" fill="#8b5cf6" opacity="0.16" />
        <circle cx="140" cy="102" r="30" fill="#8b5cf6" opacity="0.22" />
        <g transform="translate(114 76) scale(2.17)">
          <Mark size={24} />
        </g>
      </g>

      <g className="sparkles" fill="#cbb8ff">
        <path d="M30 70 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" className="spark s1" />
        <path d="M248 96 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2Z" className="spark s2" />
        <path d="M222 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" className="spark s3" />
        <path d="M52 140 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" className="spark s4" />
      </g>
    </svg>
  );
}

type DropdownOption = { value: string; title: string; subtitle: string };

function Dropdown({
  id,
  value,
  options,
  icon,
  onChange,
}: {
  id: string;
  value: string;
  options: DropdownOption[];
  icon: ReactNode;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const current = options.find((option) => option.value === value) ?? options[0];

  return (
    <div className="dropdown" ref={rootRef}>
      <button
        type="button"
        id={id}
        className={`dropdown-trigger ${open ? "open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((state) => !state)}
      >
        <span className="dropdown-icon">{icon}</span>
        <span className="dropdown-text">
          <strong>{current.title}</strong>
          <small>{current.subtitle}</small>
        </span>
        <span className={`dropdown-chevron ${open ? "open" : ""}`}>
          <Icon name="chevron" size={18} />
        </span>
      </button>

      {open && (
        <ul className="dropdown-menu" role="listbox" aria-labelledby={id}>
          {options.map((option) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              tabIndex={0}
              className={`dropdown-option ${option.value === value ? "selected" : ""}`}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onChange(option.value);
                  setOpen(false);
                }
              }}
            >
              <strong>{option.title}</strong>
              <small>{option.subtitle}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* -------------------------------------------------------
   MAIN COMPONENT
------------------------------------------------------- */
function WaveLayer() {
  return null;
}

export default function Home() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [language, setLanguage] = useState<"tr" | "en">("tr");

  const [algorithmId, setAlgorithmId] = useState<AlgorithmId>("ml-dsa-44");
  const [payloadId, setPayloadId] = useState<PayloadId>("defi-swap");
  const [keyMode, setKeyMode] = useState<KeyMode>("key-id");
  const [customText, setCustomText] = useState("");

  const [walletAddress, setWalletAddress] = useState("");
  const [balance, setBalance] = useState<bigint | null>(null);

  const [walletLoading, setWalletLoading] = useState(true);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [airdropLoading, setAirdropLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);

  const [proof, setProof] = useState<ProofResult | null>(null);
  const [notice, setNotice] = useState("");

  const t = translations[language];

  /* ---------------------------------------------------
     THEME
  --------------------------------------------------- */

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  /* ---------------------------------------------------
     LIVE BUDGET CALCULATION
  --------------------------------------------------- */

  const budget = useMemo(
    () => calculateBudget(algorithmId, payloadId, keyMode, customText),
    [algorithmId, payloadId, keyMode, customText]
  );

  const selectedAlgorithm = useMemo(
    () => SIGNATURE_ALGORITHMS.find((algorithm) => algorithm.id === algorithmId)!,
    [algorithmId]
  );

  const statusClass = getStatusClass(budget.status);
  const animatedTotal = useAnimatedNumber(budget.totalBytes);

  const percentage = (budget.totalBytes / SOLANA_V1_MAX_BYTES) * 100;
  const progressWidth = Math.min(percentage, 100);
  const percentText =
    language === "tr" ? `%${percentage.toFixed(1)}` : `${percentage.toFixed(1)}%`;

  const savedBytes = Math.max(0, selectedAlgorithm.publicKeyBytes - KEY_HASH_REF_BYTES);

  /* ---------------------------------------------------
     DROPDOWN OPTIONS
  --------------------------------------------------- */

  const algorithmOptions: DropdownOption[] = SIGNATURE_ALGORITHMS.map((algorithm) => ({
    value: algorithm.id,
    title: algorithm.label,
    subtitle: `${formatNumber(algorithm.referenceTotalBytes, language)} B • ${
      algorithm.quantumResistant ? t.quantumResistant : t.classic
    }${algorithm.isHybrid ? ` • ${t.hybrid}` : ""}`,
  }));

  const payloadOptions: DropdownOption[] = PAYLOAD_PRESETS.map((preset) => ({
    value: preset.id,
    title: payloadTranslations[preset.id][language],
    subtitle: preset.id === "custom-memo" ? "UTF-8" : `~ ${preset.bytes} B`,
  }));

  /* ---------------------------------------------------
     CLEAR OLD PROOF WHEN CONFIGURATION CHANGES
  --------------------------------------------------- */

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProof(null);
    setNotice("");
  }, [algorithmId, payloadId, keyMode, customText]);

  /* ---------------------------------------------------
     WALLET BALANCE
  --------------------------------------------------- */

  const refreshBalance = useCallback(
    async (address?: string) => {
      const targetAddress = address || walletAddress;

      if (!targetAddress) return;

      setBalanceLoading(true);

      try {
        const result = await getDevnetBalance(targetAddress);
        setBalance(result);
      } catch (error) {
        console.error("Balance error:", error);
        setNotice(error instanceof Error ? error.message : t.networkError);
      } finally {
        setBalanceLoading(false);
      }
    },
    [walletAddress, t.networkError]
  );

  /* ---------------------------------------------------
     INITIAL WALLET CONNECTION
  --------------------------------------------------- */

  useEffect(() => {
    let active = true;

    async function initializeWallet() {
      setWalletLoading(true);

      try {
        const signer = await getTestSigner();

        if (!active) return;

        setWalletAddress(signer.address);

        const walletBalance = await getDevnetBalance(signer.address);

        if (!active) return;

        setBalance(walletBalance);
      } catch (error) {
        console.error("Wallet initialization error:", error);

        if (active) {
          setNotice(error instanceof Error ? error.message : t.networkError);
        }
      } finally {
        if (active) {
          setWalletLoading(false);
        }
      }
    }

    initializeWallet();

    return () => {
      active = false;
    };
  }, [t.networkError]);

  /* ---------------------------------------------------
     COPY TO CLIPBOARD
  --------------------------------------------------- */

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(t.copied);

      window.setTimeout(() => {
        setNotice((current) => (current === t.copied ? "" : current));
      }, 1800);
    } catch {
      setNotice(t.copyFailed);
    }
  };

  /* ---------------------------------------------------
     AIRDROP
  --------------------------------------------------- */

  const handleAirdrop = async () => {
    if (!walletAddress || airdropLoading) return;

    setAirdropLoading(true);
    setNotice("");

    try {
      await requestDevnetAirdrop(walletAddress);

      setNotice(t.airdropSuccess);

      await new Promise((resolve) => window.setTimeout(resolve, 1500));

      await refreshBalance(walletAddress);
    } catch (error) {
      console.error("Airdrop error:", error);
      setNotice(error instanceof Error ? error.message : t.airdropError);
    } finally {
      setAirdropLoading(false);
    }
  };

  /* ---------------------------------------------------
     SEND DEVNET PROOF
  --------------------------------------------------- */

  const handleSendProof = async () => {
    if (budget.status === "overflow" || sending) return;

    setSending(true);
    setProof(null);
    setNotice("");

    try {
      const result = await sendBudgetProof({
        algorithmId,
        payloadId,
        keyMode,
        customText,
      });

      setProof(result);

      if (result.ok) {
        setWalletAddress(result.address);
        await refreshBalance(result.address);
      }
    } catch (error) {
      console.error("Devnet proof error:", error);
      setNotice(error instanceof Error ? error.message : t.networkError);
    } finally {
      setSending(false);
    }
  };

  /* ---------------------------------------------------
     RENDER
  --------------------------------------------------- */

  const statusIcon: IconName =
    budget.status === "ok" ? "checkCircle" : budget.status === "critical" ? "alert" : "xCircle";

  const statusLabel =
    budget.status === "ok" ? t.fits : budget.status === "critical" ? t.critical : t.overflow;

  const metricCards = [
    { tone: "purple", icon: "gem" as IconName, label: t.signature, bytes: budget.signatureBytes },
    { tone: "blue", icon: "key" as IconName, label: t.publicKey, bytes: budget.publicKeyBytes },
    { tone: "green", icon: "cube" as IconName, label: t.payloadSize, bytes: budget.payloadBytes },
  ];

  return (
    <main className="dashboard">
      <GradientDefs />

      {/* ============ ARKA PLAN ============ */}
      <div className="particles" aria-hidden="true">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="particle"
            style={{
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>
      <div className="ambient-orb ambient-orb-1" aria-hidden="true" />
      <div className="ambient-orb ambient-orb-2" aria-hidden="true" />
      <div className="ambient-orb ambient-orb-3" aria-hidden="true" />

      {/* ============ ÜST ÇUBUK ============ */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <Mark size={54} />
            </div>

            <div className="brand-divider" />

            <div>
              <h1 className="brand-title">{t.title}</h1>
              <p className="brand-subtitle">{t.subtitle}</p>
            </div>
          </div>

          <AtomArt />

          <div className="header-actions">
            <div className="theme-switch" role="group" aria-label="Theme">
              <button
                type="button"
                className={`theme-button ${theme === "light" ? "active" : ""}`}
                onClick={() => setTheme("light")}
                aria-label="Light theme"
                aria-pressed={theme === "light"}
                title="Light mode"
              >
                <Icon name="sun" size={18} />
              </button>

              <button
                type="button"
                className={`theme-button ${theme === "dark" ? "active" : ""}`}
                onClick={() => setTheme("dark")}
                aria-label="Dark theme"
                aria-pressed={theme === "dark"}
                title="Dark mode"
              >
                <Icon name="moon" size={18} />
              </button>
            </div>

            <div className="header-divider" />

            <div className="language-switch" role="group" aria-label="Language">
              <button
                type="button"
                className={`language-button ${language === "tr" ? "active" : ""}`}
                onClick={() => setLanguage("tr")}
              >
                TR
              </button>

              <button
                type="button"
                className={`language-button ${language === "en" ? "active" : ""}`}
                onClick={() => setLanguage("en")}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="dashboard-grid">
          {/* ==========================================
              SOL PANEL — KONFİGÜRASYON
          ========================================== */}

          <aside className="panel left-panel">
            <div className="panel-inner">
              <div className="panel-heading">
                <span className="heading-icon bare">
                  <Icon name="gear" size={28} />
                </span>
                <h2>{t.configuration}</h2>
              </div>

              <label className="field-label" htmlFor="algorithm">
                <span className="label-icon">
                  <Icon name="pen" size={20} />
                </span>
                {t.algorithm}
                <span className="info-dot" title={t.algorithmHint}>
                  <Icon name="info" size={15} />
                </span>
              </label>

              <Dropdown
                id="algorithm"
                value={algorithmId}
                options={algorithmOptions}
                icon={<Icon name="atom" size={26} />}
                onChange={(value) => setAlgorithmId(value as AlgorithmId)}
              />

              <label className="field-label" htmlFor="payload">
                <span className="label-icon">
                  <Icon name="cube" size={20} />
                </span>
                {t.payload}
                <span className="info-dot" title={t.payloadHint}>
                  <Icon name="info" size={15} />
                </span>
              </label>
              <WaveLayer />
              <Dropdown
                id="payload"
                value={payloadId}
                options={payloadOptions}
                icon={<Icon name="swap" size={24} />}
                onChange={(value) => setPayloadId(value as PayloadId)}
              />

              {payloadId === "custom-memo" && (
                <>
                  <label className="field-label" htmlFor="memo">
                    <span className="label-icon">
                      <Icon name="pen" size={18} />
                    </span>
                    {t.memo}
                  </label>

                  <textarea
                    id="memo"
                    className="memo-input"
                    rows={3}
                    value={customText}
                    onChange={(event) => setCustomText(event.target.value)}
                    placeholder={t.memoPlaceholder}
                  />

                  <div className="memo-count">
                    {formatNumber(budget.payloadBytes, language)} {t.bytes} · UTF-8
                  </div>
                </>
              )}

              {/* KEY MODE */}
              <div
                className="toggle-row"
                onClick={() =>
                  setKeyMode((current) => (current === "key-id" ? "full" : "key-id"))
                }
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setKeyMode((current) => (current === "key-id" ? "full" : "key-id"));
                  }
                }}
              >
                <span className="label-icon big">
                  <Icon name="key" size={24} />
                </span>

                <div className="toggle-description">
                  <strong>{t.keyId}</strong>
                  <small>
                    {keyMode === "key-id"
                      ? `✓ ${t.saving} ${formatNumber(savedBytes, language)} ${t.saved}`
                      : `${t.fullKey}: ${formatNumber(selectedAlgorithm.publicKeyBytes, language)} B`}
                  </small>
                </div>

                <button
                  type="button"
                  className={`toggle ${keyMode === "key-id" ? "on" : ""}`}
                  aria-label={t.keyId}
                  aria-pressed={keyMode === "key-id"}
                  onClick={(event) => {
                    event.stopPropagation();
                    setKeyMode((current) => (current === "key-id" ? "full" : "key-id"));
                  }}
                />
              </div>

              {/* PLATFORM SANATI */}
              <div className="solana-art-card">
                <PlatformArt />
                <div className="art-caption">{t.quantumReady}</div>
              </div>
            </div>
          </aside>

          {/* ==========================================
              ORTA — BÜTÇE + TABLO
          ========================================== */}

          <section className="center-column">
            <div className="panel budget-panel">
              <div className="budget-top">
                <div className="budget-title">
                  <span className="budget-title-icon">
                    <Icon name="chart" size={28} />
                  </span>
                  <h2>{t.budget}</h2>
                </div>

                <span className={`status-badge status-${statusClass}`}>
                  <Icon name={statusIcon} size={20} />
                  {statusLabel}
                </span>
              </div>

              <div className="budget-number">
                <strong>{formatNumber(animatedTotal, language)}</strong>
                <span>
                  / {formatNumber(SOLANA_V1_MAX_BYTES, language)} {t.bytes}
                </span>
              </div>

              <div className="progress-block">
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-valuenow={Math.round(progressWidth)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`progress-fill ${statusClass}`}
                    style={{ width: `${progressWidth}%` }}
                  />
                </div>

                <div className="progress-meta">
                  <span className={`progress-percent ${statusClass}`}>{percentText}</span>

                  <span>
                    {budget.status === "overflow"
                      ? `${t.excess}: ${formatNumber(budget.overflowBytes, language)} B`
                      : `${t.remaining}: ${formatNumber(budget.remainingBytes, language)} B`}
                  </span>
                </div>
              </div>

              {budget.status !== "ok" && (
                <div className={`budget-result ${statusClass}`}>
                  <Icon name={statusIcon} size={22} />
                  <p>
                    {budget.status === "overflow"
                      ? `${formatNumber(budget.overflowBytes, language)} B ${t.excess} · ${t.budgetOverflow}`
                      : `${formatNumber(budget.remainingBytes, language)} B · ${t.budgetCritical}`}
                  </p>
                </div>
              )}

              <div className="metrics-grid">
                {metricCards.map((card) => (
                  <div key={card.label} className={`metric-card ${card.tone}`}>
                    <div className="metric-head">
                      <span className="metric-icon">
                        <Icon name={card.icon} size={30} />
                      </span>
                      <span className="metric-label">{card.label}</span>
                    </div>

                    <div className="metric-value">{formatNumber(card.bytes, language)} B</div>
                  </div>
                ))}
              </div>
            </div>

            {/* TABLO */}
            <div className="panel table-panel">
              <div className="table-header">
                <h2>
                  <span className="table-title-icon">
                    <Icon name="scale" size={26} />
                  </span>
                  {t.comparison}
                </h2>

                <button
                  type="button"
                  className="source-tag"
                  onClick={() => setTableOpen((open) => !open)}
                  aria-expanded={tableOpen}
                >
                  {tableOpen ? t.collapse : t.details}
                  <span className={`tag-chevron ${tableOpen ? "open" : ""}`}>
                    <Icon name="chevron" size={16} />
                  </span>
                </button>
              </div>

              <div className={`table-scroll ${tableOpen ? "expanded" : ""}`}>
                <table className="comparison-table">
                  <thead>
                    <tr>
                      <th>{t.algorithmName}</th>
                      <th>{t.signatureColumn}</th>
                      <th>{t.keyColumn}</th>
                      <th>{t.total}</th>
                      <th>{t.status}</th>
                      <th>{t.speed}</th>
                    </tr>
                  </thead>

                  <tbody>
                    {SIGNATURE_ALGORITHMS.map((algorithm) => {
                      const isSelected = algorithm.id === algorithmId;
                      const row = calculateBudget(
                        algorithm.id,
                        payloadId,
                        keyMode,
                        customText
                      );

                      return (
                        <tr key={algorithm.id} className={isSelected ? "selected" : ""}>
                          <td>
                            <strong>{algorithm.label}</strong>
                          </td>
                          <td>{formatNumber(row.signatureBytes, language)}</td>
                          <td>{formatNumber(row.publicKeyBytes, language)}</td>
                          <td>
                            <strong>{formatNumber(row.totalBytes, language)}</strong>
                          </td>
                          <td>
                            <span
                              className={`table-status ${
                                row.status === "ok"
                                  ? "good"
                                  : row.status === "critical"
                                    ? "warn"
                                    : "bad"
                              }`}
                            >
                              <Icon
                                name={row.status === "ok" ? "checkCircle" : "alert"}
                                size={15}
                              />
                              {row.status === "ok"
                                ? t.compatible
                                : row.status === "critical"
                                  ? t.tight
                                  : t.tooLarge}
                            </span>
                          </td>
                          <td>~ {algorithm.verifyMicros} µs</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="table-note">{t.tableNote}</p>
            </div>
          </section>

          {/* ==========================================
              DEVNET KANITI — TAM GENİŞLİK
          ========================================== */}

          <section className="panel devnet-panel">
            <div className="panel-inner">
              <div className="devnet-top-row">
                <div className="devnet-controls">
                  <div className="panel-heading top">
                    <span className="heading-icon bare rocket">
                      <Icon name="rocket" size={30} />
                    </span>

                    <div>
                      <h2>{t.devnet}</h2>
                      <p className="devnet-intro">{t.devnetDescription}</p>
                    </div>
                  </div>

                  <button
                    className="devnet-button"
                    onClick={handleSendProof}
                    disabled={
                      budget.status === "overflow" || sending || walletLoading || !walletAddress
                    }
                  >
                    {sending ? (
                      <>
                        <span className="loading-spinner" />
                        {t.sending}
                      </>
                    ) : budget.status === "overflow" ? (
                      <>
                        <Icon name="alert" size={20} />
                        {t.overflowTitle}
                      </>
                    ) : (
                      <>
                        <Icon name="send" size={20} />
                        {t.send}
                      </>
                    )}
                  </button>
                </div>

                {/* CÜZDAN */}
                <div className="wallet-card">
                  <div className="wallet-row">
                    <span className="wallet-icon">
                      <Icon name="wallet" size={26} />
                    </span>

                    <div className="wallet-info">
                      <div className="wallet-label">{t.wallet}</div>
                      <div className="wallet-value">
                        {walletLoading
                          ? t.noWallet
                          : walletAddress
                            ? shortenAddress(walletAddress)
                            : t.noAddress}
                      </div>
                    </div>

                    <button
                      className="copy-button"
                      onClick={() => copyText(walletAddress)}
                      disabled={!walletAddress}
                      title={t.copy}
                      aria-label={t.copy}
                    >
                      <Icon name="copy" size={20} />
                    </button>
                  </div>

                  <div className="wallet-row">
                    <span className="wallet-icon">
                      <Mark size={26} />
                    </span>

                    <div className="wallet-info">
                      <div className="wallet-label">{t.balance}</div>
                    </div>

                    <div className="wallet-value balance">
                      {balanceLoading || balance === null ? "..." : `${formatSol(balance)} SOL`}
                    </div>
                  </div>

                  <div className="wallet-actions">
                    <button
                      className="small-action"
                      onClick={handleAirdrop}
                      disabled={!walletAddress || airdropLoading || walletLoading}
                    >
                      <Icon name="plus" size={14} />
                      {airdropLoading ? "..." : t.airdrop}
                    </button>

                    <button
                      className="small-action"
                      onClick={() => refreshBalance()}
                      disabled={!walletAddress || balanceLoading}
                    >
                      <Icon name="refresh" size={14} />
                      {t.refresh}
                    </button>
                  </div>
                </div>
              </div>

              {/* BİLDİRİM */}
              {notice && (
                <div className="proof-card warning compact">
                  <div className="proof-heading">
                    <div className="proof-icon">!</div>
                    <h3>{notice}</h3>
                  </div>
                </div>
              )}

              {/* TAŞMA SİMÜLASYONU */}
              {budget.status === "overflow" && (
                <div className="proof-card overflow">
                  <div className="proof-heading">
                    <div className="proof-icon">!</div>
                    <h3>{t.overflowTitle}</h3>
                  </div>

                  <p className="proof-description">{t.overflowDescription}</p>

                  <div className="proof-data-row">
                    <span>{t.excess}</span>
                    <strong className="proof-data-value">
                      {formatNumber(budget.overflowBytes, language)} B
                    </strong>
                  </div>

                  <div className="proof-data-row">
                    <span>{t.total}</span>
                    <strong className="proof-data-value">
                      {formatNumber(budget.totalBytes, language)} B
                    </strong>
                  </div>

                  <strong className="proof-sub">{t.suggestion}</strong>

                  <ul className="suggestion-list">
                    <li>{t.sugAlgo}</li>
                    <li>{t.sugKey}</li>
                    <li>{t.sugPayload}</li>
                  </ul>
                </div>
              )}

              {/* BAŞARI */}
              {proof?.ok === true && (
                <div className="proof-card success">
                  <div className="proof-heading big">
                    <div className="proof-icon big">
                      <Icon name="check" size={30} />
                    </div>

                    <div>
                      <h3>{t.success}</h3>
                      <p className="proof-description">{t.successDescription}</p>
                    </div>
                  </div>

                  <div className="proof-data-row">
                    <span>{t.hash}</span>

                    <div className="proof-data-value">
                      {shortenAddress(proof.signature)}

                      <button
                        className="copy-button"
                        onClick={() => copyText(proof.signature)}
                        title={t.copy}
                        aria-label={t.copy}
                      >
                        <Icon name="copy" size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="proof-data-row">
                    <span>{t.actualBytes}</span>
                    <strong className="proof-data-value">
                      {formatNumber(proof.actualBytes, language)} B
                    </strong>
                  </div>

                  <div className="proof-data-row">
                    <span>{t.targetBytes}</span>
                    <strong className="proof-data-value">
                      {formatNumber(proof.targetBytes, language)} B
                    </strong>
                  </div>

                  <a
                    className="explorer-button"
                    href={proof.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="external" size={18} />
                    {t.explorer}
                  </a>
                </div>
              )}

              {/* BACKEND OVERFLOW */}
              {proof?.ok === false && proof.kind === "overflow" && (
                <div className="proof-card overflow">
                  <div className="proof-heading">
                    <div className="proof-icon">!</div>
                    <h3>{t.overflowTitle}</h3>
                  </div>

                  <p className="proof-description">{proof.message}</p>

                  <strong className="proof-sub">{t.suggestion}</strong>

                  <ul className="suggestion-list">
                    {proof.suggestions.map((suggestion, index) => (
                      <li key={index}>{suggestion}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* BAKİYE HATASI */}
              {proof?.ok === false && proof.kind === "balance" && (
                <div className="proof-card warning">
                  <div className="proof-heading">
                    <div className="proof-icon">!</div>
                    <h3>{t.balanceError}</h3>
                  </div>

                  <p className="proof-description">{proof.message}</p>

                  <a
                    className="faucet-link"
                    href={FAUCET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="external" size={15} />
                    {t.faucet}
                  </a>
                </div>
              )}

              {/* AĞ HATASI */}
              {proof?.ok === false && proof.kind === "network" && (
                <div className="proof-card warning">
                  <div className="proof-heading">
                    <div className="proof-icon">!</div>
                    <h3>{t.networkError}</h3>
                  </div>

                  <p className="proof-description">{proof.message}</p>

                  <a
                    className="faucet-link"
                    href={FAUCET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="external" size={15} />
                    {t.faucet}
                  </a>
                </div>
              )}

              {/* BOŞ DURUM */}
              {!proof && budget.status !== "overflow" && !notice && (
                <div className="proof-card idle">
                  <div className="proof-heading">
                    <div className="proof-icon">
                      <Icon name="atom" size={18} />
                    </div>
                    <h3>{t.awaiting}</h3>
                  </div>

                  <p className="proof-description">{t.noResult}</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ============ ALT BİLGİ ============ */}
        <footer className="footer">
          <span className="footer-brand">
            <Icon name="activity" size={20} />
            {t.footer}
          </span>

          <span className="footer-line" aria-hidden="true" />

          <span className="footer-mark" aria-hidden="true">
            <Mark size={30} />
          </span>
        </footer>
      </div>
    </main>
  );
}