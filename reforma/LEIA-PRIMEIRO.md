# Reforma do Medieval TD: guia para continuar

> **Para o assistente que abrir esta conversa:** leia este arquivo inteiro antes de mexer em algo.
> O dono do jogo é iniciante em programação. Responda em português simples, sem jargão.
> No Painel Primata este jogo aparece como "Primal TD".

## 1. Onde estamos

| Parte | Situação |
|---|---|
| Direção visual, mapas e regras novas | Decididas pelo dono (seção 3) |
| Estudo 3D no navegador | Pronto, em `estudo/` |
| Mudanças no jogo de verdade | **Nenhuma ainda.** Falta o projeto Unity |
| API do Painel Primata | Código pronto na branch `claude/api-painel-primata` (seção 9) |

**O bloqueio:** este repositório é **público** e só guarda versões prontas do jogo (a mais nova é a v0.2.3).
Para mudar o jogo é preciso a pasta do projeto Unity, a que tem `Assets`, `Packages` e `ProjectSettings`.

- Ela deve ir para um repositório **privado novo**, porque contém arte de terceiros. Não coloque o projeto aqui.
- Use o `.gitignore` da Unity (deixar `Library` de fora). Arquivos acima de 100 MB precisam de Git LFS.
- Não junte nada na `main` nem lance versão nova sem o OK do dono.

**Primeira coisa a fazer:** perguntar ao dono o nome do repositório com o projeto Unity.

## 2. Dados técnicos do jogo

