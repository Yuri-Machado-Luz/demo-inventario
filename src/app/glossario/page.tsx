import type { Metadata } from "next";

export const metadata: Metadata = { title: "Glossário" };

type Term = { term: string; definition: string };

const salesTerms: Term[] = [
  {
    term: "Subtotal",
    definition:
      "Soma dos itens pagos do carrinho, antes do desconto. Itens de brinde não compõem o subtotal.",
  },
  {
    term: "Desconto",
    definition:
      "Valor abatido do subtotal no registro da venda. No cálculo do lucro bruto, o desconto é rateado proporcionalmente entre os itens pagos.",
  },
  {
    term: "Total a cobrar",
    definition: "Subtotal menos o desconto. Valor efetivamente pago pelo cliente.",
  },
  {
    term: "Brinde",
    definition:
      "Item entregue sem cobrança. O valor cobrado é R$ 0,00, a quantidade é baixada do estoque e o custo conhecido do item compõe o CMV.",
  },
  {
    term: "Forma de pagamento",
    definition:
      "Meio utilizado na venda: Pix, cartão, dinheiro ou outro. O relatório agrupa o faturamento por forma de pagamento.",
  },
  {
    term: "Venda cancelada",
    definition:
      "Venda desfeita após o registro. As quantidades retornam ao estoque e a venda é excluída do faturamento, do CMV e do lucro bruto.",
  },
];

const reportTerms: Term[] = [
  {
    term: "Vendas",
    definition:
      "Soma dos subtotais das vendas concluídas no período, antes dos descontos.",
  },
  {
    term: "Faturamento",
    definition:
      "Total cobrado nas vendas concluídas do período, com os descontos já aplicados. Itens de brinde entram com valor R$ 0,00.",
  },
  {
    term: "Custo das mercadorias (CMV)",
    definition:
      "Soma do preço de custo dos itens que saíram do estoque nas vendas do período, incluindo brindes com custo conhecido. O custo utilizado é o registrado no momento de cada venda.",
  },
  {
    term: "Lucro bruto",
    definition:
      "Faturamento menos o CMV. Resultado da venda de mercadorias antes das despesas operacionais, como aluguel, contas e impostos.",
  },
  {
    term: "Lucro parcial",
    definition:
      "Lucro bruto calculado sem o custo dos itens com custo pendente. O relatório sinaliza a parcialidade até que os custos sejam informados.",
  },
  {
    term: "Margem bruta",
    definition:
      "Lucro bruto dividido pelo faturamento, expresso em percentual. Indica a parcela do faturamento que permanece após o custo das mercadorias.",
  },
  {
    term: "Margem por unidade",
    definition:
      "Preço de venda menos o preço de custo de um produto, antes de desconto. O percentual exibido ao lado corresponde a essa diferença sobre o preço de venda.",
  },
  {
    term: "Ticket médio",
    definition:
      "Faturamento do período dividido pelo número de vendas concluídas.",
  },
  {
    term: "Tendência",
    definition:
      "Evolução diária do faturamento e do lucro bruto no período selecionado. Períodos superiores a 62 dias são agrupados por semana.",
  },
];

const stockTerms: Term[] = [
  {
    term: "Preço de custo",
    definition:
      "Valor pago pela loja na aquisição do produto. Base de cálculo do CMV e da margem por unidade.",
  },
  {
    term: "Preço de venda",
    definition: "Valor cobrado do cliente por unidade, antes de desconto.",
  },
  {
    term: "Custo definido",
    definition:
      "Produto com preço de custo informado. O custo é registrado em cada venda e compõe o CMV.",
  },
  {
    term: "Custo pendente",
    definition:
      "Produto vendido sem preço de custo informado. O item é excluído do CMV e do lucro bruto, que passa a ser apresentado como parcial.",
  },
  {
    term: "Produto de brinde (custo zero)",
    definition:
      "Produto adquirido sem custo, por exemplo em bonificação de fornecedor. O custo zero é definitivo e não gera pendência.",
  },
  {
    term: "Estoque mínimo",
    definition:
      "Quantidade de referência para o alerta de estoque baixo. O alerta é exibido quando a quantidade em estoque é igual ou inferior a esse valor.",
  },
  {
    term: "Estoque baixo",
    definition:
      "Produto ativo com quantidade igual ou inferior ao estoque mínimo, ainda com unidades disponíveis.",
  },
  {
    term: "Esgotado",
    definition: "Produto ativo sem unidades em estoque.",
  },
  {
    term: "Movimentação de estoque",
    definition:
      "Registro de cada variação de quantidade de um produto, com data, tipo e motivo. Vendas e cancelamentos geram movimentações automáticas.",
  },
  {
    term: "Entrada, saída e ajuste",
    definition:
      "Entrada adiciona unidades ao estoque. Saída remove unidades. Ajuste define a quantidade final, como após uma contagem física.",
  },
  {
    term: "Produto arquivado",
    definition:
      "Produto retirado de operação. Não aparece no ponto de venda nem nas listas ativas, mas o histórico permanece disponível. Pode ser reativado.",
  },
  {
    term: "Valor em estoque",
    definition:
      "Soma das quantidades em estoque multiplicadas pelo respectivo preço de venda, conforme exibido no painel.",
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
        Definições dos termos utilizados no ponto de venda, em produtos e no
        relatório, conforme o cálculo do sistema.
      </p>

      <div className="card glossary-example">
        <p className="stat-label">Exemplo de cálculo</p>
        <p className="glossary-example-text">
          Produto com preço de custo de <strong>R$ 10,00</strong> e preço de
          venda de <strong>R$ 25,00</strong>: margem por unidade de{" "}
          <strong>R$ 15,00</strong>. Na venda de 4 unidades, o faturamento é
          de <strong>R$ 100,00</strong>, o CMV é de <strong>R$ 40,00</strong>{" "}
          e o lucro bruto é de <strong>R$ 60,00</strong>, correspondente a uma
          margem bruta de <strong>60%</strong>.
        </p>
      </div>

      <h2 className="section">Ponto de venda</h2>
      <TermList terms={salesTerms} />

      <h2 className="section">Relatório e resultados</h2>
      <TermList terms={reportTerms} />

      <h2 className="section">Produtos e estoque</h2>
      <TermList terms={stockTerms} />
    </>
  );
}
