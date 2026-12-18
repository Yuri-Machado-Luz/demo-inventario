"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { formatBRL, formatDateTime } from "@/lib/format";
import { movementTypeLabel, type MovementType } from "@/lib/types";
import { CostBadge, EmptyState, LowStockBadge, MarginText } from "@/components/ui";
import { ProductForm } from "@/components/ProductForm";

export default function ProdutoPage() {
  const params = useParams<{ id: string }>();
  const { ready, data, updateProduct, setProductActive, moveStock } = useStore();
  const [moveType, setMoveType] = useState<MovementType>("entry");
  const [moveQty, setMoveQty] = useState("1");
  const [moveReason, setMoveReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const product = data.products.find((p) => p.id === params.id);
  const history = useMemo(
    () =>
      data.movements
        .filter((m) => m.product_id === params.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [data.movements, params.id],
  );

  if (!ready) return <p className="empty" role="status">Carregando…</p>;
  if (!product) {
    return (
      <>
        <h1 className="display">Produto não encontrado</h1>
        <p className="lede">
          O registro não existe nos dados atuais desta demonstração.{" "}
          <Link href="/produtos" className="back-link" style={{ color: "var(--primary-text)" }}>
            Voltar para produtos
          </Link>
        </p>
      </>
    );
  }

  const submitMovement = (event: React.FormEvent) => {
    event.preventDefault();
    const qty = Math.trunc(Number(moveQty) || 0);
    if (moveType !== "adjustment" && qty <= 0) {
      setError("Informe uma quantidade maior que zero.");
      return;
    }
    if (moveType === "adjustment" && qty < 0) {
      setError("O ajuste define o estoque final, que não pode ser negativo.");
      return;
    }
    const result = moveStock(product.id, moveType, qty, moveReason);
    if (result) {
      setError(result);
      setMessage(null);
    } else {
      setError(null);
      setMessage("Movimentação registrada.");
      setMoveReason("");
    }
  };

  return (
    <>
      <p style={{ margin: "0 0 0.5rem" }}>
        <Link href="/produtos" className="back-link">
          ← Produtos
        </Link>
      </p>
      <h1 className="display">{product.name}</h1>
      <p className="lede">
        <LowStockBadge product={product} /> <CostBadge product={product} />{" "}
        {product.quantity} em estoque · custo {formatBRL(product.cost_price)} ·
        venda {formatBRL(product.sale_price)} · <MarginText product={product} />
      </p>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 22rem), 1fr))" }}>
        <div className="card">
          <h2 className="section" style={{ marginTop: 0 }}>
            Editar cadastro
          </h2>
          {saved ? (
            <p className="success-note" role="status">
              Cadastro salvo.
            </p>
          ) : null}
          <ProductForm
            key={product.updated_at}
            initial={product}
            submitLabel="Salvar alterações"
            onSubmit={(input) => {
              updateProduct(product.id, input);
              setSaved(true);
            }}
          />
        </div>

        <div className="card">
          <h2 className="section" style={{ marginTop: 0 }}>
            Movimentar estoque
          </h2>
          <form onSubmit={submitMovement} className="form-grid">
            <div className="field">
              <label htmlFor="mv-type">Tipo</label>
              <select
                id="mv-type"
                className="input"
                value={moveType}
                onChange={(e) => setMoveType(e.target.value as MovementType)}
              >
                <option value="entry">Entrada</option>
                <option value="exit">Saída</option>
                <option value="adjustment">Ajuste (estoque final)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="mv-qty">
                {moveType === "adjustment" ? "Estoque final" : "Quantidade"}
              </label>
              <input
                id="mv-qty"
                className="input"
                type="number"
                min={0}
                step={1}
                value={moveQty}
                onChange={(e) => setMoveQty(e.target.value)}
              />
            </div>
            <div className="field full">
              <label htmlFor="mv-reason">Motivo (opcional)</label>
              <input
                id="mv-reason"
                className="input"
                value={moveReason}
                onChange={(e) => setMoveReason(e.target.value)}
                placeholder="Ex.: compra do fornecedor, avaria, contagem"
              />
            </div>
            {error ? (
              <p className="error full" role="alert">
                {error}
              </p>
            ) : null}
            {message ? (
              <p className="success-note full" role="status">
                {message}
              </p>
            ) : null}
            <div className="full form-actions">
              <button type="submit" className="btn">
                Registrar movimentação
              </button>
            </div>
          </form>
        </div>
      </div>

      <h2 className="section">Histórico de movimentações</h2>
      <div className="card">
        {history.length === 0 ? (
          <EmptyState title="Nenhuma movimentação registrada" text="Entradas, saídas, ajustes e vendas deste produto aparecem aqui." />
        ) : (
          <div className="table-scroll">
            <table className="movements-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th className="num">Variação</th>
                  <th className="num">Estoque após</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {history.map((m) => (
                  <tr key={m.id}>
                    <td data-label="Data">{formatDateTime(m.created_at)}</td>
                    <td data-label="Tipo">{movementTypeLabel[m.type]}</td>
                    <td className="num" data-label="Variação">
                      {m.quantity_delta > 0 ? "+" : ""}
                      {m.quantity_delta}
                    </td>
                    <td className="num" data-label="Estoque após">{m.quantity_after}</td>
                    <td data-label="Motivo">{m.reason ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="archive-zone">
        <button
          type="button"
          className={`btn btn-ghost${product.active ? " btn-danger-ghost" : ""}`}
          onClick={() => setProductActive(product.id, !product.active)}
        >
          {product.active ? "Arquivar produto" : "Reativar produto"}
        </button>
        <p className="hint">
          Arquivar tira o produto das vendas e das listas, sem apagar o
          histórico.
        </p>
      </div>
    </>
  );
}
