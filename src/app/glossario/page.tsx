import type { Metadata } from "next";

export const metadata: Metadata = { title: "Glossário" };

type Term = { term: string; definition: string };

const salesTerms: Term[] = [
  {
    term: "Faturamento",
    definition:
      "Total cobrado nas vendas concluídas do período, já com o desconto aplicado. Item de brinde entra como R$ 0,00.",
  },
  {
    term: "CMV (custo das mercadorias vendidas)",
    definition:
      "Soma do preço de custo de tudo o que saiu do estoque nas vendas, incluindo brindes com custo conhecido. É quanto a mercadoria vendida custou para a loja.",
  },
  {
    term: "Lucro bruto",
    definition:
      "Faturamento menos o CMV. É o que sobra da venda depois de pagar a mercadoria, antes das despesas da loja (aluguel, contas, impostos).",
  },
  {
    term: "Margem",
    definition:
      "Lucro bruto dividido pelo faturamento, em percentual. Mostra quanto de cada real vendido sobra depois do custo da mercadoria.",
  },
  {
    term: "Margem por unidade",
    definition:
      "Preço de venda menos o preço de custo de um produto. É quanto uma unidade dele rende antes de desconto.",
  },
  {
    term: "Ticket médio",
    definition:
      "Faturamento dividido pelo número de vendas do período. É o valor médio de cada venda.",
  },
  {
    term: "Subtotal",
    definition:
      "Soma dos itens pagos do carrinho, antes do desconto. Brinde não entra no subtotal.",
  },
  {
    term: "Desconto",
    definition:
      "Valor abatido do subtotal na hora da venda. No relatório, ele é repartido entre os itens pagos para o lucro de cada produto ficar proporcional.",
  },
  {
    term: "Total a cobrar",
    definition: "Subtotal menos o desconto. É o valor que o cliente paga.",
  },
  {
    term: "Brinde",
    definition:
      "Item entregue sem cobrança: cobra R$ 0,00, baixa o estoque e o custo dele entra no CMV, reduzindo o lucro bruto.",
  },
  {
    term: "Venda cancelada",
    definition:
      "Venda desfeita. Os itens voltam para o estoque e ela sai do faturamento, do CMV e do lucro do relatório.",
  },
];

const stockTerms: Term[] = [
  {
    term: "Preço de custo",
    definition:
      "Quanto a loja pagou pelo produto. É a base do CMV e da margem por unidade.",
  },
  {
    term: "Preço de venda",
    definition: "Quanto o cliente paga pelo produto, antes de qualquer desconto.",
  },
  {
    term: "Custo pendente",
    definition:
      "Produto vendido sem preço de custo cadastrado. Ele fica fora do CMV e do lucro, e o relatório avisa que o lucro está parcial até o custo ser informado.",
  },
  {
    term: "Produto de brinde (custo zero)",
    definition:
      "Produto recebido sem custo, como presente de fornecedor. O custo é zero de verdade, então não gera aviso de custo pendente.",
  },
  {
    term: "Estoque mínimo",
    definition:
      "Quantidade de referência para o alerta de estoque baixo. Quando o estoque chega nesse nível ou abaixo dele, o produto aparece no alerta do painel.",
  },
  {
    term: "Movimentação de estoque",
    definition:
      "Registro de cada entrada, saída ou ajuste de quantidade de um produto, com data e motivo. Venda e cancelamento também geram movimentação.",
  },
  {
    term: "Entrada, saída e ajuste",
    definition:
      "Entrada soma unidades ao estoque, saída retira e ajuste define a quantidade exata, por exemplo depois de uma contagem.",
  },
  {
    term: "Produto arquivado",
    definition:
      "Produto fora de uso: sai da tela de vendas e das listas ativas, mas o histórico dele continua no relatório. Dá para reativar quando voltar.",
  },
  {
    term: "Valor em estoque",
    definition:
      "Soma do preço de custo de tudo o que está parado no estoque. É quanto de dinheiro está em mercadoria na prateleira.",
  },
];

function TermList({ terms }: { terms: Term[] }) {
  return (
    <dl className="glossary">
      {terms.map(({ term, definition }) => (
        <div className="glossary-item" key={term}>
          <dt>{term}</dt>
          <dd>{definition}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function GlossarioPage() {
  return (
    <>
      <h1 className="display">Glossário</h1>
      <p className="lede">
        O que cada termo quer dizer nas telas de vendas, produtos e
        relatório, do jeito que o sistema calcula.
      </p>

      <div className="card glossary-example">
        <p className="stat-label">Exemplo</p>
        <p className="glossary-example-text">
          Um produto comprado por <strong>R$ 10,00</strong> e vendido por{" "}
          <strong>R$ 25,00</strong> tem margem por unidade de{" "}
          <strong>R$ 15,00</strong>. Vendendo 4 unidades: faturamento de{" "}
          <strong>R$ 100,00</strong>, CMV de <strong>R$ 40,00</strong> e
          lucro bruto de <strong>R$ 60,00</strong>, uma margem de{" "}
          <strong>60%</strong>.
        </p>
      </div>

      <h2 className="section">Vendas e relatório</h2>
      <TermList terms={salesTerms} />

      <h2 className="section">Produtos e estoque</h2>
      <TermList terms={stockTerms} />
    </>
  );
}
