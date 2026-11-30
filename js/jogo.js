// =========================================================
// Fúria de Aço: Ferro-Velho
// Etapa 1: telas do jogo e eventos dos botões
// =========================================================

// ---------- Elementos da página ----------
// Guardamos as referências uma vez só, em vez de procurar
// no documento toda vez que precisarmos delas.
const telaInicio = document.getElementById("tela-inicio");
const telaFim = document.getElementById("tela-fim");
const botaoJogar = document.getElementById("botao-jogar");
const botaoReiniciar = document.getElementById("botao-reiniciar");

// ---------- Funções auxiliares de tela ----------
// A classe "escondida" (definida no CSS) aplica display: none.
function mostrar(elemento) {
  elemento.classList.remove("escondida");
}

function esconder(elemento) {
  elemento.classList.add("escondida");
}

// ---------- Início da partida ----------
// Por enquanto só tira as telas da frente da arena.
// Nas próximas etapas esta função vai preparar o estado
// da partida e ligar o laço do jogo.
function iniciarPartida() {
  esconder(telaInicio);
  esconder(telaFim);
}

// ---------- Eventos ----------
botaoJogar.addEventListener("click", iniciarPartida);
botaoReiniciar.addEventListener("click", iniciarPartida);
