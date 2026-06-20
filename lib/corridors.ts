// Payout corridors. WanderPay's engine is identical for every country — only the
// local last-mile rail + currency differ, handled by a licensed off-ramp partner
// per corridor. FX rates are indicative (presentational only); the rail is USDC.

export type Corridor = {
  /** ISO country code. */
  code: string;
  country: string;
  flag: string;
  /** Local instant-payment rail the recipient already uses. */
  rail: string;
  /** ISO currency code. */
  currency: string;
  symbol: string;
  /** Indicative local-currency units per 1 USD. */
  usdRate: number;
  destinationLabel: string;
  destinationPlaceholder: string;
};

export const CORRIDORS: Corridor[] = [
  {
    code: "TH",
    country: "Thailand",
    flag: "🇹🇭",
    rail: "PromptPay",
    currency: "THB",
    symbol: "฿",
    usdRate: 36.5,
    destinationLabel: "PromptPay number",
    destinationPlaceholder: "08X-XXX-XXXX or national ID",
  },
  {
    code: "ID",
    country: "Indonesia",
    flag: "🇮🇩",
    rail: "GoPay / OVO / DANA",
    currency: "IDR",
    symbol: "Rp",
    usdRate: 16200,
    destinationLabel: "e-wallet / phone number",
    destinationPlaceholder: "08XX-XXXX-XXXX",
  },
  {
    code: "IN",
    country: "India",
    flag: "🇮🇳",
    rail: "UPI",
    currency: "INR",
    symbol: "₹",
    usdRate: 83.5,
    destinationLabel: "UPI ID",
    destinationPlaceholder: "name@bank",
  },
  {
    code: "PH",
    country: "Philippines",
    flag: "🇵🇭",
    rail: "GCash / InstaPay",
    currency: "PHP",
    symbol: "₱",
    usdRate: 58,
    destinationLabel: "GCash number",
    destinationPlaceholder: "09XX-XXX-XXXX",
  },
  {
    code: "VN",
    country: "Vietnam",
    flag: "🇻🇳",
    rail: "VietQR",
    currency: "VND",
    symbol: "₫",
    usdRate: 25400,
    destinationLabel: "VietQR / bank account",
    destinationPlaceholder: "Account number",
  },
  {
    code: "BR",
    country: "Brazil",
    flag: "🇧🇷",
    rail: "Pix",
    currency: "BRL",
    symbol: "R$",
    usdRate: 5.4,
    destinationLabel: "Pix key",
    destinationPlaceholder: "CPF, email, or phone",
  },
  {
    code: "MX",
    country: "Mexico",
    flag: "🇲🇽",
    rail: "SPEI",
    currency: "MXN",
    symbol: "MX$",
    usdRate: 17.5,
    destinationLabel: "CLABE (SPEI)",
    destinationPlaceholder: "18-digit CLABE",
  },
  {
    code: "NG",
    country: "Nigeria",
    flag: "🇳🇬",
    rail: "Bank transfer",
    currency: "NGN",
    symbol: "₦",
    usdRate: 1550,
    destinationLabel: "Bank account (NUBAN)",
    destinationPlaceholder: "10-digit account number",
  },
];

export const DEFAULT_CORRIDOR = "TH";

export function getCorridor(code: string): Corridor {
  return CORRIDORS.find((c) => c.code === code) ?? CORRIDORS[0];
}