- Unity **6000.5.6f1**, URP, Windows, Mono (C#). Continuar na Unity: já foi decidido.
- Código do jogo nos espaços `TD.Core`, `TD.Data`, `TD.Enemies`, `TD.Grid`, `TD.Towers`, `TD.UI`, `TD.Waves`, `TD.Multiplayer`, `TD.Persistence`.
- A análise foi feita na versão pronta. **Nomes de classes são reais, mas confira tudo no projeto**, que pode estar diferente.
- Usar todos os núcleos do computador ao gerar terreno, importar arte e montar o jogo (pedido do dono).

## 3. Decisões do dono

1. **Terreno** com relevo realista: elevações, vales e encostas marcadas pela água. Nada de chão liso.
2. **Mapa bem grande**, com começo e fim, e um caminho longo que aproveita o terreno.
3. **Luz** sempre de fim de tarde, quase anoitecendo. Sem ciclo de dia e noite por enquanto.
4. **Arte** de anime com sombra dura, misturada com natureza pintada. O estilo do estudo foi **aprovado**.
5. **Efeitos refeitos do zero:** buraco negro, fogo, gelo, explosão e projéteis primeiro.
6. **Personagens:** a maioria fica e recebe o traço novo. Alguns serão refeitos e outros criados. **Malakor terá modelo novo.**
7. **Mapas que ficam:** Vale longo (novo) e Vila em espiral (refeita com relevo).
8. **Espiral com três relevos** à escolha do jogador: baixo, médio (já marcado) e alto.
9. **Mapas que saem:** Vale do rio (procedural) e Labirinto de torres (caminho livre).
10. **Só um jogador** por enquanto. O modo online fica desligado, com o código guardado.
11. **Construção livre** em todo chão plano. Não pode na pista nem no morro. As ruas se aproximam em pontos estratégicos, para uma torre pegar a rua de cima e a de baixo.
12. **Magias dos heróis automáticas**, sem depender do botão.
13. A história pode mudar. As mecânicas de tower defense continuam.

### Ainda em aberto

- Lista de personagens que ficam, mudam ou são novos.
- Se torre construída em lugar alto alcança mais longe.
- Se a chuva com raios continua. Sugestão: só em chefes, sem perder o entardecer.
- Mais imagens de referência, que o dono ainda vai mandar.

## 4. Regras de estilo

**O mundo é calmo e o poder é que grita.** Cenário em cores pintadas e suaves. Rosa forte, azul elétrico e branco puro só em ataques e magias.

| Uso | Cor |
|---|---|
| Sol baixo | `#f8b46a` |
| Céu e névoa | `#b06a72` |
| Grama ao sol / na sombra | `#8d8a45` / `#46505a` |
| Pedra | `#6b5468` |
| Terra da estrada | `#c98a55` |
| Contorno | `#1c0d21` |
| Só em magia | `#ff3d77`, `#3fcbff`, `#fff6e0` |

- **Personagens e objetos:** dois tons com corte seco entre luz e sombra. Luz alaranjada, sombra azul-arroxeada, contorno escuro e brilho na borda. Normais suavizadas para a sombra ficar limpa.
- **Texturas:** simplificar em manchas chapadas, tirando sujeira e sombra pintada.
- **Efeitos:** contorno escuro, 3 ou 4 tons, pontas afiadas e movimento em 12 quadros por segundo.
- As referências do dono são só direção de estilo. Não copiar personagens, símbolos ou cenários de outros jogos.

Fórmulas prontas para levar para a Unity: `estudo/personagens.js` (material dos personagens), `estudo/vale.js` (terreno, árvores, céu) e `estudo/efeitos.js` (cinco efeitos).

## 5. Mapas

| | Vale longo | Espiral |
|---|---|---|
| Tamanho | 240 × 240 m | 180 × 180 m |
| Estrada | cerca de 1.200 m | cerca de 1.060 m |
| Altura máxima | 40 m | baixo 15, médio 37, alto 64 m |
| Chão livre | 41% | baixo 48%, médio 27%, alto 13% |

- A espiral usa o traçado real do jogo (`dados/rotas.json`) ampliado 1,3 vez, e sobe até a árvore.
- Hoje os mapas têm cerca de 122 m de lado. A Arena tem 793 m de estrada, e a espiral, 815 m.
- `estudo/relevo*.png`: altura em 16 bits (R × 256 + G), multiplicada por `top` do `cena*.json`. B marca onde a água escorre.
- `estudo/luz*.png`: R sombra do sol, G cantos escuros, B estrada.
- `estudo/forte*.png`: R pode construir, G metros de rua no alcance de 12,7 m, B número de trechos × 80.
- `estudo/cena*.json`: estrada, árvores, pedras, casas e torres de exemplo.
- **Regra de chão plano do estudo:** até 1,6 m de diferença de altura em 3,2 m, a mais de 3,7 m do centro da estrada e a mais de 8 m da árvore.

## 6. Onde mexer no código

| Mudança | Onde | Cuidado |
|---|---|---|
| Tirar Vale do rio e Labirinto | `MapChoice`, `WildLands`, `WildLandsView`, `MazeField`, e os usos em `GridSystem`, `GameUI`, `MiniMap`, `TowerPlacer`, `DawnCitadel`, `PathVisual`, `Enemy`, `ClassicTDMode`, `SaveService` | Partida salva nesses mapas deve avisar o jogador, não travar |
| Alcance das torres | `MapMetrics.Scale` = `halfExtent / 25` | **O alcance cresce com o mapa.** Separar as duas contas, ou num mapa grande cada torre cobre rua demais |
| Construir em relevo | `GridSystem.IsBuildable` | O raio procura chão só 5 m acima e abaixo. A faixa de construção (`buildBand`) é de 14,4 m |
| Mira da Chuva de Raios e do Mecha | `LightningStormAim` | Supõe chão na altura zero |
| Entardecer fixo | `Weather.SetHour(17.5)` | Já existe. A noite hoje vai da onda 25 à 49 e da 75 em diante |
| Online desligado | botão no `GameUI` | `CoopSession` aparece em 33 arquivos: não apagar |
| Efeitos | `Vfx`, `ElementalParticles`, `BlackHole` e os scripts de `TD.Towers` | Hoje são 35 efeitos prontos de pacotes diferentes, mais os feitos em código |
| Cenário | `LivingForestTerrain`, `KayKitEnvironment`, `NewForest`, `RoadDressing` | Trocar as várias coleções por uma só |

Também rever para o mapa grande: velocidade dos inimigos, intervalo das ondas, ouro, câmera, minimapa e desempenho (modelos simples de longe).
O Malakor atual tem 101 mil triângulos, contra 30 mil do Rato Imperador. O novo deve ser bem mais leve.

O texto de ajuda do `GameUI` está errado em dois pontos: diz que os poderes já são automáticos e que anoitece na onda 40.

## 7. Magias automáticas

Na v0.2.3 as 16 magias dependem do clique. Existe `TowerBase.AutomaticPowers`, que está `false` e só cobre o primeiro poder de sete heróis (Thorne fica de fora).
Só ligar essa chave gastaria a magia no primeiro inimigo fraco. Regras propostas (o dono ainda não comentou uma por uma):

| Herói | Magia | Recarga | Quando lança |
|---|---|---|---|
| Solara | Nova Solar | 22 s | 3 ou mais inimigos perto, ou chefe |
| | Aura da Alvorada | 30 s | Inimigos no alcance das torres protegidas |
| | Purificação | uma vez | Malakor condena uma torre ou fica imune |
| General-Barril | Carga de Barril | 20 s | Inimigo terrestre perto |
| | Barril Rolante | 25 s | Grupo na direção da estrada |
| Legião | Possessão | 30 s | Inimigo comum mais forte no alcance |
| Rato Imperador | Rataria | 10 s | Inimigo terrestre no alcance |
| | Tiro de elite | 30 s | Quem tem mais vida |
| Monge | Punho da Montanha | 18 s | Inimigo terrestre perto |
| | Punho de Vento | 40 s | Grupo para jogar para trás |
| Magnetron | Atração Magnética | 24 s | 3 ou mais no alcance |
| | Mecha | 60 s | Trecho com mais inimigos |
| Thorne | Crescimento Predatório | 22 s | Inimigo terrestre na estrada perto dele |
| Paladino Negro | Juramento Partido | 14 s | Inimigo terrestre perto, prefere chefe |
| | Último Juramento | 60 s | Só chefe ou muitos inimigos: no fim paralisa uma torre por 3 s |
| | Chuva de Raios | 60 s | Maior grupo |

Se o grupo não se formar, esperar poucos segundos e usar assim mesmo. Os botões viram mostradores de recarga.

## 8. Ordem do trabalho

1. Receber o projeto Unity e conferir que ele abre e monta.
2. Limpar: tirar os dois mapas, desligar o online e jogar uma partida inteira.
3. **Um pedaço pronto do vale:** uma curva com terreno, luz, árvores, uma torre, um inimigo e um efeito no estilo final. O dono aprova antes de seguir.
4. Magias automáticas.
5. Vale longo inteiro, depois a espiral com os três relevos.
6. Efeitos.
7. Personagens, incluindo o Malakor novo.
8. Ajustar dificuldade, ouro e desempenho.

## 9. Painel Primata (trabalho separado)

A branch `claude/api-painel-primata` tem um servidor para a Cloudflare e o arquivo `unity/PainelPrimata.cs`, que avisa quando o jogo abre.
Não há registro aqui de que ele já foi publicado: confirme com o dono. O passo a passo está em `servidor-painel/LEIA-ME.md`, naquela branch.
Nunca escreva o token em arquivos, commits ou conversas.

## 10. O que tem nesta pasta

- `estudo/`: a página do estudo. Para abrir: `cd reforma/estudo && python3 -m http.server 8000` e entrar em `http://localhost:8000`. Precisa de internet.
  - O antes e depois dos personagens não vem junto, porque este repositório é público. Os scripts abaixo geram de novo.
  - A versão completa também está numa página que só o dono abre: https://claude.ai/artifact/KK3Nv7UPfn776tzp29WSF5
- `dados/rotas.json`: traçado dos três mapas de caminho do jogo. `dados/torres.json`: custo, dano, alcance e cadência de cada torre.
  - Alcance em metros hoje = `alc` × 2,448 × 0,65 (heróis: sem o 0,65). Arqueira 12,7 m, Canhão 11,1 m, Rato Imperador 31,8 m.
- `ferramentas/` (antes: `pip install -r requirements.txt`):
  - `gerar_vale.py` e `gerar_espiral.py baixo|medio|alto`: geram os mapas. O resultado muda um pouco a cada vez.
  - `baixar_dados.py`, depois `extrair_personagem.py` e `preparar_personagem.py`: refazem os modelos do estudo.
    Para os dois do estudo: `RatEmperorVisual rato 10` e `MalakorNovoVisual malakor 14`.
  - `ler_torres.py`: relê os números das torres. `testar_estudo.js`: testa a página no navegador.
