# Blokito

Um laboratório maker em 3D, no navegador. O Blokito é um carrinho de robótica com sensores de distância e de cor, programado com blocos de encaixar.

**Jogar:** ative o GitHub Pages em *Settings → Pages → Deploy from a branch → main / (root)*. O jogo fica no endereço que aparecer ali. Funciona no computador e no celular, sem instalar nada e sem cadastro.

## O que dá para fazer

- **Missões:** 50 desafios em 8 categorias, do primeiro "andar" até a grande final. Cada um vale 3 estrelas: cumprir a missão, usar poucos blocos e vencer um desafio extra.
- **Piloto:** o contrário das missões. O aluno lê um programa pronto e dirige o Blokito com as setas, como se fosse o computador. São 40 fases em 8 categorias, com o código em blocos ou em Python. Cada erro apaga uma estrela, marca o bloco certo e explica o motivo.
- **Competição:** dentro do Piloto. Um programa atrás do outro, contra o tempo, com 3 vidas. O jogo inventa os programas na hora, então ninguém decora a resposta. Tecla certa vale 10 pontos, programa completo vale 50 mais 5 por segundo que sobrar. Errar ou deixar o tempo acabar tira 30 pontos e uma vida. A cada 3 programas certos sobe o nível, na mesma ordem das 8 categorias do Piloto.
- **Ranking:** a melhor partida de cada aluno, por turma, com pódio. A tela se atualiza sozinha e pode ficar no telão durante a aula. O aluno também pode jogar sem entrar no ranking.
- **Modo livre:** todos os blocos liberados. Desenhe a pista com canetas, arraste caixas, cones, latas e paredes, e programe o que quiser.
- **Garagem:** oito pinturas para o carrinho.
- **Python:** o mesmo programa aparece escrito em Python ao lado dos blocos.
- **Um bloco por vez:** o botão de passo executa o programa devagar, bloco a bloco, para achar o erro.

| Categoria | Missões | O que se aprende |
|---|---|---|
| Partida | 1 a 7 | sequência, ângulos, repetição |
| Luz e som | 8 a 13 | ordem, tempo, padrões que se repetem |
| Olhos de morcego | 14 a 20 | sensor de distância, decisão |
| Caçador de cores | 21 a 26 | sensor de cor, condições juntas |
| Seguidor de linha | 27 a 33 | sensores no chão, corrigir o caminho |
| Memória | 34 a 39 | variáveis, contas, contadores, sorteio |
| Engenharia | 40 a 44 | funções, com e sem valor de entrada |
| Olimpíada | 45 a 50 | estratégia, juntar tudo |

No Piloto: ↑ e ↓ andam um quadrado de 30 cm, ← e → giram 90 graus para o lado do Blokito e a barra de espaço buzina. No celular, os mesmos botões aparecem na tela.

| Categoria do Piloto | Fases | O que se lê |
|---|---|---|
| Passo a passo | 1 a 6 | sequência, números, esquerda e direita |
| De novo | 7 a 11 | repetição |
| Volta na volta | 12 a 15 | repetição dentro de repetição |
| Chão colorido | 16 a 21 | "se" e "senão" com o sensor de cor |
| Até quando | 22 a 26 | "repetir até", cor e distância |
| Memória | 27 a 31 | variáveis |
| Funções | 32 a 36 | funções, com valor e que chamam a si mesmas |
| De cabeça | 37 a 40 | tudo junto, sem marcar o último bloco |

Um link direto abre uma missão pelo nome ou pelo número: `#circuito` ou `#m29` no fim do endereço. `#livre` leva ao modo livre, `#piloto` às fases do Piloto, `#competicao` à competição, `#ranking` ao ranking e `#p12` ou `#piloto-dobrado` a uma fase. O nome é o `id` da missão no código e não muda se a ordem mudar.

## O que fica guardado

