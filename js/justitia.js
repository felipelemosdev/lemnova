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
    thinking: { once: false },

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

// Timer e estado do widget flutuante — guardados fora das funções pra poder
// cancelar/reiniciar a contagem e saber se ela está visível agora ou não.
let floatHideTimer = null;
let floatVisible = false;

/**
 * Pega o botão de chamar a Justitia automaticamente (pela classe que já
 * existe no HTML). Não precisa ser passado como parâmetro em nenhuma
 * chamada existente — só usado internamente pra sincronizar o "sumiço"
 * dele com o aparecimento dela.
 */
function getJustitiaCallButton() {
    return document.querySelector(".justitia-call-button");
}

/**
 * Mede a altura atual do rodapé (footer.footer) e guarda numa CSS custom
 * property (--justitia-floor) pra .justitia--float poder encostar os pés
 * nele via CSS (ver justitia.css). Roda no carregamento e de novo em cada
 * resize, porque a altura do footer pode mudar (quebra de linha em telas
 * menores, por exemplo).
 */
function updateJustitiaFloorOffset() {
    const footer = document.querySelector(".footer");
    const height = footer ? footer.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty("--justitia-floor", `${height}px`);
}

if (typeof window !== "undefined") {
    window.addEventListener("resize", updateJustitiaFloorOffset);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", updateJustitiaFloorOffset);
    } else {
        updateJustitiaFloorOffset();
    }
}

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
    floatVisible = true;
    playJustitiaAnimation(element, "appear");
    getJustitiaCallButton()?.classList.add("is-morphed");

    floatHideTimer = setTimeout(() => {
        hideJustitiaFloating(element);
    }, duration);
}

/**
 * Esconde a Justitia flutuante imediatamente (cancela a contagem automática).
 * @param {HTMLElement} element - o <img class="justitia--float">
 */
export function hideJustitiaFloating(element) {
    if (!element) return;

    clearTimeout(floatHideTimer);
    floatVisible = false;
    playJustitiaAnimation(element, "disappear");
    getJustitiaCallButton()?.classList.remove("is-morphed");
}

/**
 * Alterna a Justitia flutuante: se estiver visível, esconde na hora;
 * se estiver escondida, chama ela (mesmo comportamento de showJustitiaFloating).
 * Usada pelo botão "chamar Justitia".
 *
 * @param {HTMLElement} element - o <img class="justitia--float">
 * @param {number} [duration] - tempo visível em milissegundos (padrão 10000)
 */
export function toggleJustitiaFloating(element, duration = 10000) {
    if (floatVisible) {
        hideJustitiaFloating(element);
    } else {
        showJustitiaFloating(element, duration);
    }
}