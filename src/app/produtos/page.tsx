"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { formatBRL } from "@/lib/format";
import { CostBadge, LowStockBadge, MarginText } from "@/components/ui";
import { ProductForm } from "@/components/ProductForm";

type Filter = "ativos" | "baixo" | "pendentes" | "arquivados";

const filters: { key: Filter; label: string }[] = [
  { key: "ativos", label: "Ativos" },
  { key: "baixo", label: "Estoque baixo" },
  { key: "pendentes", label: "Custo pendente" },
  { key: "arquivados", label: "Arquivados" },
];

export default function ProdutosPage() {
  const { ready, data, addProduct } = useStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ativos");
  const [showForm, setShowForm] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const products = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.products
      .filter((p) => {
        if (filter === "arquivados") return !p.active;
        if (!p.active) return false;
        if (filter === "baixo") return p.quantity <= p.min_quantity;
        if (filter === "pendentes") return p.cost_status === "pendente";
        return true;
      })
      .filter((p) => !term || p.name.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [data.products, filter, search]);

  if (!ready) return <p className="empty">Carregando…</p>;

  return (
    <>
      <h1 className="display">Produtos</h1>
      <p className="lede">
        Cadastro, preço de custo, preço de venda e estoque. Toque em um produto
        para editar e movimentar o estoque.
      </p>

      <div className="toolbar">
        <input
          className="input search"
          type="search"
          placeholder="Buscar produto…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Buscar produto"
        />
        <button
          type="button"
          className="btn"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "Fechar" : "Novo produto"}
        </button>
      </div>

      <div className="toolbar" role="group" aria-label="Filtro">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            className="chip"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {created ? (
        <p className="success-note" role="status">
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
              setFilter("ativos");
            }}
          />
        </div>
      ) : null}

      <div className="card">
        {products.length === 0 ? (
          <p className="empty">Nenhum produto neste filtro.</p>
        ) : (
          <div className="rows">
            {products.map((p) => (
              <div className="row" key={p.id}>
                <div className="row-main">
                  <p className="row-title">
                    <Link href={`/produtos/${p.id}`}>{p.name}</Link>{" "}
                    <LowStockBadge product={p} /> <CostBadge product={p} />
                  </p>
                  <p className="row-sub">
                    {p.quantity} em estoque · custo {formatBRL(p.cost_price)} ·{" "}
                    <MarginText product={p} />
                  </p>
                </div>
                <div className="row-side money">{formatBRL(p.sale_price)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
