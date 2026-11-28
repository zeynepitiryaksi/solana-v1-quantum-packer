// src/lib/quantumBudget.ts
// Kaynak: Mikhaiel & Ghadafi (2026), arXiv:2611.34229 (çalışma notundaki tablo)

export const PAPER_REF = {
  authors: "Mikhaiel & Ghadafi",
  year: 2026,
  arxivId: "2611.34229",
  citation: "Mikhaiel & Ghadafi (2026), arXiv:2611.34229",
} as const;

export const SOLANA_V1_MAX_BYTES = 4096;
export const KEY_HASH_REF_BYTES = 32;
// Kalan alan bu değerin altına düşerse durum "critical" olur (varsayım, değiştirilebilir).
export const CRITICAL_REMAINING_BYTES = 256;

export type Locale = "tr" | "en";
export type BudgetStatus = "ok" | "critical" | "overflow";
export type KeyMode = "full" | "key-id";

export type AlgorithmId =
  | "ed25519"
  | "falcon-512"
  | "hybrid-falcon-512"
  | "falcon-1024"
  | "ml-dsa-44"
  | "hybrid-ml-dsa-44"
  | "ml-dsa-65"
  | "ml-dsa-87"
  | "slh-dsa-sha2-128s";

export type PayloadId = "sol-transfer" | "spl-transfer" | "defi-swap" | "custom-memo";

export type SignatureAlgorithm = {
  id: AlgorithmId;
  label: string;
  labelEn?: string;
  quantumResistant: boolean; // Ed25519 için false (sadece karşılaştırma)
  isHybrid: boolean;
  signatureBytes: number; // tipik imza boyutu
  signatureMaxBytes: number; // en kötü durum (Falcon'da değişken, diğerlerinde aynı)
  publicKeyBytes: number;
  referenceTotalBytes: number; // tipik duruma göre tablodaki toplam
  referenceTotalMaxBytes?: number; // en kötü duruma göre referans toplam
  verifyMicros: number; // doğrulama süresi (µs)
};

export const SIGNATURE_ALGORITHMS: SignatureAlgorithm[] = [
  {
    id: "ed25519",
    label: "Ed25519 (klasik, referans)",
    labelEn: "Ed25519 (classical, baseline)",
    quantumResistant: false,
    isHybrid: false,
    signatureBytes: 64,
    signatureMaxBytes: 64,
    publicKeyBytes: 32,
    referenceTotalBytes: 96,
    referenceTotalMaxBytes: 96,
    verifyMicros: 32.8, // EdDSA ref.
  },
  {
    id: "falcon-512",
    label: "Falcon-512",
    labelEn: "Falcon-512",
    quantumResistant: true,
    isHybrid: false,
    signatureBytes: 655,
    signatureMaxBytes: 752,
    publicKeyBytes: 897,
    referenceTotalBytes: 1552,
    referenceTotalMaxBytes: 1649,
    verifyMicros: 30.06,
  },
  {
    id: "hybrid-falcon-512",
    label: "Ed25519 + Falcon-512 (Hibrit)",
    labelEn: "Ed25519 + Falcon-512 (Hybrid)",
    quantumResistant: true,
    isHybrid: true,
    signatureBytes: 725,
    signatureMaxBytes: 822,
    publicKeyBytes: 930,
    referenceTotalBytes: 1655,
    referenceTotalMaxBytes: 1752,
    verifyMicros: 64.39,
  },
  {
    id: "falcon-1024",
    label: "Falcon-1024",
    labelEn: "Falcon-1024",
    quantumResistant: true,
    isHybrid: false,
    signatureBytes: 1271,
    signatureMaxBytes: 1462,
    publicKeyBytes: 1793,
    referenceTotalBytes: 3064,
    referenceTotalMaxBytes: 3255,
    verifyMicros: 53.5,
  },
  {
    id: "ml-dsa-44",
    label: "ML-DSA-44",
    labelEn: "ML-DSA-44",
    quantumResistant: true,
    isHybrid: false,
    signatureBytes: 2420,
    signatureMaxBytes: 2420,
    publicKeyBytes: 1312,
    referenceTotalBytes: 3732,
    referenceTotalMaxBytes: 3732,
    verifyMicros: 46.18,
  },
  {
    id: "hybrid-ml-dsa-44",
    label: "Ed25519 + ML-DSA-44 (Hibrit)",
    labelEn: "Ed25519 + ML-DSA-44 (Hybrid)",
    quantumResistant: true,
    isHybrid: true,
    signatureBytes: 2490,
    signatureMaxBytes: 2490,
    publicKeyBytes: 1345,
    referenceTotalBytes: 3835,
    referenceTotalMaxBytes: 3835,
    verifyMicros: 79.48,
  },
  {
    id: "ml-dsa-65",
    label: "ML-DSA-65",
    labelEn: "ML-DSA-65",
    quantumResistant: true,
    isHybrid: false,
    signatureBytes: 3309,
    signatureMaxBytes: 3309,
    publicKeyBytes: 1952,
    referenceTotalBytes: 5261,
    referenceTotalMaxBytes: 5261,
    verifyMicros: 66.0,
  },
  {
    id: "ml-dsa-87",
    label: "ML-DSA-87",
    labelEn: "ML-DSA-87",
    quantumResistant: true,
    isHybrid: false,
    signatureBytes: 4627,
    signatureMaxBytes: 4627,
    publicKeyBytes: 2592,
    referenceTotalBytes: 7219,
    referenceTotalMaxBytes: 7219,
    verifyMicros: 106.0,
  },
  {
    id: "slh-dsa-sha2-128s",
    label: "SLH-DSA-SHA2-128s",
    labelEn: "SLH-DSA-SHA2-128s",
    quantumResistant: true,
    isHybrid: false,
    signatureBytes: 7856,
    signatureMaxBytes: 7856,
    publicKeyBytes: 32,
    referenceTotalBytes: 7888,
    referenceTotalMaxBytes: 7888,
    verifyMicros: 300.08,
  },
];

