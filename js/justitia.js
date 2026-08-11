// js/justitia.js
// ============================================================================
// SISTEMA DE ANIMAÇÕES DA JUSTITIA (mascote/IA do sistema)
// ============================================================================
// Não cria nem remove elementos do DOM — trabalha em cima do <img> que já
// existe no HTML de cada tela (ex: <img class="login-figure"> no login,
// ou o que já existir/for criado no chat). Só troca o atributo data-anim.
//
// Para adicionar uma das ~50 animações futuras:
//   1) Escreva o CSS dela em css/justitia.css (ver instruções lá).
//   2) Registre o nome aqui embaixo em JUSTITIA_ANIMATIONS.
//   3) Chame playJustitiaAnimation(elemento, "nome-da-animacao").
// Nenhum HTML precisa mudar.
// ============================================================================

// Registro central de animações disponíveis.
// - once: true  -> a animação toca uma vez e volta sozinha pro "returnTo"
// - once: false -> a animação fica em loop até alguém trocar
export const JUSTITIA_ANIMATIONS = {
    idle: { once: false },
    intro: { once: true, returnTo: "glow" },
    glow: { once: false },
    appear: { once: false },
    disappear: { once: false },

    // Novas animações entram aqui, ex:
    // wave: { once: true, returnTo: "idle" },
    // thinking: { once: false },
};

/**
 * Troca a animação de um elemento da Justitia já existente no HTML.
 * Se a animação for "once" (once: true no registro), ela volta sozinha
 * para a animação de "returnTo" (ou "idle") assim que terminar.
 *
 * @param {HTMLElement} element - o <img> (ou outro elemento) já presente no DOM
 * @param {string} name - nome registrado em JUSTITIA_ANIMATIONS
 */
export function playJustitiaAnimation(element, name) {
    if (!element) return;

    const config = JUSTITIA_ANIMATIONS[name];
    if (!config) {
        console.warn(`justitia.js: animação "${name}" não está registrada em JUSTITIA_ANIMATIONS.`);
        return;
    }

    element.dataset.anim = name;

    if (config.once) {
        const handleEnd = () => {
            element.removeEventListener("animationend", handleEnd);
            playJustitiaAnimation(element, config.returnTo || "idle");
        };
        element.addEventListener("animationend", handleEnd);
    }
}

// Timer do widget flutuante — guardado fora da função pra poder cancelar
// e reiniciar a contagem toda vez que ela for chamada de novo antes de sumir.
let floatHideTimer = null;

/**
 * Mostra a Justitia flutuante por um tempo (padrão 10s) e some sozinha depois.
 * Chamar de novo enquanto ela ainda está visível reinicia a contagem dos 10s.
 * Usada tanto na troca de telas quanto no botão "chamar Justitia".
 *
 * @param {HTMLElement} element - o <img class="justitia--float">
 * @param {number} [duration] - tempo visível em milissegundos (padrão 10000)
 */
export function showJustitiaFloating(element, duration = 10000) {
    if (!element) return;

    clearTimeout(floatHideTimer);
    playJustitiaAnimation(element, "appear");

    floatHideTimer = setTimeout(() => {
        playJustitiaAnimation(element, "disappear");
    }, duration);
}
