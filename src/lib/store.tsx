"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  DemoData,
  MovementType,
  PaymentMethod,
  Product,
  Sale,
} from "./types";
import { emptyData, seedData } from "./seed";
import { round2 } from "./format";

const STORAGE_KEY = "demo-inventario:v1";
// v2: texto do aviso revisado em 17/12/2026, modal aparece de novo.
export const DEMO_ACK_KEY = "demo-inventario:aviso-aceito:v2";

export type ProductInput = Pick<
  Product,
  "name" | "quantity" | "min_quantity" | "cost_status" | "cost_price" | "sale_price"
>;

export type CartLine = { productId: string; quantity: number; isGift: boolean };

type Store = {
  ready: boolean;
  data: DemoData;
  addProduct: (input: ProductInput) => Product;
  updateProduct: (id: string, input: ProductInput) => void;
  setProductActive: (id: string, active: boolean) => void;
  moveStock: (
    productId: string,
    type: MovementType,
    quantity: number,
    reason: string,
  ) => string | null;
  createSale: (
    lines: CartLine[],
    discount: number,
    payment: PaymentMethod,
    notes?: string,
  ) => { sale?: Sale; error?: string };
  cancelSale: (saleId: string) => void;
  restoreSeed: () => void;
  clearAll: () => void;
};

