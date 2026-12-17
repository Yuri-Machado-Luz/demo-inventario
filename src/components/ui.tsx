"use client";

import type { ReactNode } from "react";
import type { Product } from "@/lib/types";
import { formatPct, formatSignedBRL, unitMargin } from "@/lib/format";

/**
 * Indicadores de resultado, mesmo padrão do Vira Tempo:
 * - ProfitTag: dinheiro é tipografia tabular com sinal e cor de
 *   sinal, nunca badge nem bloco sólido. Zero é neutro.
 * - MarginPct: percentual é contexto secundário, texto menor sem
 *   caixa, entre parênteses ao lado do valor em R$.
 * - PartialMark: ponto âmbar + "parcial", sem caixa.
 * Badge fica reservado a estado (Brinde, Custo pendente, Arquivado,
 * Esgotado, Cancelada), só contorno fino com ponto.
 */

export function CostBadge({ product }: { product: Product }) {
  if (product.cost_status === "pendente") {
    return (
      <span className="badge badge-pendente">
        <span aria-hidden className="badge-dot" />
        Custo pendente
      </span>
    );
  }
  if (product.cost_status === "brinde") {
    return (
      <span className="badge badge-brinde">
        <span aria-hidden className="badge-dot" />
        Brinde
      </span>
    );
  }
  return null;
}

export function LowStockBadge({ product }: { product: Product }) {
  if (!product.active) {
    return (
      <span className="badge">
        <span aria-hidden className="badge-dot" />
        Arquivado
      </span>
    );
  }
  if (product.quantity <= 0) {
    return (
      <span className="badge badge-baixo">
        <span aria-hidden className="badge-dot" />
        Esgotado
      </span>
    );
  }
  if (product.quantity <= product.min_quantity) {
    return (
      <span className="badge badge-baixo">
        <span aria-hidden className="badge-dot" />
        Estoque baixo
      </span>
    );
  }
  return null;
}

type TagSize = "sm" | "md" | "lg";

export function ProfitTag({
  value,
  size = "md",
  label = "Lucro bruto",
}: {
  value: number;
  size?: TagSize;
  label?: string;
}) {
  const tone = value > 0 ? "is-positive" : value < 0 ? "is-negative" : "is-neutral";
  return (
    <span
      className={`profit-tag profit-${size} ${tone}`}
      aria-label={`${label} de ${formatSignedBRL(value)}`}
      title={label}
    >
      {formatSignedBRL(value)}
    </span>
  );
}

/** Percentual secundário. `bare` mostra só o número, para "(45%)". */
export function MarginPct({
  pct,
  bare = false,
}: {
  pct: number | null | undefined;
  bare?: boolean;
}) {
  if (pct === null || pct === undefined) return null;
  const tone = pct > 0 ? "is-positive" : pct < 0 ? "is-negative" : "is-neutral";
  const formatted = formatPct(pct).replace("-", "−");
  return (
    <span className={`margin-pct ${tone}`}>
      {bare ? formatted : `Margem de ${formatted}`}
    </span>
  );
}

export function PartialMark() {
  return (
    <span
      className="partial-mark"
      title="Há itens com custo pendente; o lucro bruto está parcial"
    >
      <span aria-hidden className="badge-dot" />
      parcial
    </span>
  );
}

/** Margem por unidade: valor com sinal em destaque, percentual secundário. */
export function MarginText({ product }: { product: Product }) {
  if (product.cost_status === "pendente") {
    return <span className="pct">margem pendente</span>;
  }
  const margin = unitMargin(product.cost_price, product.sale_price);
  if (!margin) return <span className="pct">sem preço de venda</span>;
  return (
    <span className="money">
      margem <ProfitTag value={margin.value} size="sm" label="Margem por unidade" />{" "}
      {margin.pct !== null ? (
        <span className="pct">
          (<MarginPct pct={margin.pct} bare />)
        </span>
      ) : null}
    </span>
  );
}


/** Estado vazio padronizado: título, frase curta e ação opcional. */
export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <p className="empty-state-title">{title}</p>
      {text ? <p className="empty-state-text">{text}</p> : null}
      {action ? <div className="empty-state-action">{action}</div> : null}
    </div>
  );
}
