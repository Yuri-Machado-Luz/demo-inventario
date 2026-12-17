"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { summarizeProfit } from "@/lib/profit";
import { resolvePeriod, type PeriodKey } from "@/lib/dates";
import { formatBRL, formatDateTime, round2 } from "@/lib/format";
import Link from "next/link";
import { EmptyState, MarginPct, PartialMark, ProfitTag } from "@/components/ui";
import { TrendChart, type TrendPoint } from "@/components/TrendChart";
import {
  costStatusLabel,
  paymentMethodLabel,
  type PaymentMethod,
  type Sale,
} from "@/lib/types";

const periods: { key: PeriodKey; label: string }[] = [
  { key: "hoje", label: "Hoje" },
  { key: "7d", label: "7 dias" },
  { key: "30d", label: "30 dias" },
  { key: "mes", label: "Este mês" },
  { key: "custom", label: "Personalizado" },
];

function csvCell(value: string | number): string {
  const text = String(value);
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function spDateKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Série diária de faturamento e lucro bruto, dias sem venda com zero.
 * Períodos acima de 62 dias agregam por semana.
 */
function buildTrend(sales: Sale[], fromDate: string, toDate: string): TrendPoint[] {
  const byDay = new Map<string, { faturamento: number; lucro: number }>();
  for (const sale of sales) {
    const key = spDateKey(sale.sold_at);
    const entry = byDay.get(key) ?? { faturamento: 0, lucro: 0 };
    entry.faturamento = round2(entry.faturamento + sale.total);
    entry.lucro = round2(entry.lucro + summarizeProfit([sale]).profit);
    byDay.set(key, entry);
  }
  const totalDays =
    Math.round(
      (Date.parse(`${toDate}T00:00:00Z`) - Date.parse(`${fromDate}T00:00:00Z`)) /
        86_400_000,
    ) + 1;
  const bucket = totalDays > 62 ? 7 : 1;
  const points: TrendPoint[] = [];
  for (let offset = 0; offset < totalDays; offset += bucket) {
    let faturamento = 0;
    let lucro = 0;
    for (let i = 0; i < bucket && offset + i < totalDays; i += 1) {
      const entry = byDay.get(addDaysYmd(fromDate, offset + i));
      if (entry) {
        faturamento += entry.faturamento;
        lucro += entry.lucro;
      }
    }
    const [, m, d] = addDaysYmd(fromDate, offset).split("-");
    points.push({
      label: `${d}/${m}`,
      faturamento: round2(faturamento),
      lucro: round2(lucro),
    });
  }
  return points;
}

export default function RelatorioPage() {
  const { ready, data } = useStore();
  const [periodKey, setPeriodKey] = useState<PeriodKey>("30d");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const period = resolvePeriod(
    periodKey,
    periodKey === "custom" ? from : undefined,
    periodKey === "custom" ? to : undefined,
  );

  const sales = useMemo(
    () =>
      data.sales
        .filter(
          (s) =>
            s.status === "concluida" &&
            s.sold_at >= period.startIso &&
            s.sold_at < period.endIso,
        )
        .sort((a, b) => b.sold_at.localeCompare(a.sold_at)),
    [data.sales, period.startIso, period.endIso],
  );

  const profit = summarizeProfit(sales);
  const averageTicket = sales.length ? profit.revenue / sales.length : 0;
  const totalDiscount = round2(sales.reduce((sum, s) => sum + s.discount, 0));
  const itemsSold = sales.reduce(
    (sum, s) => sum + s.items.reduce((n, i) => n + i.quantity, 0),
    0,
  );

  const byPayment = useMemo(() => {
    const map = new Map<PaymentMethod, { count: number; total: number }>();
    for (const sale of sales) {
      const entry = map.get(sale.payment_method) ?? { count: 0, total: 0 };
      entry.count += 1;
      entry.total = round2(entry.total + sale.total);
      map.set(sale.payment_method, entry);
    }
    return [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [sales]);

  const ranking = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        quantity: number;
        giftQuantity: number;
        pendingQuantity: number;
        revenue: number;
        cost: number;
      }
    >();
    for (const sale of sales) {
      for (const item of sale.items) {
        const entry = map.get(item.product_id) ?? {
          name: item.product_name,
          quantity: 0,
          giftQuantity: 0,
          pendingQuantity: 0,
          revenue: 0,
          cost: 0,
        };
        entry.quantity += item.quantity;
        if (item.is_gift) entry.giftQuantity += item.quantity;
        if (item.cost_status === "pendente") entry.pendingQuantity += item.quantity;
        else entry.cost = round2(entry.cost + (item.unit_cost ?? 0) * item.quantity);
        entry.revenue = round2(entry.revenue + item.subtotal);
        map.set(item.product_id, entry);
      }
    }
    return [...map.values()].sort(
      (a, b) => b.quantity - a.quantity || b.revenue - a.revenue,
    );
  }, [sales]);

  const rankingMax = Math.max(0, ...ranking.map((e) => e.revenue));

  const trend = useMemo(
    () => buildTrend(sales, period.fromDate, period.toDate),
    [sales, period.fromDate, period.toDate],
  );

  const exportCsv = () => {
    const money = (v: number) => v.toFixed(2).replace(".", ",");
    const header = [
      "Data",
      "Pagamento",
      "Produto",
      "Brinde",
      "Quantidade",
      "Preço de venda (un.)",
      "Valor cobrado",
      "Estado do custo",
      "Preço de custo (un.)",
      "CMV do item",
      "Lucro bruto do item",
      "Margem do item (%)",
      "Desconto da venda",
      "Total da venda",
      "Observação",
    ];
    const lines = sales.flatMap((sale) =>
      sale.items.map((item) => {
        const pending = item.cost_status === "pendente";
        const cost = (item.unit_cost ?? 0) * item.quantity;
        const itemProfit = item.subtotal - cost;
        return [
          formatDateTime(sale.sold_at),
          paymentMethodLabel[sale.payment_method],
          item.product_name,
          item.is_gift ? "Sim" : "Não",
          item.quantity,
          money(item.unit_price),
          money(item.subtotal),
          costStatusLabel[item.cost_status],
          pending ? "" : money(item.unit_cost ?? 0),
          pending ? "" : money(cost),
          pending ? "" : money(itemProfit),
          pending || item.subtotal <= 0
            ? ""
            : money((itemProfit / item.subtotal) * 100),
          money(sale.discount),
          money(sale.total),
          sale.notes ?? "",
        ]
          .map(csvCell)
          .join(";");
      }),
    );
    const blob = new Blob(["\ufeff" + [header.join(";"), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio-demo-inventario-${period.fromDate}-a-${period.toDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!ready) return <p className="empty" role="status">Carregando…</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="display">Relatório de vendas</h1>
          <p className="lede">{period.label} · vendas concluídas</p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-ghost btn-export"
            onClick={exportCsv}
            disabled={sales.length === 0}
          >
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="card report-controls">
        <div className="toolbar report-periods" role="group" aria-label="Período">
          {periods.map((p) => (
            <button
              key={p.key}
              type="button"
              className="chip report-chip"
              aria-pressed={periodKey === p.key}
              onClick={() => {
                if (p.key === "custom" && (!from || !to)) {
                  setFrom(period.fromDate);
                  setTo(period.toDate);
                }
                setPeriodKey(p.key);
              }}
            >
              <span
                aria-hidden
                className="chip-check"
                style={{ visibility: periodKey === p.key ? "visible" : "hidden" }}
              >
                ✓
              </span>
              {p.label}
            </button>
          ))}
        </div>
        <div className="report-dates">
          <div className="field">
            <label htmlFor="rel-from">De</label>
            <input
              id="rel-from"
              className="input"
              type="date"
              value={periodKey === "custom" ? from : period.fromDate}
              disabled={periodKey !== "custom"}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="rel-to">Até</label>
            <input
              id="rel-to"
              className="input"
              type="date"
              value={periodKey === "custom" ? to : period.toDate}
              disabled={periodKey !== "custom"}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <p className="field-error report-date-error" role="alert">
            {periodKey === "custom" && from && to && from > to
              ? "A data inicial precisa ser anterior à data final."
              : "\u00a0"}
          </p>
        </div>
      </div>

      {profit.hasPending ? (
        <p className="notice" style={{ marginBottom: "1rem", display: "flex", flexWrap: "wrap", gap: "0.4rem 0.8rem", alignItems: "center" }}>
          <PartialMark />
          <span>
            {profit.pendingQuantity}{" "}
            {profit.pendingQuantity === 1
              ? "item vendido com custo pendente"
              : "itens vendidos com custo pendente"}
            . O lucro bruto não inclui o custo{" "}
            {profit.pendingQuantity === 1 ? "desse item" : "desses itens"}.
          </span>
          <Link href="/produtos?pendentes=1" className="alert-action">
            Informar custos
          </Link>
        </p>
      ) : null}

      <div className="report-grid">
        <section className="card" aria-label="Resumo do período">
          <p className="stat-label">Resumo do período</p>
          <dl className="cascade">
            <div className="line">
              <dt>Vendas</dt>
              <dd>{formatBRL(round2(profit.revenue + totalDiscount))}</dd>
            </div>
            {totalDiscount > 0 ? (
              <div className="line">
                <dt>Descontos</dt>
                <dd className="negative">− {formatBRL(totalDiscount)}</dd>
              </div>
            ) : null}
            <div className="line subtotal">
              <dt>Faturamento</dt>
              <dd>{formatBRL(profit.revenue)}</dd>
            </div>
            <div className="line">
              <dt>
                Custo das mercadorias
                {profit.hasPending ? <PartialMark /> : null}
              </dt>
              <dd>− {formatBRL(profit.knownCost)}</dd>
            </div>
            <div className="line total">
              <dt>
                Lucro bruto
                {profit.hasPending ? <PartialMark /> : null}
              </dt>
              <dd>
                <ProfitTag value={profit.profit} size="lg" />
                <span className="cascade-note">
                  <MarginPct pct={profit.marginPct} />
                  {profit.giftQuantity > 0 ? (
                    <span className="pct">
                      {profit.giftQuantity}{" "}
                      {profit.giftQuantity === 1 ? "item de brinde" : "itens de brinde"}
                    </span>
                  ) : null}
                </span>
              </dd>
            </div>
          </dl>
        </section>
        <div className="report-side">
          <div className="card">
            <p className="stat-label">Ticket médio</p>
            <p className="stat-value">{formatBRL(averageTicket)}</p>
            <p className="stat-note">
              {sales.length === 0
                ? "Nenhuma venda no período"
                : `${sales.length} ${sales.length === 1 ? "venda" : "vendas"} no período`}
            </p>
          </div>
          <div className="card">
            <p className="stat-label">Itens vendidos</p>
            <p className="stat-value">{itemsSold - profit.giftQuantity}</p>
            {profit.giftQuantity > 0 ? (
              <p className="stat-note">
                + {profit.giftQuantity}{" "}
                {profit.giftQuantity === 1 ? "item de brinde" : "itens de brinde"}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <section className="card trend-card" aria-label="Tendência do período">
        <div className="trend-head">
          <h2 className="section" style={{ margin: 0 }}>Tendência</h2>
          <p className="trend-legend">
            <span><span aria-hidden className="legend-line legend-revenue" />Faturamento</span>
            <span>
              <span
                aria-hidden
                className={`legend-line ${profit.profit < 0 ? "legend-loss" : "legend-profit"}`}
              />
              Lucro bruto
            </span>
          </p>
        </div>
        {sales.length === 0 ? (
          <EmptyState
            title="Sem vendas no período"
            text="A tendência aparece quando houver vendas registradas."
          />
        ) : (
          <TrendChart data={trend} />
        )}
      </section>

      <div className="report-columns">
      <section aria-label="Por forma de pagamento">
      <h2 className="section">Por forma de pagamento</h2>
      <div className="card">
        {byPayment.length === 0 ? (
          <EmptyState title="Nenhuma venda no período" />
        ) : (
          <div className="rows">
            {byPayment.map(([method, entry]) => (
              <div key={method} style={{ padding: "0.7rem 0.2rem", borderBottom: "1px solid var(--border)" }}>
                <div className="row" style={{ padding: 0, borderBottom: 0 }}>
                  <div className="row-main">
                    <p className="row-title">
                      {paymentMethodLabel[method]}
                      <span className="payment-share">
                        {entry.count} {entry.count === 1 ? "venda" : "vendas"}
                      </span>
                    </p>
                  </div>
                  <div className="row-side money">
                    <strong>{formatBRL(entry.total)}</strong>
                    <span className="payment-share">
                      {profit.revenue > 0
                        ? `${Math.round((entry.total / profit.revenue) * 100)}%`
                        : "—"}
                    </span>
                  </div>
                </div>
                <div className="bar" aria-hidden>
                  <span
                    style={{
                      width: `${profit.revenue > 0 ? Math.max(4, (entry.total / profit.revenue) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      </section>

      <section aria-label="Produtos mais vendidos">
      <h2 className="section">Produtos mais vendidos</h2>
      <div className="card">
        {ranking.length === 0 ? (
          <EmptyState title="Nenhum item vendido no período" />
        ) : (
          <>
            <ol className="rows" style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {ranking.map((entry, index) => {
                const itemProfit = round2(entry.revenue - entry.cost);
                const margin =
                  entry.revenue > 0 && entry.pendingQuantity === 0
                    ? (itemProfit / entry.revenue) * 100
                    : null;
                const sold = entry.quantity - entry.giftQuantity;
                return (
                  <li className="row" key={entry.name}>
                    <span className="rank-num" aria-hidden>{index + 1}</span>
                    <div className="row-main">
                      <p className="row-title">{entry.name}</p>
                      <p className="row-sub">
                        {sold} vendido{sold === 1 ? "" : "s"}
                        {entry.giftQuantity > 0 ? ` · ${entry.giftQuantity} de brinde` : ""}
                        {entry.pendingQuantity > 0
                          ? ` · ${entry.pendingQuantity} com custo pendente`
                          : ""}
                      </p>
                      <div className="bar bar-thin" aria-hidden>
                        <span
                          style={{
                            width: `${rankingMax > 0 ? Math.max(4, (entry.revenue / rankingMax) * 100) : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="rank-value">
                      <span className="rank-total">{formatBRL(entry.revenue)}</span>
                      <span className="rank-profit">
                        <ProfitTag value={itemProfit} size="sm" />
                        {entry.pendingQuantity > 0 ? (
                          <PartialMark />
                        ) : margin !== null ? (
                          <span className="pct">
                            (<MarginPct pct={margin} bare />)
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="hint" style={{ marginTop: "0.8rem" }}>
              Lucro por produto antes do desconto da venda; o desconto entra no
              lucro bruto total acima.
            </p>
          </>
        )}
      </div>

      </section>
      </div>

      <h2 className="section">Vendas do período</h2>
      {sales.length === 0 ? (
        <div className="card">
          <EmptyState
            title="Nenhuma venda no período"
            text="Ajuste o período ou registre uma venda no ponto de venda."
          />
        </div>
      ) : (
        <ul className="sale-cards">
          {sales.map((sale) => {
            const summary = summarizeProfit([sale]);
            const onlyGifts = sale.items.length > 0 && sale.items.every((i) => i.is_gift);
            return (
              <li key={sale.id} className="card sale-card">
                <div className="sale-head">
                  <span className="sale-total">{formatBRL(sale.total)}</span>
                  <span className="sale-meta">
                    {onlyGifts ? "Somente brindes" : paymentMethodLabel[sale.payment_method]}{" "}
                    · {formatDateTime(sale.sold_at)}
                  </span>
                  {!onlyGifts && sale.items.some((i) => i.is_gift) ? (
                    <span className="badge badge-brinde">
                      <span aria-hidden className="badge-dot" />
                      Com brinde
                    </span>
                  ) : null}
                  <span style={{ marginLeft: "auto", display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
                    <ProfitTag value={summary.profit} size="sm" />
                    {summary.hasPending ? <PartialMark /> : null}
                  </span>
                </div>
                <p className="sale-notes">
                  {sale.items
                    .map((i) => `${i.quantity}× ${i.product_name}${i.is_gift ? " (brinde)" : ""}`)
                    .join(" · ")}
                  {sale.discount > 0 ? ` · Desconto de ${formatBRL(sale.discount)}` : ""}
                </p>
                {sale.notes ? <p className="sale-notes">{sale.notes}</p> : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