/**
 * İşlem yükü ön ayarları.
 * Not: Ön ayar bayt değerlerine hesap/komut (instruction) ve yapısal overhead dahildir;
 * `custom-memo` için gerçek boyut girilen UTF-8 metinden hesaplanır.
 */
export type PayloadPreset = {
  id: PayloadId;
  label: string;
  labelEn?: string;
  /** Yapısal overhead dahil tahmini/sabit bayt değeri (`custom-memo` için 0). */
  bytes: number;
};

/**
 * Varsayılan işlem yükü ön ayarları.
 * Her değer ilgili işlem tipinin yapısal overhead'ini kapsar (`custom-memo` hariç).
 */
export const PAYLOAD_PRESETS: PayloadPreset[] = [
  {
    id: "sol-transfer",
    label: "Basit SOL Transferi",
    labelEn: "Simple SOL Transfer",
    bytes: 180,
  },
  {
    id: "spl-transfer",
    label: "SPL Token Transferi",
    labelEn: "SPL Token Transfer",
    bytes: 260,
  },
  {
    id: "defi-swap",
    label: "DeFi Swap / Çoklu Hesap",
    labelEn: "DeFi Swap / Multi-Account",
    bytes: 650,
  },
  {
    id: "custom-memo",
    label: "Özel metin (UTF-8)",
    labelEn: "Custom text (UTF-8)",
    bytes: 0,
  },
];

export type BudgetResult = {
  algorithmId: AlgorithmId;
  payloadId: PayloadId;
  keyMode: KeyMode;
  signatureBytes: number;
  publicKeyBytes: number; // Key-ID modunda 32
  payloadBytes: number;
  totalBytes: number;
  remainingBytes: number; // 0'ın altına düşmez
  overflowBytes: number; // sığıyorsa 0
  status: BudgetStatus;
};

export type AlgorithmComparisonRow = {
  algorithm: SignatureAlgorithm;
  budget: BudgetResult;
  fitsInV1: boolean;
  keyIdSavingsBytes: number;
};

export function getAlgorithm(id: AlgorithmId): SignatureAlgorithm {
  for (const algo of SIGNATURE_ALGORITHMS) {
    if (algo.id === id) return algo;
  }
  throw new Error("Bilinmeyen algoritma: " + id);
}

export function getPayloadPreset(id: PayloadId): PayloadPreset {
  for (const preset of PAYLOAD_PRESETS) {
    if (preset.id === id) return preset;
  }
  throw new Error("Bilinmeyen işlem tipi: " + id);
}

