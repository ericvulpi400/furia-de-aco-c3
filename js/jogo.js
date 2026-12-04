// =========================================================
// Fúria de Aço: Ferro-Velho
// Etapa 6: acabamento (efeitos visuais, estatísticas e ajustes finais)
// =========================================================

// ---------- Configurações ----------
// Os números abaixo controlam a dificuldade (vida, dano, adversários,
// tempo). Para deixar o jogo mais fácil ou mais difícil, mexa só aqui.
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

// Sucata
const PONTOS_SUCATA = 10;
const PONTOS_DOURADA = 50;
const QUANTIDADE_SUCATAS = 8;
const DURACAO_DOURADA = 5;    // segundos até a peça dourada sumir
const INTERVALO_DOURADA = 9;  // segundos entre uma peça dourada e outra
// Adversários e vida
const VIDA_MAXIMA = 100;
const DANO_BATIDA = 20;
const ADVERSARIOS_INICIAIS = 2;
const INTERVALO_ADVERSARIO = 20; // segundos para entrar mais um
const TEMPO_INVENCIVEL = 1.2;    // segundos sem levar dano após uma batida
const CORES_ADVERSARIOS = ["#c4561f", "#b8322a", "#8e44ad", "#2f7fbf", "#2e9a5a", "#d0d0d0"];
// Partida
const DURACAO_PARTIDA = 90;
const CHAVE_RECORDE = "furia-de-aco-recorde";
// Efeitos visuais
const MAXIMO_PARTICULAS = 160;
const DURACAO_FLASH = 0.3;       // segundos do clarão vermelho quando leva dano
const TEMPO_ALERTA = 10;         // o relógio fica vermelho nos últimos segundos
// Quem pediu menos animação no sistema não leva tremor de tela nem clarão
const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Elementos da página ----------
const canvas = document.getElementById("tela");
const ctx = canvas.getContext("2d");
const telaInicio = document.getElementById("tela-inicio");
const telaFim = document.getElementById("tela-fim");
const botaoJogar = document.getElementById("botao-jogar");
const botaoReiniciar = document.getElementById("botao-reiniciar");
const elPontos = document.getElementById("pontos");
const elVida = document.getElementById("vida");
const elBarraVida = document.getElementById("barra-vida-cheia");
const elTempo = document.getElementById("tempo");
const elRecorde = document.getElementById("recorde");
const elPontosFinais = document.getElementById("pontos-finais");
const elMotivoFim = document.getElementById("motivo-fim");
const elMensagemRecorde = document.getElementById("mensagem-recorde");
const telaPausa = document.getElementById("tela-pausa");
const elStatSucatas = document.getElementById("stat-sucatas");
const elStatDouradas = document.getElementById("stat-douradas");
const elStatBatidas = document.getElementById("stat-batidas");

