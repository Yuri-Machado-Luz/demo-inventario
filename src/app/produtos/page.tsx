"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { formatBRL } from "@/lib/format";
import { CostBadge, EmptyState, LowStockBadge, MarginPct, MarginText, ProfitTag } from "@/components/ui";
import { unitMargin } from "@/lib/format";
import { ProductForm } from "@/components/ProductForm";

export default function ProdutosPage() {
  const { ready, data, addProduct } = useStore();
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [onlyGifts, setOnlyGifts] = useState(false);
  const [onlyPending, setOnlyPending] = useState(false);
  const [onlyLow, setOnlyLow] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  // Atalho do painel: /produtos?pendentes=1 já abre filtrado.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("pendentes") === "1") {
      setOnlyPending(true);
    }
  }, []);

  const hasFilters = Boolean(
    search || showArchived || onlyGifts || onlyPending || onlyLow,
  );

  const products = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.products
      .filter((p) => {
        if (!showArchived && !p.active) return false;
        if (onlyGifts || onlyPending) {
          const matchesCost =
            (onlyGifts && p.cost_status === "brinde") ||
            (onlyPending && p.cost_status === "pendente");
          if (!matchesCost) return false;
        }
        if (onlyLow && !(p.active && p.quantity <= p.min_quantity)) return false;
        return true;
      })
      .filter((p) => !term || p.name.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [data.products, search, showArchived, onlyGifts, onlyPending, onlyLow]);

  if (!ready) return <p className="empty" role="status">Carregando…</p>;

  const chips = [
    { label: "Arquivados", pressed: showArchived, toggle: () => setShowArchived((v) => !v) },
    { label: "Brindes", pressed: onlyGifts, toggle: () => setOnlyGifts((v) => !v) },
    { label: "Pendentes", pressed: onlyPending, toggle: () => setOnlyPending((v) => !v) },
    { label: "Estoque baixo", pressed: onlyLow, toggle: () => setOnlyLow((v) => !v) },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="display">Produtos</h1>
          <p className="lede">
            {products.length} {products.length === 1 ? "produto" : "produtos"}
            {hasFilters ? " com os filtros atuais" : " no catálogo"}.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Fechar" : "Novo produto"}
          </button>
        </div>
      </div>

      <div className="card search-card" style={{ marginTop: "1.25rem" }}>
        <div className="toolbar" role="search">
          <input
            className="input search"
            type="search"
            placeholder="Buscar pelo nome…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar pelo nome"
          />
        </div>
        <div className="toolbar" role="group" aria-label="Filtros">
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              className="chip"
              aria-pressed={chip.pressed}
              onClick={chip.toggle}
            >
              <span
                aria-hidden
                className="chip-check"
                style={{ visibility: chip.pressed ? "visible" : "hidden" }}
              >
                ✓
              </span>
              {chip.label}
            </button>
          ))}
          {hasFilters ? (
            <button
              type="button"
              className="chip"
              onClick={() => {
                setSearch("");
                setShowArchived(false);
                setOnlyGifts(false);
                setOnlyPending(false);
                setOnlyLow(false);
              }}
            >
              Limpar
            </button>
          ) : null}
        </div>
      </div>

      {created ? (
        <p className="success-note" role="status" style={{ marginBottom: "1rem" }}>
          Produto cadastrado: {created}.
        </p>
      ) : null}

      {showForm ? (
        <div className="card" style={{ marginBottom: "1rem" }}>
          <h2 className="section" style={{ marginTop: 0 }}>
            Novo produto
          </h2>
          <ProductForm
            submitLabel="Cadastrar produto"
            onSubmit={(input) => {
              const product = addProduct(input);
              setCreated(product.name);
              setShowForm(false);
            }}
          />
        </div>
      ) : null}

      {products.length === 0 ? (
        <div className="card">
          <EmptyState
            title={
              hasFilters
                ? "Nenhum produto com os filtros atuais"
                : "Nenhum produto cadastrado"
            }
            text={
              hasFilters
                ? "Ajuste a busca ou limpe os filtros."
                : "Cadastre o primeiro produto para começar."
            }
          />
        </div>
      ) : (
        <>
          {/* Mobile: cards tocáveis */}
          <ul className="product-cards">
            {products.map((p) => (
              <li key={p.id}>
                <Link href={`/produtos/${p.id}`} className="card product-row-card">
                  <span className="row-main">
                    <span className="row-title" style={{ display: "block" }}>
                      {p.name}
                    </span>
                    <span className="row-sub" style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
                      <span>{p.quantity} em estoque</span>
                      <LowStockBadge product={p} />
                      <CostBadge product={p} />
                    </span>
                    {p.cost_status === "pendente" ? null : (
                      <span className="row-sub" style={{ display: "block" }}>
                        Custo {formatBRL(p.cost_price ?? 0)} · <MarginText product={p} />
                      </span>
                    )}
                  </span>
                  <span className="product-row-price">{formatBRL(p.sale_price)}</span>
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop: tabela enxuta */}
          <div className="card products-table">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th className="num">Quantidade</th>
                  <th className="num">Preço de custo</th>
                  <th className="num">Preço de venda</th>
                  <th className="num">Margem por unidade</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const margin = unitMargin(p.cost_price, p.sale_price);
                  return (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/produtos/${p.id}`} style={{ fontWeight: 600 }}>
                          {p.name}
                        </Link>{" "}
                        <LowStockBadge product={p} /> <CostBadge product={p} />
                      </td>
                      <td className="num">{p.quantity}</td>
                      <td className="num">
                        {p.cost_status === "pendente" ? "—" : formatBRL(p.cost_price ?? 0)}
                      </td>
                      <td className="num">{formatBRL(p.sale_price)}</td>
                      <td className="num">
                        {p.cost_status === "pendente" ? (
                          <span className="pct">Custo pendente</span>
                        ) : (
                          <>
                            <ProfitTag value={margin?.value ?? 0} size="sm" label="Margem por unidade" />{" "}
                            {margin?.pct != null ? (
                              <span className="pct">
                                (<MarginPct pct={margin.pct} bare />)
                              </span>
                            ) : null}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
