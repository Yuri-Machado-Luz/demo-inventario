"use client";

import { useMemo, useState } from "react";
import { useStore, type CartLine } from "@/lib/store";
import { formatBRL, formatDateTime, parseMoney, round2 } from "@/lib/format";
import {
  paymentMethodLabel,
  type PaymentMethod,
  type Product,
} from "@/lib/types";
import { CostBadge, LowStockBadge } from "@/components/ui";

const lineKey = (productId: string, isGift: boolean) =>
  `${productId}:${isGift ? "brinde" : "pago"}`;

export default function VendasPage() {
  const { ready, data, createSale, cancelSale } = useStore();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [discountRaw, setDiscountRaw] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  const products = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.products
      .filter((p) => p.active)
      .filter((p) => !term || p.name.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [data.products, search]);

  const byId = useMemo(
    () => new Map(data.products.map((p) => [p.id, p])),
    [data.products],
  );

  const lines = Object.values(cart).filter((l) => l.quantity > 0);
  const subtotal = round2(
    lines.reduce((sum, line) => {
      if (line.isGift) return sum;
      return sum + (byId.get(line.productId)?.sale_price ?? 0) * line.quantity;
    }, 0),
  );
  const discount = Math.min(parseMoney(discountRaw) ?? 0, subtotal);
  const total = round2(subtotal - discount);
  const giftCount = lines
    .filter((l) => l.isGift)
    .reduce((sum, l) => sum + l.quantity, 0);

  const inCart = (productId: string) =>
    (cart[lineKey(productId, false)]?.quantity ?? 0) +
    (cart[lineKey(productId, true)]?.quantity ?? 0);

  const setLine = (productId: string, isGift: boolean, quantity: number) => {
    setMessage(null);
    setError(null);
    setCart((prev) => {
      const next = { ...prev };
      const key = lineKey(productId, isGift);
      if (quantity <= 0) delete next[key];
      else next[key] = { productId, isGift, quantity };
      return next;
    });
  };

  const add = (product: Product, isGift: boolean) => {
    if (inCart(product.id) >= product.quantity) {
      setError(`Estoque insuficiente: ${product.name} tem ${product.quantity} em estoque.`);
      return;
    }
    const current = cart[lineKey(product.id, isGift)]?.quantity ?? 0;
    setLine(product.id, isGift, current + 1);
  };

  const checkout = () => {
    const result = createSale(lines, discount, payment);
    if (result.error) {
      setError(result.error);
      setMessage(null);
      return;
    }
    setCart({});
    setDiscountRaw("");
    setError(null);
    setMessage(
      subtotal === 0
        ? "Brinde registrado. Estoque atualizado."
        : `Venda registrada: ${formatBRL(result.sale?.total)} via ${paymentMethodLabel[payment]}. Estoque atualizado.${
            giftCount > 0
              ? ` Inclui ${giftCount} ${giftCount === 1 ? "brinde" : "brindes"}.`
              : ""
          }`,
    );
  };

  if (!ready) return <p className="empty">Carregando…</p>;

  return (
    <>
      <h1 className="display">Vendas</h1>
      <p className="lede">
        Monte o carrinho, aplique desconto se houver e registre a venda. Item
        de brinde cobra zero, baixa o estoque e entra no custo do relatório.
      </p>

      {message ? (
        <p className="success-note" role="status" style={{ marginBottom: "1rem" }}>
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="error" role="alert" style={{ marginBottom: "1rem" }}>
          {error}
        </p>
      ) : null}

      <div className="pos-layout">
        <div className="card">
          <input
            className="input"
            type="search"
            placeholder="Buscar produto…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar produto"
            style={{ marginBottom: "0.5rem" }}
          />
          {products.length === 0 ? (
            <p className="empty">Nenhum produto ativo encontrado.</p>
          ) : (
            <div className="rows">
              {products.map((p) => (
                <div className="row" key={p.id}>
                  <div className="row-main">
                    <p className="row-title">
                      {p.name} <LowStockBadge product={p} />{" "}
                      <CostBadge product={p} />
                    </p>
                    <p className="row-sub">
                      {formatBRL(p.sale_price)} · {p.quantity} em estoque
                      {inCart(p.id) > 0 ? ` · ${inCart(p.id)} no carrinho` : ""}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="btn btn-small"
                      disabled={p.quantity <= 0}
                      onClick={() => add(p, false)}
                    >
                      Adicionar
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-small"
                      disabled={p.quantity <= 0}
                      onClick={() => add(p, true)}
                      aria-label={`Adicionar brinde de ${p.name}`}
                    >
                      Brinde
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card cart-card">
          <h2 className="section" style={{ marginTop: 0 }}>
            Carrinho
          </h2>
          {lines.length === 0 ? (
            <p className="empty">Carrinho vazio.</p>
          ) : (
            <>
              <div className="rows">
                {lines.map((line) => {
                  const product = byId.get(line.productId);
                  if (!product) return null;
                  return (
                    <div className="row" key={lineKey(line.productId, line.isGift)}>
                      <div className="row-main">
                        <p className="row-title">
                          {product.name}{" "}
                          {line.isGift ? (
                            <span className="badge badge-brinde">Brinde</span>
                          ) : null}
                        </p>
                        <p className="row-sub money">
                          {line.isGift
                            ? `${formatBRL(product.sale_price)} de tabela, cobra ${formatBRL(0)}`
                            : `${formatBRL(product.sale_price)} × ${line.quantity} = ${formatBRL((product.sale_price ?? 0) * line.quantity)}`}
                        </p>
                      </div>
                      <span className="qty-controls">
                        <button
                          type="button"
                          aria-label={`Diminuir ${product.name}`}
                          onClick={() =>
                            setLine(line.productId, line.isGift, line.quantity - 1)
                          }
                        >
                          −
                        </button>
                        <span className="qty">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar ${product.name}`}
                          onClick={() => add(product, line.isGift)}
                        >
                          +
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="form-grid" style={{ marginTop: "1rem" }}>
                <div className="field">
                  <label htmlFor="pos-discount">Desconto (R$)</label>
                  <input
                    id="pos-discount"
                    className="input"
                    inputMode="decimal"
                    value={discountRaw}
                    onChange={(e) => setDiscountRaw(e.target.value)}
                    placeholder="0,00"
                    disabled={subtotal === 0}
                  />
                </div>
                <div className="field">
                  <label htmlFor="pos-payment">Forma de pagamento</label>
                  <select
                    id="pos-payment"
                    className="input"
                    value={payment}
                    onChange={(e) => setPayment(e.target.value as PaymentMethod)}
                    disabled={subtotal === 0}
                  >
                    {Object.entries(paymentMethodLabel).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {subtotal === 0 ? (
                <p className="notice" style={{ marginTop: "1rem" }}>
                  Somente brindes: nenhum valor a cobrar. O estoque é baixado e
                  o custo entra no relatório.
                </p>
              ) : null}

              <dl className="totals" style={{ marginTop: "1rem" }}>
                <div className="line">
                  <dt>Subtotal</dt>
                  <dd>{formatBRL(subtotal)}</dd>
                </div>
                {giftCount > 0 ? (
                  <div className="line">
                    <dt>Brindes</dt>
                    <dd>
                      {giftCount} {giftCount === 1 ? "item" : "itens"}
                    </dd>
                  </div>
                ) : null}
                <div className="line">
                  <dt>Desconto</dt>
                  <dd>−{formatBRL(discount)}</dd>
                </div>
                <div className="line grand">
                  <dt>Total</dt>
                  <dd>{formatBRL(total)}</dd>
                </div>
              </dl>

              <button
                type="button"
                className="btn"
                style={{ width: "100%", marginTop: "1rem" }}
                onClick={checkout}
              >
                {subtotal === 0 ? "Registrar brinde" : "Registrar venda"}
              </button>
            </>
          )}
        </div>
      </div>

      <h2 className="section">Vendas registradas</h2>
      <div className="card">
        {data.sales.length === 0 ? (
          <p className="empty">Nenhuma venda registrada.</p>
        ) : (
          <div className="rows">
            {data.sales.slice(0, 15).map((sale) => (
              <div className="row" key={sale.id}>
                <div className="row-main">
                  <p className="row-title">
                    {sale.items
                      .map((i) => `${i.quantity}× ${i.product_name}${i.is_gift ? " (brinde)" : ""}`)
                      .join(", ")}{" "}
                    {sale.status === "cancelada" ? (
                      <span className="badge badge-cancelada">Cancelada</span>
                    ) : null}
                  </p>
                  <p className="row-sub">
                    {formatDateTime(sale.sold_at)} ·{" "}
                    {paymentMethodLabel[sale.payment_method]}
                    {sale.discount > 0
                      ? ` · desconto de ${formatBRL(sale.discount)}`
                      : ""}
                  </p>
                </div>
                <div className="row-side">
                  <div className="money" style={{ fontWeight: 650 }}>
                    {formatBRL(sale.total)}
                  </div>
                  {sale.status === "concluida" ? (
                    confirmCancel === sale.id ? (
                      <span style={{ display: "inline-flex", gap: "0.4rem", marginTop: "0.4rem" }}>
                        <button
                          type="button"
                          className="btn btn-small"
                          onClick={() => {
                            cancelSale(sale.id);
                            setConfirmCancel(null);
                            setMessage("Venda cancelada. Estoque restaurado.");
                          }}
                        >
                          Confirmar cancelamento
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-small"
                          onClick={() => setConfirmCancel(null)}
                        >
                          Voltar
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-small btn-danger-ghost"
                        style={{ marginTop: "0.4rem" }}
                        onClick={() => setConfirmCancel(sale.id)}
                      >
                        Cancelar venda
                      </button>
                    )
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
