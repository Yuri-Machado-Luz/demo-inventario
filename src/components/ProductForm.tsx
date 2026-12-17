"use client";

import { useState } from "react";
import type { CostStatus, Product } from "@/lib/types";
import type { ProductInput } from "@/lib/store";
import { moneyInput, parseMoney } from "@/lib/format";

export function ProductForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Product;
  submitLabel: string;
  onSubmit: (input: ProductInput) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [quantity, setQuantity] = useState(String(initial?.quantity ?? 0));
  const [minQuantity, setMinQuantity] = useState(
    String(initial?.min_quantity ?? 5),
  );
  const [costStatus, setCostStatus] = useState<CostStatus>(
    initial?.cost_status ?? "definido",
  );
  const [costPrice, setCostPrice] = useState(moneyInput(initial?.cost_price ?? null));
  const [salePrice, setSalePrice] = useState(moneyInput(initial?.sale_price ?? null));
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Informe o nome do produto.");
      return;
    }
    const cost = parseMoney(costPrice);
    if (costStatus === "definido" && (cost === null || cost < 0)) {
      setError("Informe o preço de custo, ou marque o custo como brinde ou pendente.");
      return;
    }
    const sale = parseMoney(salePrice);
    if (sale !== null && sale < 0) {
      setError("O preço de venda não pode ser negativo.");
      return;
    }
    onSubmit({
      name: name.trim(),
      quantity: Math.max(0, Math.trunc(Number(quantity) || 0)),
      min_quantity: Math.max(0, Math.trunc(Number(minQuantity) || 0)),
      cost_status: costStatus,
      cost_price:
        costStatus === "definido" ? cost : costStatus === "brinde" ? 0 : null,
      sale_price: sale,
    });
  };

  return (
    <form onSubmit={submit} className="form-grid">
      <div className="field full">
        <label htmlFor="pf-name">Nome</label>
        <input
          id="pf-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Caderno pautado A5"
        />
      </div>
      {!initial ? (
        <div className="field">
          <label htmlFor="pf-qty">Quantidade inicial</label>
          <input
            id="pf-qty"
            className="input"
            type="number"
            min={0}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="pf-min">Estoque mínimo (alerta)</label>
        <input
          id="pf-min"
          className="input"
          type="number"
          min={0}
          step={1}
          value={minQuantity}
          onChange={(e) => setMinQuantity(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="pf-cost-status">Custo</label>
        <select
          id="pf-cost-status"
          className="input"
          value={costStatus}
          onChange={(e) => setCostStatus(e.target.value as CostStatus)}
        >
          <option value="definido">Custo definido</option>
          <option value="brinde">Brinde (custo zero)</option>
          <option value="pendente">Custo pendente</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="pf-cost">Preço de custo (R$)</label>
        <input
          id="pf-cost"
          className="input"
          inputMode="decimal"
          value={costStatus === "brinde" ? "0,00" : costPrice}
          disabled={costStatus !== "definido"}
          onChange={(e) => setCostPrice(e.target.value)}
          placeholder="0,00"
        />
        {costStatus === "pendente" ? (
          <p className="hint">O lucro fica parcial até o custo ser incluído.</p>
        ) : null}
      </div>
      <div className="field">
        <label htmlFor="pf-sale">Preço de venda (R$)</label>
        <input
          id="pf-sale"
          className="input"
          inputMode="decimal"
          value={salePrice}
          onChange={(e) => setSalePrice(e.target.value)}
          placeholder="0,00"
        />
      </div>
      {error ? (
        <p className="error full" role="alert">
          {error}
        </p>
      ) : null}
      <div className="full form-actions">
        <button type="submit" className="btn">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
