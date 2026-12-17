# Inventário — demonstração

Réplica pública do sistema de inventário e vendas que desenvolvi para uso
real em loja, aqui em versão de demonstração: cadastro de produtos, controle de estoque, ponto de venda e
relatório de faturamento, CMV e lucro bruto.

É uma demonstração local. Não tem login nem servidor: todos os dados ficam no
`localStorage` do navegador de quem abre a página, começando por dados de
exemplo fictícios. Nada é enviado para lugar nenhum, e limpar os dados do
navegador apaga tudo. Não use esta versão para fins profissionais.

Hospedagem: https://demo-inventario.yunilib.com

## Diferenças para o sistema real

A interface e as regras de cálculo são as mesmas do sistema em uso na loja.
O que muda é a infraestrutura:

| | Sistema real | Esta demonstração |
| --- | --- | --- |
| Banco de dados | PostgreSQL (Supabase), com regras de acesso por linha | Sem banco: `localStorage` do navegador |
| Login | E-mail e senha, cadastro fechado, usuários da loja | Sem login, abre direto |
| API | API própria para agentes, com chaves e registro de uso | Sem API e sem backend |
| Sincronização | Mesmos dados em qualquer aparelho | Dados presos a um navegador só |
| Dados | Produtos e vendas reais da loja | Dados de exemplo fictícios, restauráveis |
| Instalação | PWA instalável no celular | Só a página, sem instalação |

Na prática: a demonstração serve para conhecer e testar o sistema. Fechar o
navegador mantém os dados naquele aparelho, mas limpar os dados do navegador
apaga tudo, e nada do que for feito aqui aparece em outro lugar.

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
- Glossário dos termos usados nas telas (CMV, margem, ticket médio etc.)
- Botões para restaurar os dados de exemplo ou limpar tudo

## Stack

Next.js, React e TypeScript. CSS próprio, sem framework de estilos. Sem banco
de dados e sem backend: a persistência é só o `localStorage`.

## Licença

[MIT](./LICENSE)