// ---------- Estado da partida ----------
// Tudo o que muda durante o jogo fica neste objeto.
// Reiniciar a partida é só devolver estes valores ao começo.
const jogo = {
  estado: "inicio", // "inicio", "jogando", "pausado" ou "fim"
  jogador: null,
  pontos: 0,
  sucatas: [],       // array com as peças de sucata na arena
  proximaDourada: 0, // contagem regressiva até a próxima peça dourada
  textos: [],        // textos "+10" que sobem quando você pega algo
  vida: VIDA_MAXIMA,
  adversarios: [],   // array com os carros inimigos
  proximoAdversario: 0,
  invencivel: 0,
  tremor: 0,
  flash: 0,          // clarão vermelho ao levar dano
  particulas: [],    // faíscas e poeira
  coletadas: 0,      // estatísticas mostradas no fim da partida
  douradas: 0,
  batidas: 0,
  tempoRestante: DURACAO_PARTIDA,
  recorde: carregarRecorde(),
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
  // !evento.repeat ignora a repetição automática de quem segura a tecla
  if (evento.code === "KeyP" && !evento.repeat) {
    alternarPausa();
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

// ---------- Sucata ----------
// Sorteia uma posição que não fique em cima do jogador.
function posicaoLivre() {
  let ponto;
  let tentativas = 0;
  do {
    ponto = {
      x: aleatorio(MARGEM + 20, LARGURA - MARGEM - 20),
      y: aleatorio(MARGEM + 20, ALTURA - MARGEM - 20),
    };
    tentativas++;
  } while (jogo.jogador && distancia(ponto, jogo.jogador) < 140 && tentativas < 30);
  return ponto;
}

function criarSucata(tipo) {
  const ponto = posicaoLivre();
  return {
    x: ponto.x,
    y: ponto.y,
    tipo: tipo,                                 // "comum" ou "dourada"
    forma: Math.random() < 0.5 ? "engrenagem" : "porca",
    raio: tipo === "dourada" ? 14 : 11,
    giro: aleatorio(0, Math.PI * 2),
    tempo: DURACAO_DOURADA,                     // só é usado pela dourada
  };
}

function atualizarSucatas(dt) {
  for (const sucata of jogo.sucatas) {
    sucata.giro += dt * (sucata.tipo === "dourada" ? 3 : 0.5);
    if (sucata.tipo === "dourada") {
      sucata.tempo -= dt;
    }
  }
  // A peça dourada some quando o tempo dela acaba
  jogo.sucatas = jogo.sucatas.filter((sucata) => sucata.tipo !== "dourada" || sucata.tempo > 0);

  jogo.proximaDourada -= dt;
  if (jogo.proximaDourada <= 0) {
    jogo.sucatas.push(criarSucata("dourada"));
    jogo.proximaDourada = INTERVALO_DOURADA;
  }
}

// ---------- Partículas ----------
// Faíscas (ao coletar e ao bater) e poeira (atrás do carro em velocidade).
function criarFaiscas(x, y, cor, quantidade) {
  for (let i = 0; i < quantidade && jogo.particulas.length < MAXIMO_PARTICULAS; i++) {
    const angulo = aleatorio(0, Math.PI * 2);
    const velocidade = aleatorio(60, 230);
    const duracao = aleatorio(0.25, 0.55);
    jogo.particulas.push({
      x, y, cor, duracao,
      vx: Math.cos(angulo) * velocidade,
      vy: Math.sin(angulo) * velocidade,
      vida: duracao,
      tamanho: aleatorio(2, 4),
      poeira: false,
    });
  }
}

function criarPoeira(carro) {
  if (jogo.particulas.length >= MAXIMO_PARTICULAS) return;
  // nasce na traseira do carro
  jogo.particulas.push({
    x: carro.x - Math.cos(carro.angulo) * 20 + aleatorio(-4, 4),
    y: carro.y - Math.sin(carro.angulo) * 20 + aleatorio(-4, 4),
    cor: "180, 160, 130",
    duracao: 0.6,
    vx: aleatorio(-15, 15),
    vy: aleatorio(-15, 15),
    vida: 0.6,
    tamanho: aleatorio(3, 6),
    poeira: true,
  });
}

function atualizarParticulas(dt) {
  // O jogador levanta poeira quando anda rápido
  const jogador = jogo.jogador;
  if (Math.abs(jogador.velocidade) > 140 && Math.random() < dt * 30) {
    criarPoeira(jogador);
  }

  for (const p of jogo.particulas) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx -= p.vx * 3 * dt; // vão perdendo velocidade
    p.vy -= p.vy * 3 * dt;
    p.vida -= dt;
  }
  jogo.particulas = jogo.particulas.filter((p) => p.vida > 0);
}

function desenharParticulas() {
  for (const p of jogo.particulas) {
    const fracao = p.vida / p.duracao; // 1 = recém-criada, 0 = sumindo
    if (p.poeira) {
      ctx.fillStyle = "rgba(" + p.cor + ", " + (fracao * 0.3) + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.tamanho * (2 - fracao), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = fracao;
      ctx.fillStyle = p.cor;
      ctx.fillRect(p.x - p.tamanho / 2, p.y - p.tamanho / 2, p.tamanho, p.tamanho);
      ctx.globalAlpha = 1;
    }
  }
}

// Clarão vermelho nas bordas da tela quando o jogador leva dano
function desenharFlash() {
  if (jogo.flash <= 0) return;
  const intensidade = jogo.flash / DURACAO_FLASH;
  const clarao = ctx.createRadialGradient(LARGURA / 2, ALTURA / 2, ALTURA * 0.3, LARGURA / 2, ALTURA / 2, LARGURA * 0.6);
  clarao.addColorStop(0, "rgba(224, 69, 43, 0)");
  clarao.addColorStop(1, "rgba(224, 69, 43, " + (intensidade * 0.55) + ")");
  ctx.fillStyle = clarao;
  ctx.fillRect(0, 0, LARGURA, ALTURA);
}

// ---------- Pontuação ----------
function marcarPontos(valor, x, y, cor) {
  jogo.pontos += valor;
  criarTexto("+" + valor, x, y, cor);
}

function criarTexto(texto, x, y, cor) {
  jogo.textos.push({ texto, x, y, cor, vida: 0.9 });
}

function atualizarTextos(dt) {
  for (const t of jogo.textos) {
    t.y -= 40 * dt;
    t.vida -= dt;
  }
  jogo.textos = jogo.textos.filter((t) => t.vida > 0);
}

// ---------- Adversários ----------
function criarAdversario() {
  const jogador = jogo.jogador;
  // Nasce num dos dois cantos mais longe do jogador
  const cantos = [
    { x: MARGEM + 20, y: MARGEM + 20 },
    { x: LARGURA - MARGEM - 20, y: MARGEM + 20 },
    { x: MARGEM + 20, y: ALTURA - MARGEM - 20 },
    { x: LARGURA - MARGEM - 20, y: ALTURA - MARGEM - 20 },
  ];
  cantos.sort((a, b) => distancia(b, jogador) - distancia(a, jogador));
  const canto = cantos[Math.floor(Math.random() * 2)];

  const numero = jogo.adversarios.length;
  const adversario = criarCarro(canto.x, canto.y, Math.atan2(jogador.y - canto.y, jogador.x - canto.x));
  adversario.velocidadeMaxima = Math.min(150 + numero * 14, 235); // cada novo é um pouco mais rápido
  adversario.giro = 2.1;
  adversario.atordoado = 0;
  adversario.cor = CORES_ADVERSARIOS[numero % CORES_ADVERSARIOS.length];
  return adversario;
}

function moverAdversarios(dt) {
  const jogador = jogo.jogador;
  for (const adv of jogo.adversarios) {
    if (adv.atordoado > 0) {
      // Depois de uma batida o adversário recua um pouco antes de voltar a perseguir
      adv.atordoado -= dt;
      adv.velocidade -= adv.velocidade * 3 * dt;
    } else {
      // Gira aos poucos na direção do jogador e acelera
      const anguloAlvo = Math.atan2(jogador.y - adv.y, jogador.x - adv.x);
      let diferenca = anguloAlvo - adv.angulo;
      diferenca = Math.atan2(Math.sin(diferenca), Math.cos(diferenca)); // deixa entre -PI e PI
      adv.angulo += limitar(diferenca, -adv.giro * dt, adv.giro * dt);
      adv.velocidade = Math.min(adv.velocidadeMaxima, adv.velocidade + 220 * dt);
    }
    adv.x += Math.cos(adv.angulo) * adv.velocidade * dt;
    adv.y += Math.sin(adv.angulo) * adv.velocidade * dt;
    manterNaArena(adv);
  }

  jogo.proximoAdversario -= dt;
  if (jogo.proximoAdversario <= 0) {
    jogo.adversarios.push(criarAdversario());
    jogo.proximoAdversario = INTERVALO_ADVERSARIO;
  }
}

// Afasta dois carros que estão se sobrepondo
function separar(a, b) {
  const dist = distancia(a, b) || 0.01;
  const sobreposicao = a.raio + b.raio - dist;
  if (sobreposicao <= 0) return;
  const nx = (a.x - b.x) / dist;
  const ny = (a.y - b.y) / dist;
  a.x += nx * sobreposicao / 2;
  a.y += ny * sobreposicao / 2;
  b.x -= nx * sobreposicao / 2;
  b.y -= ny * sobreposicao / 2;
}

function levarDano(adversario) {
  jogo.vida = Math.max(0, jogo.vida - DANO_BATIDA);
  jogo.invencivel = TEMPO_INVENCIVEL;
  jogo.tremor = reduzirMovimento ? 0 : 0.25;
  jogo.flash = reduzirMovimento ? 0 : DURACAO_FLASH;
  jogo.batidas++;
  jogo.jogador.velocidade *= -0.5;
  adversario.velocidade = -140;
  adversario.atordoado = 0.8;
  criarTexto("-" + DANO_BATIDA, jogo.jogador.x, jogo.jogador.y - 20, "#ff5a3c");
  criarFaiscas((jogo.jogador.x + adversario.x) / 2, (jogo.jogador.y + adversario.y) / 2, "#ffb347", 14);
  if (jogo.vida <= 0) {
    terminarPartida("Seu carro virou sucata");
  }
}

// ---------- Colisões ----------
function verificarColisoes() {
  const jogador = jogo.jogador;

  // Jogador x sucatas (de trás para frente para poder remover do array)
  for (let i = jogo.sucatas.length - 1; i >= 0; i--) {
    const sucata = jogo.sucatas[i];
    if (distancia(sucata, jogador) < sucata.raio + jogador.raio) {
      jogo.sucatas.splice(i, 1);
      jogo.coletadas++;
      if (sucata.tipo === "dourada") {
        jogo.douradas++;
        marcarPontos(PONTOS_DOURADA, sucata.x, sucata.y, "#ffd54a");
        criarFaiscas(sucata.x, sucata.y, "#ffd54a", 12);
      } else {
        marcarPontos(PONTOS_SUCATA, sucata.x, sucata.y, "#e8e4da");
        criarFaiscas(sucata.x, sucata.y, "#c9ced3", 6);
        jogo.sucatas.push(criarSucata("comum")); // repõe a peça comum
      }
    }
  }

  // Jogador x adversários
  for (const adv of jogo.adversarios) {
    if (distancia(adv, jogador) < adv.raio + jogador.raio) {
      separar(jogador, adv);
      if (jogo.invencivel <= 0 && jogo.estado === "jogando") {
        levarDano(adv);
      }
    }
  }

  // Adversários entre si
  for (let i = 0; i < jogo.adversarios.length; i++) {
    for (let k = i + 1; k < jogo.adversarios.length; k++) {
      separar(jogo.adversarios[i], jogo.adversarios[k]);
    }
  }
}

// ---------- Tempo, pausa e fim ----------
function atualizarTempo(dt) {
  jogo.tempoRestante -= dt;
  if (jogo.tempoRestante <= 0) {
    jogo.tempoRestante = 0;
    terminarPartida("Tempo esgotado");
  }
}

function carregarRecorde() {
  try {
    return Number(localStorage.getItem(CHAVE_RECORDE)) || 0;
  } catch (erro) {
    return 0; // alguns navegadores bloqueiam o localStorage
  }
}

function salvarRecorde(valor) {
  try {
    localStorage.setItem(CHAVE_RECORDE, String(valor));
  } catch (erro) {
    // sem localStorage o recorde vale só enquanto a página estiver aberta
  }
}

function terminarPartida(motivo) {
  jogo.estado = "fim";
  cancelAnimationFrame(jogo.idQuadro);

  const bateuRecorde = jogo.pontos > jogo.recorde;
  if (bateuRecorde) {
    jogo.recorde = jogo.pontos;
    salvarRecorde(jogo.recorde);
    mostrar(elMensagemRecorde);
  } else {
    esconder(elMensagemRecorde);
  }

  elMotivoFim.textContent = motivo;
  elPontosFinais.textContent = jogo.pontos;
  elStatSucatas.textContent = jogo.coletadas;
  elStatDouradas.textContent = jogo.douradas;
  elStatBatidas.textContent = jogo.batidas;
  atualizarPlacar();
  desenhar();
  mostrar(telaFim);
  botaoReiniciar.focus();
}

function alternarPausa() {
  if (jogo.estado === "jogando") {
    jogo.estado = "pausado";
    cancelAnimationFrame(jogo.idQuadro);
    mostrar(telaPausa);
  } else if (jogo.estado === "pausado") {
    jogo.estado = "jogando";
    esconder(telaPausa);
    jogo.ultimoQuadro = performance.now();
    jogo.idQuadro = requestAnimationFrame(quadro);
  }
}

// ---------- Placar (HTML) ----------
function atualizarPlacar() {
  elPontos.textContent = jogo.pontos;
  elVida.textContent = jogo.vida;
  elBarraVida.style.width = (jogo.vida / VIDA_MAXIMA) * 100 + "%";
  if (jogo.vida > 50) {
    elBarraVida.style.backgroundColor = "#5cc46b";
  } else if (jogo.vida > 20) {
    elBarraVida.style.backgroundColor = "#f2b705";
  } else {
    elBarraVida.style.backgroundColor = "#e0452b";
  }
  elTempo.textContent = Math.ceil(jogo.tempoRestante);
  // Avisos visuais: relógio vermelho no fim e barra de vida piscando
  elTempo.classList.toggle("alerta", jogo.estado === "jogando" && jogo.tempoRestante <= TEMPO_ALERTA);
  elBarraVida.parentElement.classList.toggle("critica", jogo.vida > 0 && jogo.vida <= 20);
  elRecorde.textContent = jogo.recorde;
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

  // luz dos faróis (só o carro do jogador)
  if (!inimigo) {
    const luz = ctx.createLinearGradient(20, 0, 150, 0);
    luz.addColorStop(0, "rgba(255, 244, 194, 0.32)");
    luz.addColorStop(1, "rgba(255, 244, 194, 0)");
    ctx.fillStyle = luz;
    ctx.beginPath();
    ctx.moveTo(20, -7);
    ctx.lineTo(150, -48);
    ctx.lineTo(150, 48);
    ctx.lineTo(20, 7);
    ctx.closePath();
    ctx.fill();
  }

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

// ---------- Desenho: sucata ----------
function desenharSucata(sucata) {
  const dourada = sucata.tipo === "dourada";

  // a peça dourada pisca quando está para sumir
  if (dourada && sucata.tempo < 1.5 && Math.floor(sucata.tempo * 8) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(sucata.x, sucata.y);

  if (dourada) {
    const pulso = 1 + Math.sin(sucata.giro * 2) * 0.15;
    ctx.fillStyle = "rgba(255, 213, 74, 0.22)";
    ctx.beginPath();
    ctx.arc(0, 0, sucata.raio * 1.9 * pulso, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(sucata.giro);
  const corPeca = dourada ? "#ffd54a" : "#a3a8ad";
  const corBorda = dourada ? "#a67d00" : "#4d5156";
  const r = sucata.raio;

  ctx.fillStyle = corPeca;
  ctx.strokeStyle = corBorda;
  ctx.lineWidth = 2;

  if (sucata.forma === "engrenagem" || dourada) {
    // dentes
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.fillRect(r - 2, -2.5, 5, 5);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // porca sextavada
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // furo no meio
  ctx.fillStyle = "#2a2723";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function desenharTextos() {
  ctx.font = "bold 18px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  for (const t of jogo.textos) {
    ctx.globalAlpha = Math.min(1, t.vida * 2);
    ctx.fillStyle = "#000";
    ctx.fillText(t.texto, t.x + 1, t.y + 1);
    ctx.fillStyle = t.cor;
    ctx.fillText(t.texto, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// ---------- Desenho: quadro completo ----------
function desenhar() {
  ctx.save();
  if (jogo.tremor > 0) {
    ctx.fillStyle = "#2a2520"; // cobre as bordas que o tremor deixaria vazias
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    ctx.translate(aleatorio(-5, 5), aleatorio(-5, 5));
  }
  ctx.drawImage(fundo, 0, 0);
  jogo.sucatas.forEach(desenharSucata);
  jogo.adversarios.forEach((adv) => desenharCarro(adv, adv.cor, true));

  if (jogo.jogador) {
    let piscando = false;
    piscando = jogo.invencivel > 0 && Math.floor(jogo.invencivel * 10) % 2 === 0;
    if (!piscando) {
      desenharCarro(jogo.jogador, "#f2b705", false);
    }
  }
  desenharParticulas();
  desenharTextos();
  ctx.restore();
  desenharFlash(); // fora do tremor, para cobrir a tela inteira
}

// ---------- Laço do jogo ----------
function atualizar(dt) {
  moverJogador(dt);
  atualizarSucatas(dt);
  moverAdversarios(dt);
  jogo.invencivel = Math.max(0, jogo.invencivel - dt);
  jogo.tremor = Math.max(0, jogo.tremor - dt);
  jogo.flash = Math.max(0, jogo.flash - dt);
  verificarColisoes();
  atualizarParticulas(dt);
  atualizarTextos(dt);
  if (jogo.estado === "jogando") {
    atualizarTempo(dt);
  }
  atualizarPlacar();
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

  jogo.pontos = 0;
  jogo.textos = [];
  jogo.sucatas = [];
  for (let i = 0; i < QUANTIDADE_SUCATAS; i++) {
    jogo.sucatas.push(criarSucata("comum"));
  }
  jogo.proximaDourada = INTERVALO_DOURADA;

  jogo.vida = VIDA_MAXIMA;
  jogo.invencivel = 0;
  jogo.tremor = 0;
  jogo.flash = 0;
  jogo.particulas = [];
  jogo.coletadas = 0;
  jogo.douradas = 0;
  jogo.batidas = 0;
  jogo.adversarios = [];
  for (let i = 0; i < ADVERSARIOS_INICIAIS; i++) {
    jogo.adversarios.push(criarAdversario());
  }
  jogo.proximoAdversario = INTERVALO_ADVERSARIO;

  jogo.tempoRestante = DURACAO_PARTIDA;
  esconder(telaPausa);

  soltarTodasAsTeclas();
  botaoJogar.blur();      // tira o foco do botão para o Espaço/Enter não reiniciar
  botaoReiniciar.blur();
  esconder(telaInicio);
  esconder(telaFim);
  atualizarPlacar();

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
  if (jogo.estado === "jogando") {
    alternarPausa(); // pausa sozinho se você trocar de aba ou janela
  }
});

// Desenha a arena vazia atrás da tela inicial
elRecorde.textContent = jogo.recorde;
desenhar();
