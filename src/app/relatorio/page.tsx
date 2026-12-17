"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { summarizeProfit } from "@/lib/profit";
import { resolvePeriod, type PeriodKey } from "@/lib/dates";
import { formatBRL, formatPct, round2 } from "@/lib/format";
import { paymentMethodLabel, type PaymentMethod } from "@/lib/types";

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
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [sales]);

  const exportCsv = () => {
    const header = [
      "Produto",
      "Quantidade",
      "Brinde",
      "Custo pendente",
      "Faturamento do item",
      "CMV do item",
      "Lucro bruto do item",
      "Margem do item (%)",
    ];
    const lines = ranking.map((entry) => {
      const itemProfit = round2(entry.revenue - entry.cost);
      const margin =
        entry.revenue > 0 && entry.pendingQuantity === 0
          ? ((itemProfit / entry.revenue) * 100).toFixed(1).replace(".", ",")
          : "";
      const money = (v: number) => v.toFixed(2).replace(".", ",");
      return [
        entry.name,
        entry.quantity,
        entry.giftQuantity,
        entry.pendingQuantity,
        money(entry.revenue),
        money(entry.cost),
        money(itemProfit),
        margin,
      ]
        .map(csvCell)
        .join(";");
    });
    const blob = new Blob(["﻿" + [header.join(";"), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio-demo-inventario-${period.fromDate}-a-${period.toDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!ready) return <p className="empty">Carregando…</p>;

  return (
    <>
      <h1 className="display">Relatório</h1>
      <p className="lede">
        Faturamento, custo das mercadorias (CMV) e lucro bruto do período, a
        partir do custo registrado no momento de cada venda.
      </p>

      <div className="toolbar" role="group" aria-label="Período">
        {periods.map((p) => (
          <button
            key={p.key}
            type="button"
            className="chip"
            aria-pressed={periodKey === p.key}
            onClick={() => setPeriodKey(p.key)}
          >
            {p.label}
          </button>
        ))}
        <span className="pct">{period.label}</span>
      </div>

      {periodKey === "custom" ? (
        <div className="toolbar">
          <div className="field">
            <label htmlFor="rel-from">De</label>
            <input
              id="rel-from"
              className="input"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="rel-to">Até</label>
            <input
              id="rel-to"
              className="input"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        </div>
      ) : null}

      {profit.hasPending ? (
        <p className="notice" style={{ marginBottom: "1rem" }}>
          {profit.pendingQuantity} item(ns) vendido(s) com custo pendente ficam
          fora do CMV e do lucro. O lucro abaixo é parcial até o custo ser
          incluído no cadastro.
        </p>
      ) : null}

      <div className="grid grid-2 grid-4">
        <div className="card">
          <p className="stat-label">Faturamento</p>
          <p className="stat-value">{formatBRL(profit.revenue)}</p>
          <p className="stat-note">
            {sales.length} {sales.length === 1 ? "venda" : "vendas"} no período
          </p>
        </div>
        <div className="card">
          <p className="stat-label">CMV</p>
          <p className="stat-value">{formatBRL(profit.knownCost)}</p>
          <p className="stat-note">custo das mercadorias vendidas</p>
        </div>
        <div className="card">
          <p className="stat-label">Lucro bruto</p>
          <p className="stat-value">{formatBRL(profit.profit)}</p>
          <p className="stat-note">
            margem <span className="pct">{formatPct(profit.marginPct)}</span>
            {profit.giftQuantity > 0
              ? ` · ${profit.giftQuantity} brinde(s), ${formatBRL(profit.giftValue)} de tabela`
              : ""}
          </p>
        </div>
        <div className="card">
          <p className="stat-label">Ticket médio</p>
          <p className="stat-value">{formatBRL(averageTicket)}</p>
          <p className="stat-note">faturamento por venda</p>
        </div>
      </div>

      <h2 className="section">Por forma de pagamento</h2>
      <div className="card">
        {byPayment.length === 0 ? (
          <p className="empty">Nenhuma venda no período.</p>
        ) : (
          <div className="rows">
            {byPayment.map(([method, entry]) => (
              <div className="row" key={method}>
                <div className="row-main">
                  <p className="row-title">{paymentMethodLabel[method]}</p>
                  <p className="row-sub">
                    {entry.count} {entry.count === 1 ? "venda" : "vendas"}
                  </p>
                </div>
                <div className="row-side money">{formatBRL(entry.total)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <h2 className="section">Ranking de produtos</h2>
      <div className="card">
        {ranking.length === 0 ? (
          <p className="empty">Nenhum item vendido no período.</p>
        ) : (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th className="num">Qtd.</th>
                    <th className="num">Faturamento</th>
                    <th className="num">CMV</th>
                    <th className="num">Lucro bruto</th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((entry) => {
                    const itemProfit = round2(entry.revenue - entry.cost);
                    const margin =
                      entry.revenue > 0 && entry.pendingQuantity === 0
                        ? (itemProfit / entry.revenue) * 100
                        : null;
                    return (
                      <tr key={entry.name}>
                        <td>
                          {entry.name}
                          {entry.giftQuantity > 0 ? (
                            <span className="pct"> · {entry.giftQuantity} de brinde</span>
                          ) : null}
                          {entry.pendingQuantity > 0 ? (
                            <span className="pct">
                              {" "}
                              · {entry.pendingQuantity} com custo pendente
                            </span>
                          ) : null}
                        </td>
                        <td className="num">{entry.quantity}</td>
                        <td className="num">{formatBRL(entry.revenue)}</td>
                        <td className="num">{formatBRL(entry.cost)}</td>
                        <td className="num">
                          {formatBRL(itemProfit)}{" "}
                          <span className="pct">({formatPct(margin)})</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="hint" style={{ marginTop: "0.8rem" }}>
              Lucro por produto antes do desconto da venda; o desconto entra no
              lucro bruto total acima.
            </p>
            <p style={{ marginTop: "0.8rem" }}>
              <button type="button" className="btn btn-ghost btn-small" onClick={exportCsv}>
                Exportar CSV
              </button>
            </p>
          </>
        )}
      </div>
    </>
  );
}
