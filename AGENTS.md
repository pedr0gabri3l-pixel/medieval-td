# AGENTS.md

## Regra de sincronia entre agentes (Primata, 2027-01-01)

Vale para Homem Balde, Pôpo e Claude, em todos os projetos da Primata.

1. Antes de agir, é obrigatória a leitura do que o último agente fez: última entrada do `REGISTRO.md`, arquivos alterados nela e pendências deixadas. Sem ler, não começa.
2. Quem leu deixa visto com nome do agente, data e hora, e o que entendeu que ficou pendente.
3. Quem fez deixa assinatura com nome do agente, data e hora, o que foi feito, onde ficou, link ou arquivo, o que não saiu e qual é o próximo passo.
4. Consulta também deixa visto. Nada de passar pelo projeto sem assinar.
5. Se o último registro estiver incompleto ou contraditório, o agente para e pergunta, em vez de adivinhar e duplicar trabalho.

Formato:
`[data hora] Visto: [agente] leu o registro de [agente anterior] de [data hora]. Pendência entendida: [...]`
`[data hora] Assinatura: [agente] fez [...], em [...]. Não saiu: [...]. Próximo passo: [...]. Check: [x]`
