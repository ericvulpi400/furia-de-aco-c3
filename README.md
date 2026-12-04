# Fúria de Aço: Ferro-Velho

Jogo de arena 2D feito em **JavaScript puro**, com HTML, CSS e Canvas, sem bibliotecas nem frameworks. Você dirige um carro num ferro-velho, recolhe sucata para somar pontos e foge dos carros adversários.

**Jogar online:** [GitHub Pages](https://ericvulpi400.github.io/furia-de-aco-c3/)

## Trabalho

- **Disciplina:** Desenvolvimento de Aplicações Web I (TADS-4DC1)
- **Instituição:** FAESA, 2026/2
- **Atividade:** Projeto Prático da C3
- **Autor:** Eric Mota Vulpi

## Como jogar

| Tecla | Ação |
| --- | --- |
| `↑` ou `W` | Acelerar |
| `↓` ou `S` | Frear e dar ré |
| `←` `→` ou `A` `D` | Virar o carro |
| `P` | Pausar e continuar |

- Cada peça de **sucata** vale **10 pontos**. As peças **douradas** valem **50**, mas somem depois de 5 segundos.
- Os **carros adversários** perseguem você. Cada batida tira **20 de vida** e dá 1,2 segundo de proteção.
- Entra **mais um adversário a cada 20 segundos**, e cada novo é um pouco mais rápido.
- A partida dura **90 segundos** e termina antes se a vida chegar a zero.
- O **recorde** fica salvo no navegador (`localStorage`).
- Ao perder o foco da janela, o jogo pausa sozinho.

O jogo usa o teclado, então precisa ser jogado no computador.

## Como executar

Não precisa instalar nada. Baixe ou clone o repositório e abra o `index.html` no navegador.

```bash
git clone https://github.com/ericvulpi400/furia-de-aco-c3.git
```

## Estrutura do projeto

```
index.html      estrutura da página: placar, canvas e telas de início, pausa e fim
css/estilo.css  visual do jogo (paleta, placar, telas e animações)
js/jogo.js      lógica do jogo (movimento, sucata, adversários, colisões, tempo e desenho)
```

No `jogo.js`, tudo o que muda durante a partida fica no objeto `jogo`, e as constantes de dificuldade ficam no topo do arquivo.

## Etapas de desenvolvimento

- [x] **Etapa 1:** estrutura da página (HTML e CSS) e canvas
- [x] **Etapa 2:** carro do jogador e controle pelo teclado
- [x] **Etapa 3:** sucata, peça dourada e pontuação
- [x] **Etapa 4:** carros adversários, colisões e vida
- [x] **Etapa 5:** tempo, fim de partida, recorde e reinício
- [x] **Correção:** tecla `P` (pausa sem repetição ao segurar a tecla)
- [x] **Etapa 6:** acabamento (balanceamento, faíscas e poeira, clarão ao levar dano, alertas de tempo e vida, estatísticas no fim da partida e revisão do README)

## Tecnologias

HTML5, CSS3 e JavaScript (Canvas 2D). Publicado com GitHub Pages.

## Uso de inteligência artificial

**Etapa 1:** O código desta etapa foi revisado com o auxílio do Claude.

O Claude também foi utilizado como apoio no desenvolvimento. O ChatGPT auxiliou na documentação e na publicação das etapas 2 a 6.
