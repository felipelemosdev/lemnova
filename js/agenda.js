// js/agenda.js
// Módulo de Agenda/Eventos: cadastro e edição de compromissos, listagem com busca,
// exclusão e ordenação cronológica (getSortedEvents, também usada pelo dashboard).

import { appState, findClient } from "./state.js";
import { elements } from "./dom.js";
import { createId, todayISO, formatDate, escapeHTML } from "./utils.js";
import { STORAGE_KEYS, saveStorage } from "./storage.js";
import { buildPrintDocument } from "./print.js";
import { logHistory } from "./history.js";
import { renderAll } from "./main.js";

export async function handleEventSubmit(event) {
    event.preventDefault();

    const isEditing = Boolean(appState.editingEventId);
    const payload = {
        type: elements.eventType.value,
        date: elements.eventDate.value,
        time: elements.eventTime.value,
        clientId: elements.eventClient.value,
        alert: elements.eventAlert.value,
        notes: elements.eventNotes.value.trim(),
    };

    if (appState.editingEventId) {
        appState.events = appState.events.map((eventItem) => (
            eventItem.id === appState.editingEventId
                ? { ...eventItem, ...payload, updatedAt: new Date().toISOString() }
                : eventItem
        ));
    } else {
        appState.events.unshift({
            id: createId(),
            ...payload,
            done: false,
            createdAt: new Date().toISOString()
        });
    }

    await saveStorage(STORAGE_KEYS.events, appState.events);
    await logHistory(payload.clientId, {
        type: "event",
        title: isEditing ? "Compromisso atualizado" : "Compromisso agendado",
        description: payload.notes || (payload.date ? `Compromisso em ${formatDate(payload.date)}.` : "")
    });
    resetEventForm();
    closeEventFormModal();
    renderAll();
}


export function openEventFormModal() {
    elements.eventFormOverlay.classList.remove("hidden");
    elements.eventType.focus();
}


export function closeEventFormModal() {
    elements.eventFormOverlay.classList.add("hidden");
    resetEventForm();
}


export function handleEventFormOverlayClick(event) {
    if (event.target === elements.eventFormOverlay) {
        closeEventFormModal();
    }
}


export function resetEventForm() {
    appState.editingEventId = null;
    elements.eventForm.reset();
    elements.eventDate.value = todayISO();
    elements.eventTime.value = "09:00";
    elements.eventAlert.value = "No horário";
    elements.cancelEventEdit.classList.add("hidden");
    elements.saveEventButton.textContent = "Salvar evento";
    const titleEl = document.getElementById("agendaFormTitle");
    if (titleEl) titleEl.textContent = "Novo evento";
}


export function renderEvents() {
    const searchTerm = elements.eventSearch.value.trim().toLowerCase();
    const filteredEvents = getSortedEvents().filter((eventItem) => {
        const client = findClient(eventItem.clientId);
        const content = [
            eventItem.type,
            eventItem.date,
            eventItem.time,
            eventItem.alert,
            eventItem.notes,
            eventItem.createdAt ? formatDate(eventItem.createdAt.slice(0, 10)) : "",
            client ? client.name : ""
        ].join(" ").toLowerCase();

        return content.includes(searchTerm);
    });

    const today = todayISO();
    const monthEnd = getCurrentMonthEndISO();

    const groups = {
        overdue: filteredEvents.filter((eventItem) => eventItem.date < today),
        today: filteredEvents.filter((eventItem) => eventItem.date === today),
        // "Restante do mês": depois de hoje, até o último dia do mês corrente.
        // Eventos além do mês atual não aparecem em nenhuma das 3 categorias.
        month: filteredEvents.filter((eventItem) => eventItem.date > today && eventItem.date <= monthEnd)
    };

    renderEventCategory(groups.overdue, elements.eventListOverdue, elements.eventCountOverdue, "Nenhum evento atrasado.");
    renderEventCategory(groups.today, elements.eventListToday, elements.eventCountToday, "Nenhum evento para hoje.");
    renderEventCategory(groups.month, elements.eventListMonth, elements.eventCountMonth, "Nenhum outro evento este mês.");
}


// Último dia (ISO) do mês corrente, usado como limite da categoria "Restante do mês".
function getCurrentMonthEndISO() {
    const [year, month] = todayISO().split("-").map(Number);
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
}


function renderEventCategory(eventsInGroup, listElement, countElement, emptyMessage) {
    if (countElement) {
        countElement.textContent = String(eventsInGroup.length);
    }

    listElement.innerHTML = "";

    if (!eventsInGroup.length) {
        listElement.innerHTML = `<p class="agenda-category-empty">${escapeHTML(emptyMessage)}</p>`;
        return;
    }

    eventsInGroup.forEach((eventItem) => {
        listElement.appendChild(
            appState.eventViewMode === "cards" ? createEventCard(eventItem) : createEventListItem(eventItem)
        );
    });
}


function createEventListItem(eventItem) {
    const client = findClient(eventItem.clientId);
    const item = document.createElement("article");
    item.className = "compact-item event-item";
    item.innerHTML = `
        <div>
            <strong>${escapeHTML(eventItem.type)}</strong>
            <span>${formatDate(eventItem.date)} às ${escapeHTML(eventItem.time)}</span>
            <span>Cliente: ${client ? escapeHTML(client.name) : "Sem cliente vinculado"}</span>
            ${eventItem.notes ? `<small>Obs: ${escapeHTML(eventItem.notes)}</small>` : ""}
        </div>
        <div class="event-actions">
            <span class="status-pill">${escapeHTML(eventItem.alert)}</span>
            <button class="action-button complete" type="button" data-action="complete-event" data-id="${eventItem.id}">✓ CONCLUÍDO</button>
            <button class="action-button" type="button" data-action="edit-event" data-id="${eventItem.id}">Editar</button>
            <button class="action-button danger" type="button" data-action="delete-event" data-id="${eventItem.id}">Excluir</button>
        </div>
    `;
    return item;
}


