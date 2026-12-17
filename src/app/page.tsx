"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { summarizeProfit } from "@/lib/profit";
import { todayRangeSp } from "@/lib/dates";
import { formatBRL, formatDateTime } from "@/lib/format";
import { paymentMethodLabel } from "@/lib/types";
import { CostBadge, LowStockBadge, MarginPct, PartialMark, ProfitTag } from "@/components/ui";

export default function PainelPage() {
  const { ready, data, restoreSeed, clearAll } = useStore();
  const [confirming, setConfirming] = useState<"seed" | "clear" | null>(null);

  const todaySales = useMemo(() => {
    const { startIso, endIso } = todayRangeSp();
    return data.sales.filter(
      (s) => s.status === "concluida" && s.sold_at >= startIso && s.sold_at < endIso,
    );
  }, [data.sales]);

  const profit = summarizeProfit(todaySales);
  const active = data.products.filter((p) => p.active);
  const lowStock = active.filter((p) => p.quantity <= p.min_quantity);
  const outOfStock = active.filter((p) => p.quantity === 0);
  const totalItems = active.reduce((sum, p) => sum + p.quantity, 0);
  const pending = active.filter((p) => p.cost_status === "pendente");
  const stockValue = active.reduce(
    (sum, p) => sum + (p.sale_price ?? 0) * p.quantity,
    0,
  );
  const recentSales = data.sales.slice(0, 5);

  if (!ready) return <p className="empty">Carregando…</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="display">Painel</h1>
          <p className="lede">
            Inventário e vendas da loja de exemplo. Tudo o que você fizer aqui fica
            salvo apenas neste navegador.
          </p>
        </div>
        <div className="page-actions">
          <Link href="/produtos" className="btn btn-ghost">Novo produto</Link>
          <Link href="/vendas" className="btn">Nova venda</Link>
        </div>
      </div>

      <div className="grid grid-2 grid-4" style={{ marginTop: "1.25rem" }}>
        <Link href="/relatorio" className="card">
          <p className="stat-label">Vendas hoje</p>
          <p className="stat-value accent">{formatBRL(profit.revenue)}</p>
          <p className="stat-note">
            {todaySales.length === 0
              ? "Nenhuma venda registrada"
              : `${todaySales.length} ${todaySales.length === 1 ? "venda" : "vendas"}`}
          </p>
        </Link>
        <Link href="/relatorio" className="card">
          <p className="stat-label">Lucro bruto hoje</p>
          <p className="stat-value">
            <ProfitTag value={profit.profit} size="lg" />
          </p>
          <p className="stat-note">
            <MarginPct pct={profit.marginPct} />
            {profit.hasPending ? <PartialMark /> : null}
          </p>
        </Link>
        <Link href="/produtos" className="card">
          <p className="stat-label">Itens em estoque</p>
          <p className="stat-value">{totalItems}</p>
          <p className="stat-note">
            {active.length} {active.length === 1 ? "produto" : "produtos"}
            {lowStock.length > 0 ? ` · ${lowStock.length} em estoque baixo` : ""}
          </p>
        </Link>
        <Link href="/produtos" className="card">
          <p className="stat-label">Valor em estoque</p>
          <p className="stat-value">{formatBRL(stockValue)}</p>
          <p className="stat-note">pelo preço de venda</p>
        </Link>
      </div>

      {pending.length > 0 ? (
        <Link href="/produtos?pendentes=1" className="alert-link" role="status">
          <span>
            {pending.length}{" "}
            {pending.length === 1
              ? "produto com custo pendente"
              : "produtos com custo pendente"}
            .
          </span>
          <span className="alert-action">Informar custos</span>
        </Link>
      ) : null}

      {outOfStock.length > 0 ? (
        <>
          <h2 className="section">Esgotados</h2>
          <div className="card">
            <div className="rows">
              {outOfStock.map((p) => (
                <div className="row" key={p.id}>
                  <div className="row-main">
                    <p className="row-title">
                      <Link href={`/produtos/${p.id}`}>{p.name}</Link>{" "}
                      <LowStockBadge product={p} /> <CostBadge product={p} />
                    </p>
                    <p className="row-sub">
                      {p.quantity} em estoque · mínimo de {p.min_quantity}
                    </p>
                  </div>
                  <div className="row-side money">{formatBRL(p.sale_price)}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}

      <h2 className="section">Vendas recentes</h2>
      <div className="card">
        {recentSales.length === 0 ? (
          <p className="empty">
            Nenhuma venda registrada. Abra <Link href="/vendas">Vendas</Link>{" "}
            para registrar a primeira.
          </p>
        ) : (
          <div className="rows">
            {recentSales.map((sale) => (
              <div className="row" key={sale.id}>
                <div className="row-main">
                  <p className="row-title">
                    {sale.items
                      .map((i) => `${i.quantity}× ${i.product_name}${i.is_gift ? " (brinde)" : ""}`)
                      .join(", ")}{" "}
                    {sale.status === "cancelada" ? (
                      <span className="badge badge-cancelada">
                        <span aria-hidden className="badge-dot" />
                        Cancelada
                      </span>
                    ) : sale.items.some((i) => i.is_gift) ? (
                      <span className="badge badge-brinde">
                        <span aria-hidden className="badge-dot" />
                        Com brinde
                      </span>
                    ) : null}
                  </p>
                  <p className="row-sub">
                    {formatDateTime(sale.sold_at)} ·{" "}
                    {paymentMethodLabel[sale.payment_method]}
                  </p>
                </div>
                <div className="row-side money">{formatBRL(sale.total)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="footer-note">
        <p>
          Demonstração local: os dados ficam no localStorage deste navegador e
          nada é enviado para servidor. Não use para fins profissionais.
        </p>
        {confirming === null ? (
          <p style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setConfirming("seed")}
            >
              Restaurar dados de exemplo
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small btn-danger-ghost"
              onClick={() => setConfirming("clear")}
            >
              Limpar todos os dados
            </button>
          </p>
        ) : (
          <p style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
            <span>
              {confirming === "seed"
                ? "Substituir os dados atuais pelos de exemplo?"
                : "Apagar todos os produtos, movimentações e vendas desta demo?"}
            </span>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                if (confirming === "seed") restoreSeed();
                else clearAll();
                setConfirming(null);
              }}
            >
              Confirmar
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setConfirming(null)}
            >
              Voltar
            </button>
          </p>
        )}
      </div>
    </>
  );
}
