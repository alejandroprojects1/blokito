# Blokito

Um laboratório maker em 3D, no navegador. O Blokito é um carrinho de robótica com sensores de distância e de cor, programado com blocos de encaixar.

**Jogar:** ative o GitHub Pages em *Settings → Pages → Deploy from a branch → main / (root)*. O jogo fica no endereço que aparecer ali. Funciona no computador e no celular, sem instalar nada e sem cadastro.

## O que dá para fazer

- **Missões:** 15 desafios, do primeiro "andar" até o seguidor de linha. Cada um vale 3 estrelas: cumprir a missão, usar poucos blocos e vencer um desafio extra.
- **Modo livre:** todos os blocos liberados. Desenhe a pista com canetas, arraste caixas, cones, latas e paredes, e programe o que quiser.
- **Garagem:** oito pinturas para o carrinho.
- **Python:** o mesmo programa aparece escrito em Python ao lado dos blocos.
- **Um bloco por vez:** o botão de passo executa o programa devagar, bloco a bloco, para achar o erro.

| Capítulo | Missões | O que se aprende |
|---|---|---|
| Partida | 1 a 4 | sequência, ângulos, repetição |
| Olhos de morcego | 5 a 7 | sensor de distância, decisão |
| Caçador de cores | 8 e 9 | sensor de cor, repetir até |
| Seguidor de linha | 10 a 12 | sensores no chão, corrigir o caminho |
| Engenharia | 13 a 15 | funções, estratégia, juntar tudo |

Um link direto abre uma missão: `#m10` no fim do endereço leva à missão 10, `#livre` leva ao modo livre.

## O que fica guardado

Programas e estrelas ficam só no navegador de cada aparelho. Nada é enviado para a internet. Para levar um programa a outro computador, use *Salvar em arquivo* e *Abrir arquivo*.

## Como está organizado

| Arquivo | O que tem |
|---|---|
| `js/missoes.js` | missões, dicas, metas e pistas. É o arquivo para mudar ou criar missões |
| `js/blocos.js` | blocos, cores e tradução para Python |
| `js/mundo.js` | simulador: rodas, colisões e sensores |
| `js/interprete.js` | executa os blocos |
| `js/tapete.js` | desenha as pistas |
| `js/cena.js`, `js/carro3d.js`, `js/objetos3d.js` | laboratório, carrinho e peças em 3D |
| `js/principal.js` | telas, editor e modo livre |
| `fontes/` | arquivos que geram os modelos 3D no Blender. O jogo não usa essa pasta |

Para testar no computador, abra um servidor simples na pasta (`python3 -m http.server`) e entre em `http://localhost:8000`. Os testes automáticos usam Playwright: `node testes/missoes.mjs` resolve todas as missões e `node testes/interface.mjs` usa o jogo como um aluno.

## Créditos

- Carrinho, mesa, sala e peças: feitos para este projeto no Blender.
- Ferramentas, móveis, plantas, texturas e paisagem da janela: [Poly Haven](https://polyhaven.com), domínio público (CC0).
- [three.js](https://threejs.org) (MIT) e [Blockly](https://developers.google.com/blockly) (Apache 2.0).
- Fontes Russo One, Red Hat Display, Red Hat Text e Red Hat Mono (SIL Open Font License). Licenças em `lib/licencas/`.
