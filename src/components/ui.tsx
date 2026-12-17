"use client";

import type { Product } from "@/lib/types";
import { formatBRL, formatPct, unitMargin } from "@/lib/format";

export function CostBadge({ product }: { product: Product }) {
  if (product.cost_status === "pendente") {
    return <span className="badge badge-pendente">Custo pendente</span>;
  }
  if (product.cost_status === "brinde") {
    return <span className="badge badge-brinde">Brinde</span>;
  }
  return null;
}

export function LowStockBadge({ product }: { product: Product }) {
  if (!product.active) return <span className="badge">Arquivado</span>;
  if (product.quantity <= 0) {
    return <span className="badge badge-baixo">Sem estoque</span>;
  }
  if (product.quantity <= product.min_quantity) {
    return <span className="badge badge-baixo">Estoque baixo</span>;
  }
  return null;
}

/** Margem por unidade: valor em destaque, percentual secundário. */
export function MarginText({ product }: { product: Product }) {
  if (product.cost_status === "pendente") {
    return <span className="pct">margem pendente</span>;
  }
  const margin = unitMargin(product.cost_price, product.sale_price);
  if (!margin) return <span className="pct">sem preço de venda</span>;
  return (
    <span className="money">
      margem {formatBRL(margin.value)}{" "}
      <span className="pct">({formatPct(margin.pct)})</span>
    </span>
  );
}
