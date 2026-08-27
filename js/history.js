// js/history.js
// Log de atividades por cliente: registra quem criou/editou/removeu cada tipo de
// registro vinculado a um cliente (cadastro, tarefas, compromissos, financeiro,
// documentos, contratos) e expõe a leitura usada na aba "Histórico" do cliente.

import { appState } from "./state.js";
import { STORAGE_KEYS, saveStorage, readStorage } from "./storage.js";
import { createId } from "./utils.js";

// Registra um evento no histórico de um cliente.
// type: identifica a origem (ex.: "client", "task", "event", "finance", "document", "contract")
// title/description: texto exibido na timeline.
export async function logHistory(clientId, { type, title, description = "" }) {
    if (!clientId) return; // sem cliente vinculado, não há timeline para registrar

    const session = await readStorage(STORAGE_KEYS.session, null);
    const actor = session?.user || "Sistema";

    appState.history.unshift({
        id: createId(),
        clientId,
        type,
        title,
        description,
        actor,
        createdAt: new Date().toISOString()
    });

    // Evita que o log cresça sem limite: mantém os 500 eventos mais recentes.
    if (appState.history.length > 500) {
        appState.history = appState.history.slice(0, 500);
    }

    await saveStorage(STORAGE_KEYS.history, appState.history);
}

// Retorna o histórico de um cliente específico, mais recente primeiro.
export function getClientHistory(clientId) {
    return appState.history
        .filter((item) => item.clientId === clientId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