Programas e estrelas ficam só no navegador de cada aparelho. Do jogo, só o ranking vai para a internet: nome ou apelido, turma, pontos, programas certos e a cor do carrinho. Quem tem o link do jogo consegue ver essa lista, então prefira só o primeiro nome ou um apelido. Para levar um programa a outro computador, use *Salvar em arquivo* e *Abrir arquivo*.

## Ranking das turmas
O ranking usa um banco gratuito do [Supabase](https://supabase.com). Para ligar:

1. No Supabase, abra o projeto indicado em `js/ranking.js`, entre em **SQL Editor**, cole o arquivo [`supabase/ranking.sql`](supabase/ranking.sql) inteiro e clique em **Run**. Ele só cria coisas com o nome `blokito_`, então pode dividir o projeto com outro jogo.
2. Abra `professor.html` no endereço do jogo e entre com seu usuário do Supabase. Ali você cria as turmas, corrige ou apaga nomes, zera os pontos e baixa a planilha.

Enquanto o passo 1 não é feito, ou quando falta internet, a competição usa um placar guardado no aparelho. Pontos feitos sem internet entram no ranking quando ela volta.

Para usar outro projeto do Supabase, troque o endereço e a chave pública no começo de `js/ranking.js`, crie seu usuário em **Authentication → Users** e siga a última instrução do arquivo `ranking.sql`.

## Como está organizado

| Arquivo | O que tem |
|---|---|
| `js/missoes/` | uma categoria por arquivo: missões, dicas, metas, pistas e soluções. É a pasta para mudar ou criar missões |
| `js/missoes/base.js` | peças da mesa, regras prontas e atalhos de blocos usados pelas missões |
| `js/missoes.js` | ordem das categorias e pistas do modo livre |
| `js/fases.js` | fases do Piloto: programa, tabuleiro, textos e dicas |
| `js/piloto.js` | motor do Piloto: descobre a tecla de cada passo e explica os erros |
| `js/competicao.js` | competição: inventa os programas de cada nível e define pontos, tempo e vidas. Os números para ajustar a dificuldade estão no começo |
| `js/ranking.js`, `js/tela-ranking.js` | endereço do banco, envio dos pontos e tela do ranking |
| `professor.html`, `js/professor.js` | área do professor |
| `js/filtro.js` | nomes que não entram no ranking |
| `supabase/ranking.sql` | tabelas e regras de segurança do ranking |
| `js/blocos.js` | blocos, cores e tradução para Python |
| `js/mundo.js` | simulador: rodas, colisões e sensores |
| `js/interprete.js` | executa os blocos |
| `js/tapete.js` | desenha as pistas |
| `js/cena.js`, `js/carro3d.js`, `js/objetos3d.js`, `js/cenario3d.js` | laboratório, carrinho e peças em 3D |
| `js/principal.js` | telas, editor, Piloto, competição e modo livre |
| `fontes/` | arquivos que geram os modelos 3D no Blender. O jogo não usa essa pasta |

Para testar no computador, abra um servidor simples na pasta (`python3 -m http.server`) e entre em `http://localhost:8000`. Os testes automáticos usam Playwright: `node testes/missoes.mjs` resolve todas as missões em mesas sorteadas, `node testes/piloto.mjs` confere as fases do Piloto e centenas de programas inventados para a competição e `node testes/interface.mjs` usa o jogo como um aluno. Os do ranking (`node testes/ranking-banco.mjs` e `node testes/ranking.mjs`) sobem um banco igual ao do Supabase no próprio computador, sem tocar no de verdade: precisam do Postgres e do PostgREST, como explica `testes/banco.mjs`.

## Créditos

- Carrinho, mesa, sala e peças: feitos para este projeto no Blender.
- Ferramentas, móveis, plantas, texturas e paisagem da janela: [Poly Haven](https://polyhaven.com), domínio público (CC0).
- [three.js](https://threejs.org) (MIT) e [Blockly](https://developers.google.com/blockly) (Apache 2.0).
- Fontes Russo One, Red Hat Display, Red Hat Text e Red Hat Mono (SIL Open Font License). Licenças em `lib/licencas/`.
