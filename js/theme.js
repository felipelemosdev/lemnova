// js/theme.js
// Tema claro/escuro do sistema. Guarda a preferência direto no localStorage
// (chave simples, não precisa passar pelo IndexedDB de storage.js) e aplica
// via atributo data-theme no <html>, que css/theme-dark.css usa para
// sobrescrever as variáveis de cor. Ver também o script inline no <head> do
// index.html, que aplica essa mesma preferência antes da primeira pintura da
// página (evita o "flash" de tema claro antes do JS carregar).

const THEME_STORAGE_KEY = "juresone.theme";

export function getStoredTheme() {
    try {
        return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
    } catch (error) {
        return "light";
    }
}

function applyTheme(theme) {
    if (theme === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
    } else {
        document.documentElement.removeAttribute("data-theme");
    }
}

function updateThemeToggleUI(theme) {
    const toggle = document.getElementById("themeToggleSwitch");
    if (toggle) {
        toggle.checked = theme === "dark";
    }
}

export function setTheme(theme) {
    const normalized = theme === "dark" ? "dark" : "light";
    applyTheme(normalized);
    updateThemeToggleUI(normalized);

    try {
        localStorage.setItem(THEME_STORAGE_KEY, normalized);
    } catch (error) {
        // localStorage indisponível (ex.: modo privado) — o tema funciona
        // normalmente na sessão atual, só não fica salvo pra próxima visita.
        console.warn("Não foi possível salvar a preferência de tema.", error);
    }
}

export function toggleTheme() {
    setTheme(getStoredTheme() === "dark" ? "light" : "dark");
}

// Chamada no boot da aplicação: reaplica o tema salvo (o script inline do
// <head> já evitou o flash, isso aqui só sincroniza o estado do interruptor
// na tela de Configurações) e liga o listener do interruptor.
export function initTheme() {
    updateThemeToggleUI(getStoredTheme());

    const toggle = document.getElementById("themeToggleSwitch");
    if (toggle) {
        toggle.addEventListener("change", toggleTheme);
    }
}
