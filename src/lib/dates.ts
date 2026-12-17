/**
 * Períodos do relatório no fuso America/Sao_Paulo.
 *
 * O Brasil não usa horário de verão desde 2019, então os limites do dia
 * são montados com o deslocamento fixo -03:00 a partir da data civil
 * em São Paulo (obtida via Intl, independente do fuso do servidor).
 */

export type PeriodKey = "hoje" | "7d" | "30d" | "mes" | "custom";

export type PeriodRange = {
  key: PeriodKey;
  /** Início inclusivo (ISO com fuso). */
  startIso: string;
  /** Fim exclusivo (ISO com fuso). */
  endIso: string;
  /** Rótulo amigável, ex.: "01/12/2026 a 16/12/2026". */
  label: string;
  fromDate: string; // YYYY-MM-DD (São Paulo)
  toDate: string; // YYYY-MM-DD (São Paulo, inclusivo)
};

const SP_OFFSET = "-03:00";

function spToday(): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

function toYmd(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return toYmd(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

function formatYmd(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y}`;
}

function isValidYmd(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export function resolvePeriod(
  periodo: string | undefined,
  de: string | undefined,
  ate: string | undefined,
): PeriodRange {
  const { y, m, d } = spToday();
  const today = toYmd(y, m, d);

  let key: PeriodKey = "hoje";
  let from = today;
  let to = today;

  switch (periodo) {
    case "7d":
      key = "7d";
      from = addDays(today, -6);
      break;
    case "30d":
      key = "30d";
      from = addDays(today, -29);
      break;
    case "mes":
      key = "mes";
      from = toYmd(y, m, 1);
      break;
    case "custom":
      if (isValidYmd(de) && isValidYmd(ate) && de <= ate) {
        key = "custom";
        from = de;
        to = ate;
      }
      break;
    default:
      key = "hoje";
  }

  return {
    key,
    startIso: `${from}T00:00:00${SP_OFFSET}`,
    endIso: `${addDays(to, 1)}T00:00:00${SP_OFFSET}`,
    label:
      from === to
        ? formatYmd(from)
        : `${formatYmd(from)} a ${formatYmd(to)}`,
    fromDate: from,
    toDate: to,
  };
}

/** Início/fim do dia de hoje em São Paulo (para o painel). */
export function todayRangeSp(): { startIso: string; endIso: string } {
  const { startIso, endIso } = resolvePeriod("hoje", undefined, undefined);
  return { startIso, endIso };
}
