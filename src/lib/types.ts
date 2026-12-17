export type CostStatus = "definido" | "brinde" | "pendente";

export const costStatusLabel: Record<CostStatus, string> = {
  definido: "Custo definido",
  brinde: "Brinde",
  pendente: "Custo pendente",
};

export type Product = {
  id: string;
  name: string;
  quantity: number;
  min_quantity: number;
  cost_status: CostStatus;
  cost_price: number | null;
  sale_price: number | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type MovementType = "entry" | "exit" | "adjustment";

export const movementTypeLabel: Record<MovementType, string> = {
  entry: "Entrada",
  exit: "Saída",
  adjustment: "Ajuste",
};

export type StockMovement = {
  id: string;
  product_id: string;
  type: MovementType;
  quantity_delta: number;
  quantity_after: number;
  reason: string | null;
  created_at: string;
};

export type PaymentMethod = "pix" | "cartao" | "dinheiro" | "outro";

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  pix: "Pix",
  cartao: "Cartão",
  dinheiro: "Dinheiro",
  outro: "Outro",
};

export type SaleItem = {
  id: string;
  product_id: string;
  product_name: string;
  unit_price: number;
  unit_cost: number | null;
  cost_status: CostStatus;
  is_gift: boolean;
  quantity: number;
  subtotal: number;
};

export type Sale = {
  id: string;
  total: number;
  discount: number;
  payment_method: PaymentMethod;
  status: "concluida" | "cancelada";
  notes?: string;
  sold_at: string;
  items: SaleItem[];
};

export type DemoData = {
  products: Product[];
  movements: StockMovement[];
  sales: Sale[];
};
