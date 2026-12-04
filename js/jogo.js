// =========================================================
// Fúria de Aço: Ferro-Velho
// Etapa 2: canvas com o carro andando pelo teclado
// =========================================================

// ---------- Configurações ----------
// Tamanho interno do canvas (o CSS estica na tela, mas a lógica
// do jogo sempre trabalha com estas medidas).
const LARGURA = 960;
const ALTURA = 600;
const MARGEM = 26; // o centro dos carros não passa daqui até a borda

// Carro do jogador
const ACELERACAO = 460;   // px/s² ao segurar para frente
const FREIO = 700;        // px/s² ao segurar para trás andando para frente
const VELOCIDADE_MAXIMA = 310;
const VELOCIDADE_RE = -150;
const ATRITO = 2.4;       // quanto o carro perde de velocidade ao soltar
const GIRO = 3.4;         // rad/s

// ---------- Elementos da página ----------
const canvas = document.getElementById("tela");
const ctx = canvas.getContext("2d");
const telaInicio = document.getElementById("tela-inicio");
const telaFim = document.getElementById("tela-fim");
const botaoJogar = document.getElementById("botao-jogar");
const botaoReiniciar = document.getElementById("botao-reiniciar");

// ---------- Estado da partida ----------
// Tudo o que muda durante o jogo fica neste objeto.
// Reiniciar a partida é só devolver estes valores ao começo.
const jogo = {
  estado: "inicio", // "inicio", "jogando", "pausado" ou "fim"
  jogador: null,
  ultimoQuadro: 0,
  idQuadro: 0,
};

// ---------- Teclado ----------
// Guardamos quais teclas estão apertadas neste momento.
// O movimento lê este objeto a cada quadro.
const teclas = {};
const TECLAS_DO_JOGO = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"];

function aoApertarTecla(evento) {
  if (TECLAS_DO_JOGO.includes(evento.code)) {
    teclas[evento.code] = true;
    evento.preventDefault(); // impede as setas de rolarem a página
  }
}

function aoSoltarTecla(evento) {
  teclas[evento.code] = false;
}

function soltarTodasAsTeclas() {
  for (const codigo of TECLAS_DO_JOGO) {
    teclas[codigo] = false;
  }
}

// ---------- Funções auxiliares ----------
function aleatorio(minimo, maximo) {
  return minimo + Math.random() * (maximo - minimo);
}

function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

function distancia(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mostrar(elemento) {
  elemento.classList.remove("escondida");
}

function esconder(elemento) {
  elemento.classList.add("escondida");
}

// ---------- Carros ----------
function criarCarro(x, y, angulo) {
  return { x, y, angulo, velocidade: 0, raio: 18 };
}

// Impede o carro de sair da arena; ao bater na borda ele quica para trás.
function manterNaArena(carro) {
  let bateu = false;
  if (carro.x < MARGEM) { carro.x = MARGEM; bateu = true; }
  if (carro.x > LARGURA - MARGEM) { carro.x = LARGURA - MARGEM; bateu = true; }
  if (carro.y < MARGEM) { carro.y = MARGEM; bateu = true; }
  if (carro.y > ALTURA - MARGEM) { carro.y = ALTURA - MARGEM; bateu = true; }
  if (bateu) {
    carro.velocidade *= -0.4;
  }
}

function moverJogador(dt) {
  const carro = jogo.jogador;
  const frente = teclas.ArrowUp || teclas.KeyW;
  const tras = teclas.ArrowDown || teclas.KeyS;
  const esquerda = teclas.ArrowLeft || teclas.KeyA;
  const direita = teclas.ArrowRight || teclas.KeyD;

  // Acelerar, frear, dar ré ou ir perdendo velocidade sozinho
  if (frente) {
    carro.velocidade += ACELERACAO * dt;
  } else if (tras) {
    carro.velocidade -= (carro.velocidade > 0 ? FREIO : ACELERACAO) * dt;
  } else {
    carro.velocidade -= carro.velocidade * ATRITO * dt;
  }
  carro.velocidade = limitar(carro.velocidade, VELOCIDADE_RE, VELOCIDADE_MAXIMA);

  // Virar: o carro vira mais quando está rápido e, de ré, o volante inverte
  let fatorGiro = limitar(Math.abs(carro.velocidade) / 120, 0.35, 1);
  if (carro.velocidade < -5) {
    fatorGiro = -fatorGiro;
  }
  if (esquerda) carro.angulo -= GIRO * fatorGiro * dt;
  if (direita) carro.angulo += GIRO * fatorGiro * dt;

  // Andar na direção para onde o carro aponta
  carro.x += Math.cos(carro.angulo) * carro.velocidade * dt;
  carro.y += Math.sin(carro.angulo) * carro.velocidade * dt;
  manterNaArena(carro);
}

// ---------- Desenho: chão da arena ----------
// O chão é desenhado uma vez só num canvas separado e depois
// copiado a cada quadro, o que é bem mais leve.
const fundo = document.createElement("canvas");
fundo.width = LARGURA;
fundo.height = ALTURA;
desenharChao(fundo.getContext("2d"));

function desenharChao(c) {
  // terra batida
  c.fillStyle = "#5b5144";
  c.fillRect(0, 0, LARGURA, ALTURA);

  // pedrinhas e grãos
  for (let i = 0; i < 2200; i++) {
    const claro = Math.random() < 0.5;
    c.fillStyle = claro ? "rgba(255, 240, 210, 0.07)" : "rgba(0, 0, 0, 0.12)";
    const tamanho = aleatorio(1, 3);
    c.fillRect(aleatorio(0, LARGURA), aleatorio(0, ALTURA), tamanho, tamanho);
  }

  // manchas de óleo
  for (let i = 0; i < 9; i++) {
    c.fillStyle = "rgba(15, 12, 10, 0.25)";
    c.beginPath();
    c.ellipse(aleatorio(60, LARGURA - 60), aleatorio(60, ALTURA - 60), aleatorio(18, 46), aleatorio(10, 26), aleatorio(0, Math.PI), 0, Math.PI * 2);
    c.fill();
  }

  // marcas de pneu em curva
  c.strokeStyle = "rgba(20, 16, 12, 0.18)";
  c.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const x = aleatorio(100, LARGURA - 100);
    const y = aleatorio(100, ALTURA - 100);
    const r = aleatorio(60, 160);
    const inicio = aleatorio(0, Math.PI * 2);
    for (const deslocamento of [0, 16]) {
      c.beginPath();
      c.arc(x, y, r + deslocamento, inicio, inicio + aleatorio(0.8, 1.8));
      c.stroke();
    }
  }

  // sombra nas bordas
  const sombra = c.createRadialGradient(LARGURA / 2, ALTURA / 2, ALTURA * 0.35, LARGURA / 2, ALTURA / 2, LARGURA * 0.62);
  sombra.addColorStop(0, "rgba(0, 0, 0, 0)");
  sombra.addColorStop(1, "rgba(0, 0, 0, 0.45)");
  c.fillStyle = sombra;
  c.fillRect(0, 0, LARGURA, ALTURA);
}

