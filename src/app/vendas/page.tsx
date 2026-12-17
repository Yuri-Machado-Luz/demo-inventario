"use client";

import { useMemo, useState } from "react";
import { useStore, type CartLine } from "@/lib/store";
import { formatBRL, formatDateTime, parseMoney, round2 } from "@/lib/format";
import {
  paymentMethodLabel,
  type PaymentMethod,
  type Product,
} from "@/lib/types";

const PAYMENT_METHODS: PaymentMethod[] = ["pix", "cartao", "dinheiro", "outro"];

function GiftIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="gift-icon"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
      <path d="M12 8v13" />
      <path d="M12 8a3 3 0 1 1 3-3c0 2-3 3-3 3Z" />
      <path d="M12 8a3 3 0 1 0-3-3c0 2 3 3 3 3Z" />
    </svg>
  );
}

const lineKey = (productId: string, isGift: boolean) =>
  `${productId}:${isGift ? "brinde" : "pago"}`;

/**
 * Ponto de venda: grade de produtos tocável + carrinho.
 * No mobile o carrinho fica fixo embaixo (acima da navegação inferior)
 * e expande como uma folha; no desktop fica ao lado, fixo no scroll.
 */
export default function VendasPage() {
  const { ready, data, createSale, cancelSale } = useStore();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [discountRaw, setDiscountRaw] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  const products = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    return data.products
      .filter((p) => p.active)
      .filter((p) => !term || p.name.toLocaleLowerCase("pt-BR").includes(term))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [data.products, search]);

  const byId = useMemo(
    () => new Map(data.products.map((p) => [p.id, p])),
    [data.products],
  );

  const lines = Object.entries(cart)
    .filter(([, line]) => line.quantity > 0)
    .map(([key, line]) => ({
      key,
      product: byId.get(line.productId)!,
      quantity: line.quantity,
      isGift: line.isGift,
    }))
    .filter((item) => item.product)
    .sort((a, b) =>
      a.product.name === b.product.name
        ? Number(a.isGift) - Number(b.isGift)
        : a.product.name.localeCompare(b.product.name, "pt-BR"),
    );

  const itemCount = lines.reduce((sum, item) => sum + item.quantity, 0);
  // Subtotal só dos itens pagos; brinde cobra 0.
  const subtotal = round2(
    lines
      .filter((item) => !item.isGift)
      .reduce((sum, item) => sum + item.quantity * (item.product.sale_price ?? 0), 0),
  );
  const giftValue = lines
    .filter((item) => item.isGift)
    .reduce((sum, item) => sum + item.quantity * (item.product.sale_price ?? 0), 0);
  const allGift = lines.length > 0 && lines.every((item) => item.isGift);
  const parsedDiscount = parseMoney(discountRaw);
  const discount = allGift ? 0 : (parsedDiscount ?? 0);
  const discountValid =
    allGift || discountRaw.trim() === "" || (parsedDiscount !== null && parsedDiscount >= 0);
  const total = round2(Math.max(0, subtotal - (discountValid ? discount : 0)));
  // Estoque é conferido somando linha paga + linha brinde do produto.
  const quantityByProduct = new Map<string, number>();
  for (const item of lines) {
    quantityByProduct.set(
      item.product.id,
      (quantityByProduct.get(item.product.id) ?? 0) + item.quantity,
    );
  }
  const overStock = lines.filter(
    (item) => (quantityByProduct.get(item.product.id) ?? 0) > item.product.quantity,
  );
  const canFinalize =
    lines.length > 0 && overStock.length === 0 && discountValid && discount <= subtotal;

  /**
   * Soma 1 unidade na linha paga ou na linha de brinde do produto.
   * Adicionar brinde nunca converte a linha paga: são linhas
   * separadas, então 2 pagos + 1 brinde do mesmo item é natural.
   */
  function add(product: Product, isGift = false) {
    setMessage(null);
    setError(null);
    const key = lineKey(product.id, isGift);
    setCart((current) => ({
      ...current,
      [key]: {
        productId: product.id,
        isGift,
        quantity: (current[key]?.quantity ?? 0) + 1,
      },
    }));
  }

  function setQuantity(key: string, quantity: number) {
    setCart((current) => {
      const line = current[key];
      if (!line) return current;
      const next = { ...current };
      if (quantity <= 0) delete next[key];
      else next[key] = { ...line, quantity };
      return next;
    });
  }

  function removeLine(key: string) {
    setCart((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function finalize() {
    if (!canFinalize) return;
    const result = createSale(
      lines.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        isGift: item.isGift,
      })),
      discountValid ? discount : 0,
      payment,
      notes.trim() || undefined,
    );
    if (result.error) {
      setError(result.error);
      setMessage(null);
      return;
    }
    const giftCount = lines
      .filter((item) => item.isGift)
      .reduce((sum, item) => sum + item.quantity, 0);
    setCart({});
    setDiscountRaw("");
    setNotes("");
    setCartOpen(false);
    setError(null);
    setMessage(
      allGift
        ? "Brinde registrado. Estoque atualizado."
        : `Venda registrada: ${formatBRL(result.sale?.total)} via ${paymentMethodLabel[payment]}. Estoque atualizado.${
            giftCount > 0
              ? ` Inclui ${giftCount} ${giftCount === 1 ? "brinde" : "brindes"}.`
              : ""
          }`,
    );
  }

  if (!ready) return <p className="empty" role="status">Carregando…</p>;

  const cartPanel = (
    <div className="cart-panel">
      {lines.length === 0 ? (
        <div className="cart-empty">
          <p className="cart-empty-title">Nenhum item no carrinho</p>
          <p className="hint">Selecione um produto para iniciar a venda.</p>
        </div>
      ) : (
        <ul className="cart-lines">
          {lines.map(({ key, product, quantity, isGift }) => {
            const over = (quantityByProduct.get(product.id) ?? 0) > product.quantity;
            const lineTotal = (product.sale_price ?? 0) * quantity;
            return (
              <li key={key} className="cart-line">
                <div className="cart-line-main">
                  <p className="row-title">
                    {product.name}{" "}
                    {isGift ? <span className="badge badge-brinde">Brinde</span> : null}
                  </p>
                  <p className="row-sub money">
                    {formatBRL(product.sale_price)} cada ·{" "}
                    {isGift ? (
                      <>
                        <span className="strike">{formatBRL(lineTotal)}</span>{" "}
                        <strong className="gift-zero">{formatBRL(0)}</strong>
                      </>
                    ) : (
                      <strong className="line-total">{formatBRL(lineTotal)}</strong>
                    )}
                  </p>
                  <span className="cart-line-actions">
                    {!isGift ? (
                      <button
                        type="button"
                        aria-label={`Adicionar brinde de ${product.name}`}
                        onClick={() => add(product, true)}
                        className="btn btn-ghost btn-line-action btn-gift-action"
                      >
                        <GiftIcon />
                        Adicionar brinde
                      </button>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Remover ${product.name}${isGift ? " (brinde)" : ""} do carrinho`}
                      onClick={() => removeLine(key)}
                      className="btn btn-ghost btn-line-action"
                    >
                      Remover
                    </button>
                  </span>
                  {over ? (
                    <p className="stock-warning">
                      Estoque disponível: {product.quantity}.
                    </p>
                  ) : null}
                </div>
                <div className="qty-controls">
                  <button
                    type="button"
                    aria-label={`Diminuir ${product.name}`}
                    onClick={() => setQuantity(key, quantity - 1)}
                  >
                    −
                  </button>
                  <span className="qty">{quantity}</span>
                  <button
                    type="button"
                    aria-label={`Aumentar ${product.name}`}
                    onClick={() => setQuantity(key, quantity + 1)}
                  >
                    +
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="cart-footer">
        {allGift ? (
          <p className="notice">
            Somente brindes: nenhum valor a cobrar. O estoque é baixado e o
            custo dos itens é lançado no lucro bruto.
          </p>
        ) : (
          <>
            <div className="discount-row">
              <span>Desconto (R$)</span>
              <input
                aria-label="Desconto em reais"
                value={discountRaw}
                onChange={(event) => setDiscountRaw(event.target.value)}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                className="input discount-input"
              />
            </div>
            {!discountValid ? (
              <p className="field-error">Desconto inválido.</p>
            ) : discount > subtotal && lines.length > 0 ? (
              <p className="field-error">
                O desconto excede o valor dos itens pagos.
              </p>
            ) : null}
          </>
        )}

        {allGift ? null : (
          <div>
            <span className="field-label">Forma de pagamento</span>
            <div className="payment-grid" role="group" aria-label="Forma de pagamento">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  aria-pressed={payment === method}
                  onClick={() => setPayment(method)}
                  className="payment-option"
                >
                  {paymentMethodLabel[method]}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="field">
          <span className="field-label">Observação (opcional)</span>
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            autoComplete="off"
            placeholder="Ex.: feira de sábado, cliente…"
            className="input"
          />
        </label>

        <dl className="totals">
          <div className="line">
            <dt>Subtotal</dt>
            <dd>{formatBRL(subtotal)}</dd>
          </div>
          {discountValid && discount > 0 ? (
            <div className="line">
              <dt>Desconto</dt>
              <dd className="positive">− {formatBRL(discount)}</dd>
            </div>
          ) : null}
          {giftValue > 0 ? (
            <div className="line">
              <dt>Brindes</dt>
              <dd className="gift-zero">{formatBRL(0)}</dd>
            </div>
          ) : null}
          <div className="line grand">
            <dt>Total a cobrar</dt>
            <dd className="grand-total">{formatBRL(total)}</dd>
          </div>
        </dl>

        {overStock.length > 0 ? (
          <p role="alert" className="stock-warning">
            Estoque insuficiente:{" "}
            {[...new Set(overStock.map((item) => item.product.name))].join(", ")}.
            Diminua a quantidade para finalizar.
          </p>
        ) : null}

        <button
          type="button"
          onClick={finalize}
          disabled={!canFinalize}
          className="btn btn-finalize"
        >
          {allGift ? "Registrar brinde" : `Finalizar venda · ${formatBRL(total)}`}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <h1 className="display">Vendas</h1>
      <p className="lede pos-subtitle">Ponto de venda</p>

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
        <section aria-label="Produtos">
          <label className="search-field">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="search-icon"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.8-3.8" />
            </svg>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              autoComplete="off"
              placeholder="Buscar produto…"
              aria-label="Buscar produto"
              enterKeyHint="search"
              className="input"
            />
          </label>

          {products.length === 0 ? (
            <div className="card pos-empty">
              <p className="cart-empty-title">Nenhum produto encontrado</p>
              <p className="hint">
                {search.trim()
                  ? "Tente outro nome ou limpe a busca."
                  : "Cadastre um produto para começar a vender."}
              </p>
            </div>
          ) : (
            <ul className="product-grid">
              {products.map((product) => {
                const paidInCart = cart[lineKey(product.id, false)]?.quantity ?? 0;
                const giftInCart = cart[lineKey(product.id, true)]?.quantity ?? 0;
                const out = product.quantity === 0;
                const noPrice = product.sale_price == null || product.sale_price <= 0;
                const disabled = out || noPrice;
                return (
                  <li key={product.id}>
                    <div
                      className={`card product-card${disabled ? " is-disabled" : ""}${
                        paidInCart + giftInCart > 0 ? " in-cart" : ""
                      }`}
                    >
                      {paidInCart > 0 ? (
                        <span
                          className="cart-count"
                          role="img"
                          aria-label={`${paidInCart} no carrinho`}
                        >
                          {paidInCart}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => add(product)}
                        aria-label={`Adicionar ${product.name} à venda`}
                        className="product-card-main"
                      >
                        <span className="product-name" title={product.name}>{product.name}</span>
                        <span>
                          <span className="product-price money">
                            {noPrice ? "Sem preço" : formatBRL(product.sale_price)}
                          </span>
                          <span className={out ? "product-stock is-out" : "product-stock"}>
                            {out ? "Esgotado" : `${product.quantity} em estoque`}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => add(product, true)}
                        aria-label={`Adicionar brinde de ${product.name}`}
                        className="btn btn-ghost btn-gift-card"
                      >
                        <GiftIcon />
                        Brinde
                        {giftInCart > 0 ? (
                          <span className="gift-count">{giftInCart}</span>
                        ) : null}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Desktop: carrinho ao lado */}
        <aside className="card cart-card" aria-label="Carrinho">
          <h2 className="cart-title">
            Carrinho
            {itemCount > 0 ? (
              <span className="badge badge-count">
                {itemCount} {itemCount === 1 ? "item" : "itens"}
              </span>
            ) : null}
          </h2>
          {cartPanel}
        </aside>
      </div>

      {/* Mobile: barra fixa do carrinho acima da navegação inferior */}
      <div className="mobile-cart">
        {cartOpen ? (
          <div className="card mobile-cart-sheet">
            <div className="mobile-cart-head">
              <h2 className="cart-title">Carrinho</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="btn btn-ghost btn-small"
              >
                Fechar
              </button>
            </div>
            {cartPanel}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="btn mobile-cart-bar"
          >
            <span>
              Carrinho · {itemCount} {itemCount === 1 ? "item" : "itens"}
            </span>
            <span className="mobile-cart-total money">{formatBRL(total)}</span>
          </button>
        )}
      </div>

      <section className="recent-sales" aria-label="Vendas recentes">
        <h2 className="section">Vendas recentes</h2>
        {data.sales.length === 0 ? (
          <div className="card pos-empty">
            <p className="cart-empty-title">Nenhuma venda registrada</p>
            <p className="hint">As vendas registradas aparecem aqui.</p>
          </div>
        ) : (
          <ul className="sale-cards">
            {data.sales.slice(0, 20).map((sale) => {
              const onlyGifts =
                sale.items.length > 0 && sale.items.every((item) => item.is_gift);
              const hasGift = sale.items.some((item) => item.is_gift);
              return (
                <li key={sale.id} className="card sale-card">
                  <div className="sale-head">
                    <span className="sale-total money">{formatBRL(sale.total)}</span>
                    <span className="sale-meta">
                      {onlyGifts
                        ? "Somente brindes"
                        : paymentMethodLabel[sale.payment_method]}{" "}
                      · {formatDateTime(sale.sold_at)}
                    </span>
                    {hasGift && !onlyGifts ? (
                      <span className="badge badge-brinde">Com brinde</span>
                    ) : null}
                    {sale.status === "cancelada" ? (
                      <span className="badge badge-cancelada">Cancelada</span>
                    ) : null}
                    {sale.status === "concluida" ? (
                      <span className="sale-cancel">
                        {confirmCancel === sale.id ? (
                          <span className="confirm-actions">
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
                            onClick={() => setConfirmCancel(sale.id)}
                          >
                            Cancelar venda
                          </button>
                        )}
                      </span>
                    ) : null}
                  </div>

                  <details className="sale-items">
                    <summary>
                      Ver itens (
                      {sale.items.reduce((sum, item) => sum + item.quantity, 0)})
                    </summary>
                    <ul>
                      {sale.items.map((item) => (
                        <li key={item.id}>
                          <span className="sale-item-name">
                            {item.quantity} × {item.product_name}
                            <span className="sale-item-each">
                              {" "}
                              · {formatBRL(item.unit_price)} cada
                            </span>{" "}
                            {item.is_gift ? (
                              <span className="badge badge-brinde">Brinde</span>
                            ) : null}
                          </span>
                          <span className="money sale-item-value">
                            {item.is_gift ? (
                              <>
                                <span className="strike">
                                  {formatBRL(item.unit_price * item.quantity)}
                                </span>{" "}
                                <span className="gift-zero">{formatBRL(0)}</span>
                              </>
                            ) : (
                              formatBRL(item.subtotal)
                            )}
                          </span>
                        </li>
                      ))}
                      {sale.discount > 0 ? (
                        <li className="sale-discount">
                          <span>Desconto</span>
                          <span className="money">− {formatBRL(sale.discount)}</span>
                        </li>
                      ) : null}
                    </ul>
                    {sale.notes ? <p className="sale-notes">{sale.notes}</p> : null}
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