const StoreContext = createContext<Store | null>(null);

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function load(): DemoData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedData();
    const parsed = JSON.parse(raw) as DemoData;
    if (!Array.isArray(parsed.products)) return seedData();
    return {
      products: parsed.products ?? [],
      movements: parsed.movements ?? [],
      sales: parsed.sales ?? [],
    };
  } catch {
    return seedData();
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<DemoData>(emptyData);
  const [ready, setReady] = useState(false);
  const firstSave = useRef(true);

  useEffect(() => {
    setData(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (firstSave.current) {
      firstSave.current = false;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Sem espaço ou modo privado: a demo segue em memória.
    }
  }, [data, ready]);

  const addProduct = useCallback((input: ProductInput) => {
    const now = new Date().toISOString();
    const product: Product = {
      ...input,
      id: newId(),
      active: true,
      created_at: now,
      updated_at: now,
    };
    setData((prev) => ({
      ...prev,
      products: [product, ...prev.products],
      movements:
        input.quantity > 0
          ? [
              {
                id: newId(),
                product_id: product.id,
                type: "entry" as const,
                quantity_delta: input.quantity,
                quantity_after: input.quantity,
                reason: "Cadastro do produto",
                created_at: now,
              },
              ...prev.movements,
            ]
          : prev.movements,
    }));
    return product;
  }, []);

  const updateProduct = useCallback((id: string, input: ProductInput) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id
          ? { ...p, ...input, quantity: p.quantity, updated_at: new Date().toISOString() }
          : p,
      ),
    }));
  }, []);

  const setProductActive = useCallback((id: string, active: boolean) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, active, updated_at: new Date().toISOString() } : p,
      ),
    }));
  }, []);

  const moveStock = useCallback(
    (productId: string, type: MovementType, quantity: number, reason: string) => {
      let error: string | null = null;
      setData((prev) => {
        const product = prev.products.find((p) => p.id === productId);
        if (!product) {
          error = "Produto não encontrado.";
          return prev;
        }
        const after =
          type === "entry"
            ? product.quantity + quantity
            : type === "exit"
              ? product.quantity - quantity
              : quantity;
        if (after < 0) {
          error = "A saída é maior que o estoque atual.";
          return prev;
        }
        const now = new Date().toISOString();
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === productId ? { ...p, quantity: after, updated_at: now } : p,
          ),
          movements: [
            {
              id: newId(),
              product_id: productId,
              type,
              quantity_delta: after - product.quantity,
              quantity_after: after,
              reason: reason.trim() || null,
              created_at: now,
            },
            ...prev.movements,
          ],
        };
      });
      return error;
    },
    [],
  );

  const createSale = useCallback(
    (lines: CartLine[], discount: number, payment: PaymentMethod, notes?: string) => {
      let result: { sale?: Sale; error?: string } = {};
      setData((prev) => {
        const byId = new Map(prev.products.map((p) => [p.id, p]));
        // Estoque conferido somando linha paga + linha de brinde.
        const needed = new Map<string, number>();
        for (const line of lines) {
          needed.set(line.productId, (needed.get(line.productId) ?? 0) + line.quantity);
        }
        for (const [productId, qty] of needed) {
          const product = byId.get(productId);
          if (!product) {
            result = { error: "Produto não encontrado." };
            return prev;
          }
          if (qty > product.quantity) {
            result = {
              error: `Estoque insuficiente: ${product.name} tem ${product.quantity} em estoque.`,
            };
            return prev;
          }
        }

        const now = new Date().toISOString();
        const items = lines.map((line) => {
          const product = byId.get(line.productId)!;
          const unitPrice = product.sale_price ?? 0;
          return {
            id: newId(),
            product_id: product.id,
            product_name: product.name,
            unit_price: unitPrice,
            unit_cost:
              product.cost_status === "pendente" ? null : (product.cost_price ?? 0),
            cost_status: product.cost_status,
            is_gift: line.isGift,
            quantity: line.quantity,
            subtotal: line.isGift ? 0 : round2(unitPrice * line.quantity),
          };
        });
        const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
        const appliedDiscount = Math.min(Math.max(discount, 0), subtotal);
        const sale: Sale = {
          id: newId(),
          total: round2(subtotal - appliedDiscount),
          discount: round2(appliedDiscount),
          payment_method: subtotal === 0 ? "outro" : payment,
          status: "concluida",
          notes: notes?.trim() || undefined,
          sold_at: now,
          items,
        };
        result = { sale };

        const movements = [...prev.movements];
        const products = prev.products.map((p) => {
          const qty = needed.get(p.id);
          if (!qty) return p;
          const after = p.quantity - qty;
          movements.unshift({
            id: newId(),
            product_id: p.id,
            type: "exit" as const,
            quantity_delta: -qty,
            quantity_after: after,
            reason: "Venda",
            created_at: now,
          });
          return { ...p, quantity: after, updated_at: now };
        });

        return { products, movements, sales: [sale, ...prev.sales] };
      });
      return result;
    },
    [],
  );

  const cancelSale = useCallback((saleId: string) => {
    setData((prev) => {
      const sale = prev.sales.find((s) => s.id === saleId);
      if (!sale || sale.status === "cancelada") return prev;
      const now = new Date().toISOString();
      const restore = new Map<string, number>();
      for (const item of sale.items) {
        restore.set(item.product_id, (restore.get(item.product_id) ?? 0) + item.quantity);
      }
      const movements = [...prev.movements];
      const products = prev.products.map((p) => {
        const qty = restore.get(p.id);
        if (!qty) return p;
        const after = p.quantity + qty;
        movements.unshift({
          id: newId(),
          product_id: p.id,
          type: "entry" as const,
          quantity_delta: qty,
          quantity_after: after,
          reason: "Cancelamento de venda",
          created_at: now,
        });
        return { ...p, quantity: after, updated_at: now };
      });
      return {
        products,
        movements,
        sales: prev.sales.map((s) =>
          s.id === saleId ? { ...s, status: "cancelada" as const } : s,
        ),
      };
    });
  }, []);

  const restoreSeed = useCallback(() => setData(seedData()), []);
  const clearAll = useCallback(() => setData(emptyData()), []);

  const value = useMemo<Store>(
    () => ({
      ready,
      data,
      addProduct,
      updateProduct,
      setProductActive,
      moveStock,
      createSale,
      cancelSale,
      restoreSeed,
      clearAll,
    }),
    [ready, data, addProduct, updateProduct, setProductActive, moveStock, createSale, cancelSale, restoreSeed, clearAll],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore fora do StoreProvider");
  return store;
}