// ---------- Desenho: carros ----------
function retanguloArredondado(x, y, largura, altura, raio) {
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + largura, y, x + largura, y + altura, raio);
  ctx.arcTo(x + largura, y + altura, x, y + altura, raio);
  ctx.arcTo(x, y + altura, x, y, raio);
  ctx.arcTo(x, y, x + largura, y, raio);
  ctx.closePath();
}

// O carro é desenhado apontando para a direita (ângulo 0)
// e depois girado para o ângulo dele.
function desenharCarro(carro, cor, inimigo) {
  ctx.save();
  ctx.translate(carro.x, carro.y);
  ctx.rotate(carro.angulo);

  // sombra
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  retanguloArredondado(-19, -10, 42, 26, 7);
  ctx.fill();

  // rodas
  ctx.fillStyle = "#151515";
  ctx.fillRect(-15, -15, 11, 6);
  ctx.fillRect(7, -15, 11, 6);
  ctx.fillRect(-15, 9, 11, 6);
  ctx.fillRect(7, 9, 11, 6);

  // espinhos no para-choque dos inimigos
  if (inimigo) {
    ctx.fillStyle = "#b9bcc0";
    for (const y of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(19, y - 3);
      ctx.lineTo(26, y);
      ctx.lineTo(19, y + 3);
      ctx.fill();
    }
  }

  // carroceria
  ctx.fillStyle = cor;
  retanguloArredondado(-21, -12, 42, 24, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // faixa no capô (jogador) ou placa de metal rebitada (inimigo)
  if (inimigo) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.fillRect(9, -9, 8, 18);
  } else {
    ctx.fillStyle = "#151515";
    ctx.fillRect(8, -3, 13, 6);
    ctx.fillRect(-21, -3, 6, 6);
  }

  // teto e para-brisa
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  retanguloArredondado(-9, -9, 13, 18, 3);
  ctx.fill();
  ctx.fillStyle = "#24343f";
  retanguloArredondado(2, -8, 6, 16, 2);
  ctx.fill();

  // faróis
  ctx.fillStyle = "#fff4c2";
  ctx.fillRect(18, -10, 3, 4);
  ctx.fillRect(18, 6, 3, 4);

  ctx.restore();
}

// ---------- Desenho: quadro completo ----------
function desenhar() {
  ctx.save();
  ctx.drawImage(fundo, 0, 0);

  if (jogo.jogador) {
    let piscando = false;
    if (!piscando) {
      desenharCarro(jogo.jogador, "#f2b705", false);
    }
  }
  ctx.restore();
}

// ---------- Laço do jogo ----------
function atualizar(dt) {
  moverJogador(dt);
}

// Chamada pelo navegador a cada quadro (cerca de 60 vezes por segundo).
// dt é o tempo em segundos desde o quadro anterior, para o jogo
// andar na mesma velocidade em qualquer computador.
function quadro(agora) {
  const dt = Math.min((agora - jogo.ultimoQuadro) / 1000, 0.05);
  jogo.ultimoQuadro = agora;

  atualizar(dt);
  if (jogo.estado === "jogando") {
    desenhar();
    jogo.idQuadro = requestAnimationFrame(quadro);
  }
}

// ---------- Início da partida ----------
// Volta todo o estado ao começo. É assim que o "Jogar de novo"
// funciona sem recarregar a página.
function iniciarPartida() {
  jogo.estado = "jogando";
  jogo.jogador = criarCarro(LARGURA / 2, ALTURA / 2, -Math.PI / 2);

  soltarTodasAsTeclas();
  botaoJogar.blur();      // tira o foco do botão para o Espaço/Enter não reiniciar
  botaoReiniciar.blur();
  esconder(telaInicio);
  esconder(telaFim);

  // Liga o laço (cancelando um anterior, se houver)
  cancelAnimationFrame(jogo.idQuadro);
  jogo.ultimoQuadro = performance.now();
  jogo.idQuadro = requestAnimationFrame(quadro);
}

// ---------- Eventos ----------
botaoJogar.addEventListener("click", iniciarPartida);
botaoReiniciar.addEventListener("click", iniciarPartida);
document.addEventListener("keydown", aoApertarTecla);
document.addEventListener("keyup", aoSoltarTecla);
window.addEventListener("blur", () => {
  soltarTodasAsTeclas();
});

// Desenha a arena vazia atrás da tela inicial
desenhar();
