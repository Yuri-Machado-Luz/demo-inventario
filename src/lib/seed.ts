import type { DemoData, Product, Sale, StockMovement } from "./types";
import { round2 } from "./format";

/**
 * Dados fictícios de uma loja genérica, só para a demonstração abrir
 * com conteúdo. Nenhum dado real.
 */
export function seedData(): DemoData {
  const now = new Date();
  const daysAgo = (days: number, hour = 10) => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    date.setHours(hour, 15, 0, 0);
    return date.toISOString();
  };

  const product = (
    id: string,
    name: string,
    quantity: number,
    min_quantity: number,
    cost_price: number | null,
    sale_price: number | null,
    cost_status: Product["cost_status"] = "definido",
  ): Product => ({
    id,
    name,
    quantity,
    min_quantity,
    cost_price,
    sale_price,
    cost_status,
    active: true,
    created_at: daysAgo(40),
    updated_at: daysAgo(1),
  });

  const products: Product[] = [
    product("p-caderno", "Caderno pautado A5", 42, 10, 9.8, 24.9),
    product("p-caneta", "Caneta esferográfica azul", 180, 40, 1.2, 4.5),
    product("p-mochila", "Mochila urbana 20L", 8, 5, 68, 149.9),
    product("p-garrafa", "Garrafa térmica 750ml", 25, 8, 32.5, 79.9),
    product("p-fone", "Fone de ouvido com fio", 3, 6, 18, 49.9),
    product("p-mouse", "Mouse sem fio", 17, 6, 41, 99.9),
    product("p-teclado", "Teclado mecânico ABNT2", 6, 4, 145, 329.9),
    product("p-luminaria", "Luminária de mesa LED", 12, 5, 38, 89.9),
    product("p-adesivo", "Adesivo decorativo (brinde)", 120, 20, 0, 5, "brinde"),
    product("p-capa", "Capa de celular transparente", 30, 10, null, 39.9, "pendente"),
    product("p-agenda", "Agenda 2026 capa dura", 0, 5, 21, 54.9),
  ];

  const byId = new Map(products.map((p) => [p.id, p]));

  const movements: StockMovement[] = products.map((p, index) => ({
    id: `m-seed-${index}`,
    product_id: p.id,
    type: "entry",
    quantity_delta: p.quantity,
    quantity_after: p.quantity,
    reason: "Estoque inicial (exemplo)",
    created_at: daysAgo(40),
  }));

  let saleSeq = 0;
  const sale = (
    days: number,
    payment_method: Sale["payment_method"],
    lines: { id: string; qty: number; gift?: boolean }[],
    discount = 0,
  ): Sale => {
    saleSeq += 1;
    const items = lines.map((line, index) => {
      const p = byId.get(line.id)!;
      const unit_price = p.sale_price ?? 0;
      return {
        id: `s${saleSeq}-i${index}`,
        product_id: p.id,
        product_name: p.name,
        unit_price,
        unit_cost: p.cost_status === "pendente" ? null : (p.cost_price ?? 0),
        cost_status: p.cost_status,
        is_gift: Boolean(line.gift),
        quantity: line.qty,
        subtotal: line.gift ? 0 : round2(unit_price * line.qty),
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    return {
      id: `venda-exemplo-${saleSeq}`,
      total: round2(Math.max(0, subtotal - discount)),
      discount,
      payment_method,
      status: "concluida",
      sold_at: daysAgo(days, 9 + saleSeq),
      items,
    };
  };

  const sales: Sale[] = [
    sale(0, "pix", [
      { id: "p-caderno", qty: 2 },
      { id: "p-caneta", qty: 3 },
      { id: "p-adesivo", qty: 1, gift: true },
    ]),
    sale(0, "cartao", [{ id: "p-mouse", qty: 1 }]),
    sale(1, "dinheiro", [
      { id: "p-garrafa", qty: 1 },
      { id: "p-capa", qty: 1 },
    ]),
    sale(3, "pix", [{ id: "p-mochila", qty: 1 }], 10),
    sale(6, "cartao", [
      { id: "p-teclado", qty: 1 },
      { id: "p-fone", qty: 1 },
    ]),
    sale(12, "pix", [
      { id: "p-luminaria", qty: 2 },
      { id: "p-caderno", qty: 1 },
    ]),
    sale(20, "outro", [{ id: "p-caneta", qty: 10 }]),
  ];

  return { products, movements, sales };
}

export const emptyData = (): DemoData => ({
  products: [],
  movements: [],
  sales: [],
});
