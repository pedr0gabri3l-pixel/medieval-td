# Servidor do Primal TD (Cloudflare)

Este servidor faz duas coisas:

1. **Recebe o aviso do jogo**: toda vez que alguém abre o Primal TD, o jogo avisa "abri hoje".
   Assim dá para saber quantas pessoas jogam, quem é novo, quem parou de jogar e a cidade aproximada.
2. **Responde ao Painel Primata** (a "API do Painel Primata"): números, lista de jogadores, mapa e as ações
   de banir, desbanir e restaurar.

Ele roda na Cloudflare, a mesma empresa do painel. O plano grátis basta
(100 mil acessos por dia; o banco D1 grátis guarda 5 GB).

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `src/index.js` | O servidor (todas as rotas) |
| `schema.sql` | Cria as tabelas do banco |
| `wrangler.jsonc` | Configuração da Cloudflare (nome, banco, limite de acessos) |
| `testar.sh`, `conferir.mjs`, `dados-de-teste.mjs` | Teste de todas as rotas no seu computador, com jogadores inventados |
| `../unity/PainelPrimata.cs` | O pedacinho que vai **dentro do jogo** e manda o aviso |

## Rotas

| Rota | Quem chama | Precisa do token? |
|---|---|---|
| `POST /jogo/abertura` | o jogo | não (só registra "abri hoje" e responde se está banido) |
| `GET /painel/resumo?dias=N` | o painel | sim |
| `GET /painel/serie?dias=N` | o painel | sim |
| `GET /painel/pagamentos?dias=N&limite=M` | o painel | sim (sempre `[]`: o jogo não vende nada) |
| `GET /painel/usuarios?busca=&status=&limite=&ordem=` | o painel | sim |
| `GET /painel/usuarios/{id}` | o painel | sim |
| `GET /painel/localizacoes?dias=N` | o painel | sim |
| `POST /painel/acoes` | o painel | sim |

## Passo a passo para colocar no ar

Faça no seu computador, numa janela do terminal (no Windows: PowerShell), dentro desta pasta `servidor-painel`.
Precisa ter o Node.js instalado (https://nodejs.org).

**1. Instalar as ferramentas**

```
npm install
```

**2. Entrar na sua conta da Cloudflare** (abre o navegador para você autorizar)

```
npx wrangler login
```

**3. Criar o banco de dados**

```
npx wrangler d1 create primal-td
```

Vai aparecer um `database_id` (um código comprido). Copie esse código e cole no arquivo `wrangler.jsonc`,
no lugar de `00000000-0000-0000-0000-000000000000`.

**4. Criar as tabelas no banco**

```
npx wrangler d1 execute primal-td --remote --file=schema.sql
```

**5. Gerar o token secreto e guardar no servidor**

O token é a "senha" que o painel usa para conversar com o servidor. Ele **nunca** vai para o código,
para o GitHub, para prints ou para conversas.

a) Gere um token aleatório (aparece só na sua tela):

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

b) Guarde no servidor do Primal TD. O comando pede o valor: cole o token e aperte Enter.

```
npx wrangler secret put PAINEL_PRIMATA_TOKEN
```

(Se o comando perguntar se quer criar o Worker `primal-td-api`, responda que sim.)

Mantenha o token aberto só até o passo 8 e depois feche a janela. Se ele vazar, gere outro e repita os passos 5 e 8.

**6. Publicar o servidor**

```
npx wrangler deploy
```

No fim aparece o endereço, parecido com `https://primal-td-api.SEU-USUARIO.workers.dev`.

**7. Testar** (troque o endereço; cole o token no lugar de `SEU_TOKEN` só na sua tela)

```
curl -i https://primal-td-api.SEU-USUARIO.workers.dev/painel/resumo?dias=30
```

Tem que responder **401** (sem token não entra). Agora com o token:

```
curl -H "Authorization: Bearer SEU_TOKEN" "https://primal-td-api.SEU-USUARIO.workers.dev/painel/resumo?dias=30"
curl -H "Authorization: Bearer SEU_TOKEN" "https://primal-td-api.SEU-USUARIO.workers.dev/painel/serie?dias=7"
curl -H "Authorization: Bearer SEU_TOKEN" "https://primal-td-api.SEU-USUARIO.workers.dev/painel/usuarios?limite=5"
```

(Para não deixar o token no histórico do terminal, você também pode testar direto pelo Painel Primata depois do passo 8.)

**8. Cadastrar no Painel Primata**

No site da Cloudflare: **Workers e Pages → painel-primata → Configurações → Variáveis e segredos → Adicionar**:

| Nome | Tipo | Valor |
|---|---|---|
| `PAINEL_PRIMAL_TD_URL` | Texto | `https://primal-td-api.SEU-USUARIO.workers.dev/painel` (com `/painel` no fim) |
| `PAINEL_PRIMAL_TD_TOKEN` | **Segredo** | o mesmo token do passo 5 |

Salve e clique em publicar (deploy). O Primal TD sai do "Ainda sem dados" assim que alguém abrir o jogo com o passo 9.

**9. Colocar o aviso dentro do jogo**

1. Copie `unity/PainelPrimata.cs` para `Assets/_Project/Scripts/Core/` no projeto Unity.
2. Abra o arquivo e troque `URL_SERVIDOR` pelo endereço do passo 6 (**sem** `/painel`).
3. (Opcional) Na tela "Seu apelido", chame `TD.Painel.PainelPrimata.DefinirApelido(apelido)` para o painel mostrar o apelido.
4. (Opcional, para o ban valer) Onde o jogo entra no modo **Online**, verifique `TD.Painel.PainelPrimata.Banido`.
   Se for `true`, não deixe entrar e mostre `MotivoBan`.
5. Gere uma versão nova do jogo e publique no launcher, como de costume.

## Testar no computador (sem mexer na Cloudflare de verdade)

```
npm install
npm run teste
```

Ele cria um banco de teste com jogadores inventados, liga o servidor só no seu computador e confere todas as rotas.

## Regras usadas

- **Jogador** = cada computador/perfil que abriu o jogo pelo menos uma vez (o jogo cria um código aleatório para ele).
- **Instalado** = abriu o jogo nos últimos 30 dias (contando hoje). Depois de 30 dias sem abrir, conta como **"saiu"**.
- **Abriu o app** = uma linha por jogador por dia (fuso de São Paulo), mesmo que abra várias vezes.
- **Localização** = aproximada, pelo endereço de internet (a Cloudflare informa), arredondada para 2 casas decimais (~1 km). Nada de GPS.
- **Pagamentos** = o jogo não vende nada, então pagamentos e receita são sempre zero.
- **Banir** = o servidor marca o jogador como banido e avisa o jogo ao abrir. O jogo sozinho (offline) continua funcionando.
  O bloqueio do modo online depende do passo 9.4 e, para ser à prova de trapaça, do servidor online (`td.cnpj.space`) também conferir.
- **Restaurar** = tira o ban e devolve a conta que "saiu" para "ativo". O progresso fica no computador do jogador, então não há o que devolver dele.
- **Estornar** = sempre recusado, com a mensagem "O Primal TD não tem pagamentos".
- Toda ação recebida do painel fica registrada na tabela `acoes_log` (data, tipo, alvo, motivo e resultado).
