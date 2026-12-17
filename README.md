# Inventário — demonstração

Réplica pública do sistema de inventário e vendas que desenvolvi para uso
real em loja, aqui em versão de demonstração: cadastro de produtos, controle de estoque, ponto de venda e
relatório de faturamento, CMV e lucro bruto.

É uma demonstração local. Não tem login nem servidor: todos os dados ficam no
`localStorage` do navegador de quem abre a página, começando por dados de
exemplo fictícios. Nada é enviado para lugar nenhum, e limpar os dados do
navegador apaga tudo. Não use esta versão para fins profissionais.

Hospedagem: demo-inventario.yunilib.com

## Como rodar

Requer Node 20 ou superior.

```bash
npm install
npm run dev
```

Depois abra http://localhost:3000.

## O que tem

- Painel com faturamento e lucro bruto do dia, alerta de estoque baixo e
  vendas recentes
- Produtos com preço de custo, preço de venda, margem por unidade, estados de
  custo (definido, brinde, pendente) e arquivamento
- Movimentações de estoque: entrada, saída e ajuste, com histórico
- Vendas (PDV): carrinho, item de brinde, desconto, forma de pagamento e
  cancelamento com restauração do estoque
- Relatório por período: faturamento, CMV, lucro bruto, ticket médio, por
  forma de pagamento, ranking de produtos e exportação em CSV
- Botões para restaurar os dados de exemplo ou limpar tudo

## Stack

Next.js, React e TypeScript. CSS próprio, sem framework de estilos. Sem banco
de dados e sem backend: a persistência é só o `localStorage`.

## Licença

[MIT](./LICENSE)