function createEventCard(eventItem) {
    const client = findClient(eventItem.clientId);
    const card = document.createElement("article");
    card.className = "agenda-event-card";
    card.innerHTML = `
        <strong>${escapeHTML(eventItem.type)}</strong>
        <span class="agenda-event-client">Cliente: ${client ? escapeHTML(client.name) : "Sem cliente vinculado"}</span>
        ${eventItem.notes ? `<span class="agenda-event-notes">${escapeHTML(eventItem.notes)}</span>` : ""}
        <div class="agenda-event-card-meta">
            <span class="status-pill">${escapeHTML(eventItem.alert)}</span>
            <span class="agenda-event-card-date">${formatDate(eventItem.date)} às ${escapeHTML(eventItem.time)}</span>
        </div>
        <div class="agenda-event-card-actions">
            <button class="action-button complete" type="button" data-action="complete-event" data-id="${eventItem.id}">✓ Concluído</button>
            <button class="action-button" type="button" data-action="edit-event" data-id="${eventItem.id}">Editar</button>
            <button class="action-button danger" type="button" data-action="delete-event" data-id="${eventItem.id}">Excluir</button>
        </div>
    `;
    return card;
}


export function setEventViewMode(mode) {
    appState.eventViewMode = mode === "cards" ? "cards" : "list";

    if (elements.eventViewList) {
        elements.eventViewList.classList.toggle("active", appState.eventViewMode === "list");
    }
    if (elements.eventViewCards) {
        elements.eventViewCards.classList.toggle("active", appState.eventViewMode === "cards");
    }

    renderEvents();
}


export function handleEventListClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }

    const eventId = button.dataset.id;

    if (button.dataset.action === "edit-event") {
        fillEventForm(eventId);
    }

    if (button.dataset.action === "delete-event") {
        deleteEvent(eventId);
    }

    if (button.dataset.action === "complete-event") {
        completeEvent(eventId);
    }
}


export async function completeEvent(eventId) {
    appState.events = appState.events.map((item) => (
        item.id === eventId ? { ...item, done: true, completedAt: new Date().toISOString() } : item
    ));

    if (appState.editingEventId === eventId) {
        closeEventFormModal();
    }

    await saveStorage(STORAGE_KEYS.events, appState.events);
    renderAll();
}


export function fillEventForm(eventId) {
    const eventItem = appState.events.find((item) => item.id === eventId);
    if (!eventItem) {
        return;
    }

    appState.editingEventId = eventId;
    elements.eventType.value = eventItem.type || "Avaliação social";
    elements.eventDate.value = eventItem.date || todayISO();
    elements.eventTime.value = eventItem.time || "09:00";
    elements.eventClient.value = eventItem.clientId || "";
    elements.eventAlert.value = eventItem.alert || "No horário";
    elements.eventNotes.value = eventItem.notes || "";
    elements.cancelEventEdit.classList.remove("hidden");
    elements.saveEventButton.textContent = "Alterar evento";
    const titleEl = document.getElementById("agendaFormTitle");
    if (titleEl) titleEl.textContent = "Editar evento";
    elements.eventFormOverlay.classList.remove("hidden");
    elements.eventType.focus();
}


export async function deleteEvent(eventId) {
    const eventItem = appState.events.find((item) => item.id === eventId);
    const description = eventItem ? `${eventItem.type} de ${formatDate(eventItem.date)}` : "este evento";

    if (!window.confirm(`Deseja excluir ${description}?`)) {
        return;
    }

    appState.events = appState.events.filter((item) => item.id !== eventId);
    if (appState.editingEventId === eventId) {
        closeEventFormModal();
    }
    await saveStorage(STORAGE_KEYS.events, appState.events);
    renderAll();
}


export function getSortedEvents({ includeDone = false } = {}) {
    const source = includeDone ? appState.events : appState.events.filter((eventItem) => !eventItem.done);
    return [...source].sort((first, second) => (
        `${first.date || ""}T${first.time || "00:00"}`.localeCompare(`${second.date || ""}T${second.time || "00:00"}`)
    ));
}


export function printCompletedEventsReport() {
    const completedEvents = getSortedEvents({ includeDone: true })
        .filter((eventItem) => eventItem.done)
        .reverse();

    let body;
    if (!completedEvents.length) {
        body = '<p style="color:#667085">Nenhum evento concluído até o momento.</p>';
    } else {
        const rows = completedEvents.map((eventItem) => {
            const client = findClient(eventItem.clientId);
            return `
                <tr>
                    <td>${escapeHTML(eventItem.type)}</td>
                    <td>${client ? escapeHTML(client.name) : "-"}</td>
                    <td>${formatDate(eventItem.date)} às ${escapeHTML(eventItem.time || "-")}</td>
                    <td>${eventItem.completedAt ? new Date(eventItem.completedAt).toLocaleString("pt-BR") : "-"}</td>
                    <td>${escapeHTML(eventItem.notes || "-")}</td>
                </tr>
            `;
        }).join("");

        body = `
            <table>
                <thead>
                    <tr><th>Tipo</th><th>Cliente</th><th>Data/Hora do evento</th><th>Concluído em</th><th>Obs.</th></tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    }

    const win = window.open("", "_blank");
    win.document.write(buildPrintDocument("Relatório de eventos concluídos", `${completedEvents.length} evento(s) concluído(s)`, body));
    win.document.close();
    win.focus();
    win.print();
}
