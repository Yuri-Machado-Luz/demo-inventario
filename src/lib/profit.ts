import type { SaleItem } from "./types";

/**
 * Lucro bruto com custo pendente e itens presenteados, sem misturar:
 *
 * - Receita é só dos itens pagos (subtotal do brinde é 0; o total da
 *   venda já é líquido de desconto).
 * - Custo é de TODOS os itens com custo conhecido, incluindo os
 *   presenteados: item com custo dado de brinde reduz o lucro pelo
 *   custo; item de custo zero presenteado não muda nada.
 * - Itens com custo pendente (pagos ou presenteados) ficam fora do
 *   custo e do lucro — o lucro exibido é parcial e a interface avisa
 *   quantos itens estão pendentes.
 * - O desconto da venda é rateado proporcionalmente entre a receita
 *   paga conhecida e a pendente, para o lucro parcial não ser
 *   inflado nem punido pelo desconto inteiro. Sem pendências nem
 *   brindes, o resultado é idêntico a total líquido - custo total.
 */
export type ProfitSummary = {
  /** Receita líquida total (com desconto), só itens pagos. */
  revenue: number;
  /** Custo dos itens com custo conhecido, incluindo presenteados. */
  knownCost: number;
  /** Lucro bruto conhecido (parcial se houver custo pendente). */
  profit: number;
  /** Margem % sobre a receita paga líquida com custo conhecido. */
  marginPct: number | null;
  /** Unidades com custo pendente (pagas ou presenteadas). */
  pendingQuantity: number;
  hasPending: boolean;
  /** Unidades presenteadas no carrinho. */
  giftQuantity: number;
  /** Valor de tabela dos itens presenteados (referência). */
  giftValue: number;
};

type SaleLike = {
  total: number;
  items?: Pick<
    SaleItem,
    "unit_price" | "unit_cost" | "cost_status" | "is_gift" | "quantity" | "subtotal"
  >[];
};

export function summarizeProfit(sales: SaleLike[]): ProfitSummary {
  let revenue = 0;
  let knownCost = 0;
  let knownNetRevenue = 0;
  let pendingQuantity = 0;
  let giftQuantity = 0;
  let giftValue = 0;

  for (const sale of sales) {
    const total = Number(sale.total);
    revenue += total;
    const items = sale.items ?? [];
    // Subtotal bruto pago (brinde tem subtotal 0) e parte conhecida.
    const paidSubtotal = items.reduce(
      (sum, item) => sum + Number(item.subtotal),
      0,
    );
    const knownPaidSubtotal = items
      .filter((item) => !item.is_gift && item.cost_status !== "pendente")
      .reduce((sum, item) => sum + Number(item.subtotal), 0);
    // Rateio proporcional do desconto (total já é líquido). Venda só
    // de brindes tem total 0 e nenhuma receita conhecida.
    knownNetRevenue +=
      paidSubtotal > 0 ? total * (knownPaidSubtotal / paidSubtotal) : 0;

    for (const item of items) {
      if (item.is_gift) {
        giftQuantity += item.quantity;
        giftValue += Number(item.unit_price) * item.quantity;
      }
      if (item.cost_status === "pendente") {
        pendingQuantity += item.quantity;
      } else {
        // Custo de todos os itens conhecidos, pagos e presenteados.
        knownCost += Number(item.unit_cost ?? 0) * item.quantity;
      }
    }
  }

  const profit = knownNetRevenue - knownCost;
  return {
    revenue,
    knownCost,
    profit,
    marginPct: knownNetRevenue > 0 ? (profit / knownNetRevenue) * 100 : null,
    pendingQuantity,
    hasPending: pendingQuantity > 0,
    giftQuantity,
    giftValue,
  };
}

