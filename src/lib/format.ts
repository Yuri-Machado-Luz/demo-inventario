const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return brl.format(value);
}

export function formatSignedBRL(value: number): string {
  if (value > 0) return `+${brl.format(value)}`;
  if (value < 0) return `−${brl.format(Math.abs(value))}`;
  return brl.format(0);
}

export function unitMargin(
  cost: number | null | undefined,
  price: number | null | undefined,
): { value: number; pct: number | null } | null {
  if (price === null || price === undefined) return null;
  const value = price - (cost ?? 0);
  return { value, pct: price > 0 ? (value / price) * 100 : null };
}

export function formatPct(pct: number | null | undefined): string {
  if (pct === null || pct === undefined) return "—";
  return `${pct.toFixed(1).replace(".", ",")}%`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

/** Aceita "12,50", "12.50" e "R$ 12,50". Vazio vira null. */
export function parseMoney(raw: string): number | null {
  let cleaned = raw.replace(/[R$\s]/g, "");
  cleaned = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  if (!cleaned) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}

export function moneyInput(value: number | null): string {
  if (value === null) return "";
  return value.toFixed(2).replace(".", ",");
}

export const round2 = (value: number) => Math.round(value * 100) / 100;