export function getLocalizedAlgorithmLabel(
  algo: SignatureAlgorithm,
  locale: Locale = "tr"
): string {
  if (locale === "en" && algo.labelEn) {
    return algo.labelEn;
  }
  return algo.label;
}

export function getLocalizedPayloadLabel(
  preset: PayloadPreset,
  locale: Locale = "tr"
): string {
  if (locale === "en" && preset.labelEn) {
    return preset.labelEn;
  }
  return preset.label;
}

// UTF-8 bayt uzunluğu (Türkçe karakterler 2 bayt, emoji 4 bayt sayılır)
export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Tam açık anahtar (`full`) ile 32 baytlık kayıtlı anahtar referansı (`key-id`)
 * arasındaki net bayt tasarrufunu hesaplar. Negatif değer çıkarsa 0 döner.
 */
export function getKeyIdSavings(algorithmId: AlgorithmId): number {
  const algo = getAlgorithm(algorithmId);
  const diff = algo.publicKeyBytes - KEY_HASH_REF_BYTES;
  return diff > 0 ? diff : 0;
}

export function calculateBudget(
  algorithmId: AlgorithmId,
  payloadId: PayloadId,
  keyMode: KeyMode,
  customText: string = "",
  useWorstCaseSignature: boolean = false
): BudgetResult {
  const algo = getAlgorithm(algorithmId);
  const preset = getPayloadPreset(payloadId);

  const signatureBytes = useWorstCaseSignature ? algo.signatureMaxBytes : algo.signatureBytes;
  const publicKeyBytes = keyMode === "key-id" ? KEY_HASH_REF_BYTES : algo.publicKeyBytes;
  const payloadBytes = payloadId === "custom-memo" ? utf8ByteLength(customText) : preset.bytes;

  const totalBytes = signatureBytes + publicKeyBytes + payloadBytes;

  let remainingBytes = SOLANA_V1_MAX_BYTES - totalBytes;
  let overflowBytes = 0;
  let status: BudgetStatus = "ok";

  if (totalBytes > SOLANA_V1_MAX_BYTES) {
    overflowBytes = totalBytes - SOLANA_V1_MAX_BYTES;
    remainingBytes = 0;
    status = "overflow";
  } else if (remainingBytes < CRITICAL_REMAINING_BYTES) {
    status = "critical";
  }

  return {
    algorithmId,
    payloadId,
    keyMode,
    signatureBytes,
    publicKeyBytes,
    payloadBytes,
    totalBytes,
    remainingBytes,
    overflowBytes,
    status,
  };
}

/**
 * Tüm algoritmaları mevcut işlem yükü, anahtar modu ve worst-case ayarlarıyla
 * 4.096 bayt v1 bütçesine göre kıyaslar.
 */
export function compareAll(
  payloadId: PayloadId,
  keyMode: KeyMode,
  customText: string = "",
  useWorstCaseSignature: boolean = false
): AlgorithmComparisonRow[] {
  const rows: AlgorithmComparisonRow[] = [];

  for (const algo of SIGNATURE_ALGORITHMS) {
    const budget = calculateBudget(
      algo.id,
      payloadId,
      keyMode,
      customText,
      useWorstCaseSignature
    );

    rows.push({
      algorithm: algo,
      budget,
      fitsInV1: budget.status !== "overflow",
      keyIdSavingsBytes: getKeyIdSavings(algo.id),
    });
  }

  return rows;
}

// Tablo tutarlılık kontrolü: hem tipik hem worst-case toplamları doğrular.
// Boş dizi dönerse tablo tutarlıdır.
export function checkReferenceTable(): string[] {
  const problems: string[] = [];

  for (const algo of SIGNATURE_ALGORITHMS) {
    const typicalSum = algo.signatureBytes + algo.publicKeyBytes;
    if (typicalSum !== algo.referenceTotalBytes) {
      problems.push(
        algo.id + " (typical): " + typicalSum + " != " + algo.referenceTotalBytes
      );
    }

    const worstCaseSum = algo.signatureMaxBytes + algo.publicKeyBytes;
    const expectedMaxTotal = algo.referenceTotalMaxBytes ?? algo.referenceTotalBytes;
    if (worstCaseSum !== expectedMaxTotal) {
      problems.push(
        algo.id + " (max): " + worstCaseSum + " != " + expectedMaxTotal
      );
    }
  }

  return problems;
}