// js/auth.js
// Autenticação simples baseada em sessão: login, logout e restauração de sessão ao
// carregar a aplicação.

import { STORAGE_KEYS, readStorage, saveStorage, removeStorage, getStorageModeLabel } from "./storage.js";
import { appState } from "./state.js";
import { elements } from "./dom.js";
import { showLogin, showSystem } from "./dom.js";

export async function hydrateSession() {
    const session = await readStorage(STORAGE_KEYS.session, null);
    if (session && session.user) {
        showSystem();
    } else {
        showLogin();
    }
}


export async function handleLogin(event) {
    event.preventDefault();

    const user = elements.loginUser.value.trim();
    const password = elements.loginPassword.value.trim();

    // ATENÇÃO: checagem temporária só para teste interno (usuário "admin" / senha "1234").
    // Isso NÃO é autenticação real — qualquer pessoa com esse usuário/senha entra, e a senha
    // fica visível aqui no código-fonte. Antes de sair do ambiente de testes, isso precisa
    // ser substituído pelo login real via Supabase Auth (já planejado na migração).
    if (user !== "admin" || password !== "1234") {
        elements.loginMessage.textContent = "Usuário ou senha inválidos.";
        return;
    }

    await saveStorage(STORAGE_KEYS.session, {
        user,
        loggedAt: new Date().toISOString()
    });

    elements.loginMessage.textContent = "";
    elements.loginForm.reset();
    showSystem();
}


export async function handleLogout() {
    await removeStorage(STORAGE_KEYS.session);
    showLogin();
}


// Popula a aba Configuração com a sessão atual e um resumo do armazenamento local.
export async function renderSettingsInfo() {
    const session = await readStorage(STORAGE_KEYS.session, null);

    if (elements.settingsSessionUser) {
        elements.settingsSessionUser.textContent = session?.user || "—";
    }
    if (elements.settingsSessionTime) {
        elements.settingsSessionTime.textContent = session?.loggedAt
            ? new Date(session.loggedAt).toLocaleString("pt-BR")
            : "—";
    }
    if (elements.settingsStorageMode) {
        elements.settingsStorageMode.textContent = getStorageModeLabel();
    }
    if (elements.settingsRecordCount) {
        const total = appState.clients.length + appState.documents.length + appState.finance.length
            + appState.events.length + appState.tasks.length + appState.installments.length;
        elements.settingsRecordCount.textContent = `${total} registro(s)`;
    }
}
