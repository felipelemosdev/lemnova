import {
    STORAGE_KEYS,
    initializeDatabase,
    migrateLegacyStorage,
    readStorage,
    saveStorage
} from "./storage.js";
import { appState, persistAll } from "./state.js";
import {
    elements,
    cacheElements,
    setActiveView,
    showLogin,
    showSystem,
    toggleMobileMenu,
    toggleSidebarCollapse,
    toggleNotifPanel,
    closeNotifPanel,
    handleOutsideNotifClick,
    toggleMessagesPanel,
    closeMessagesPanel,
    handleOutsideMessagesClick,
    closeConfirmModal
} from "./dom.js";
import { createId, todayISO } from "./utils.js";

import { hydrateSession, handleLogin, handleLogout, renderSettingsInfo } from "./auth.js";
import { playJustitiaAnimation, toggleJustitiaFloating } from "./justitia.js";
import { initTheme } from "./theme.js";

import {
    handleClientSubmit,
    handleClientTableClick,
    setClientViewMode,
    resetClientForm,
    showClientMode,
    handleCpfInput,
    validateClientCpf,
    handleCepInput,
    lookupCep,
    confirmClientDelete,
    renderClients,
    renderClientSelects,
    handlePhotoPreview
} from "./clients.js";

import {
    handleDocumentSubmit,
    handleDocumentListClick,
    closeDocumentPreview,
    handlePreviewOverlayClick,
    renderDocuments
} from "./documents.js";

import {
    handleFinanceSubmit,
    handleFinanceTableClick,
    renderFinance,
    printFinanceReport,
    updateFinanceCategoryOptions,
    updateFinanceStatusOptions,
    showFinanceTab,
    handleReceivablesTableClick,
    handlePayablesTableClick,
    renderReceivables,
    renderPayables,
    printReceivablesReport,
    printPayablesReport,
    printCashflowReport
} from "./finance.js";
import { backfillInstallmentFinanceEntries } from "./installments.js";

import {
    handleEventSubmit,
    resetEventForm,
    handleEventListClick,
    renderEvents,
    setEventViewMode,
    openEventFormModal,
    closeEventFormModal,
    handleEventFormOverlayClick,
    printCompletedEventsReport
} from "./agenda.js";

import {
    handleTaskSubmit,
    handleTaskListClick,
    renderTasks,
    closeTaskReply,
    saveTaskReply,
    printTaskReply,
    completeTaskFromReply,
    printTasksReport,
    renderMessagesCenter,
    handleMessagesListClick
} from "./tasks.js";

import {
    renderSummary,
    renderCalendarWidget,
    renderDate,
    startClock,
    renderDashboardEvents,
    handleNotifListClick,
    closeNotificationDetail,
    completeNotificationTask,
    completeNotificationInstallment,
    handleNotifDetailOverlayClick
} from "./dashboard.js";

import {
    renderContractsSection,
    handleContractsTableClick,
    handleRpvTableClick,
    openInstallmentModal,
    closeInstallmentModal,
    handleInstallmentModalOverlayClick,
    handleInstallmentModalSave,
    printContractsReport
} from "./installments.js";

import { printSection } from "./print.js";
import { closeContractModal, generateAndPrintContract, refreshContractModalWarning, handleContractTemplateChange } from "./contract.js";

// Módulo autocontido: só liga seus próprios listeners (busca de processo pelo número CNJ).
import "./cnj.js";

document.addEventListener("DOMContentLoaded", async () => {
    cacheElements();
    bindEvents();
    initTheme();
    await initializeDatabase();
    await migrateLegacyStorage();
    await loadState();
    await backfillInstallmentFinanceEntries();
    await seedInitialData();
    await hydrateSession();

    playJustitiaAnimation(document.querySelector(".login-figure"), "intro");

    showClientMode("list");
    renderAll();
    startClock();
});

function bindEvents() {
    elements.loginForm.addEventListener("submit", handleLogin);
    elements.logoutButton.addEventListener("click", handleLogout);
    if (elements.justitiaCallButton) {
        elements.justitiaCallButton.addEventListener("click", () => toggleJustitiaFloating(elements.justitiaFloat));
    }
    elements.cancelDeleteButton.addEventListener("click", closeConfirmModal);
    elements.confirmDeleteButton.addEventListener("click", confirmClientDelete);
    elements.mobileMenuButton.addEventListener("click", toggleMobileMenu);
    if (elements.sidebarToggle) {
        elements.sidebarToggle.addEventListener("click", toggleSidebarCollapse);
    }
    if (elements.notifButton) {
        elements.notifButton.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleNotifPanel();
        });
        document.addEventListener("click", handleOutsideNotifClick);
    }
    if (elements.notifList) {
        elements.notifList.addEventListener("click", handleNotifListClick);
    }
    if (elements.messagesButton) {
        elements.messagesButton.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleMessagesPanel();
        });
        document.addEventListener("click", handleOutsideMessagesClick);
    }
    if (elements.messagesList) {
        elements.messagesList.addEventListener("click", (event) => {
            handleMessagesListClick(event);
            closeMessagesPanel();
        });
    }
    if (elements.notifDetailCloseButton) {
        elements.notifDetailCloseButton.addEventListener("click", closeNotificationDetail);
    }
    if (elements.notifDetailCompleteButton) {
        elements.notifDetailCompleteButton.addEventListener("click", completeNotificationTask);
    }
    if (elements.notifDetailConfirmReceiptButton) {
        elements.notifDetailConfirmReceiptButton.addEventListener("click", completeNotificationInstallment);
    }
    if (elements.notifDetailOverlay) {
        elements.notifDetailOverlay.addEventListener("click", handleNotifDetailOverlayClick);
    }
    if (elements.printTasksReportButton) {
        elements.printTasksReportButton.addEventListener("click", printTasksReport);
    }
    if (elements.contractCancelButton) {
        elements.contractCancelButton.addEventListener("click", closeContractModal);
    }
    if (elements.contractTemplateSelect) {
        elements.contractTemplateSelect.addEventListener("change", handleContractTemplateChange);
    }
    if (elements.contractHonorariosSelect) {
        elements.contractHonorariosSelect.addEventListener("change", refreshContractModalWarning);
    }
    if (elements.contractGenerateButton) {
        elements.contractGenerateButton.addEventListener("click", generateAndPrintContract);
    }
    if (elements.contractOverlay) {
        elements.contractOverlay.addEventListener("click", (event) => {
            if (event.target === elements.contractOverlay) closeContractModal();
        });
    }
    if (elements.topbarPrintButton) {
        elements.topbarPrintButton.addEventListener("click", handleTopbarPrint);
    }
    elements.clientForm.addEventListener("submit", handleClientSubmit);
    elements.cancelClientEdit.addEventListener("click", resetClientForm);
    elements.showClientRegister.addEventListener("click", () => showClientMode("register"));
    elements.showClientList.addEventListener("click", () => showClientMode("list"));
    elements.clientPhoto.addEventListener("change", handlePhotoPreview);
    elements.clientDocument.addEventListener("input", handleCpfInput);
    elements.clientDocument.addEventListener("blur", validateClientCpf);
    elements.clientCep.addEventListener("input", handleCepInput);
    elements.clientCep.addEventListener("blur", lookupCep);
    elements.clientState.addEventListener("input", () => {
        elements.clientState.value = elements.clientState.value.toUpperCase();
    });
    elements.clientSearch.addEventListener("input", renderClients);
    if (elements.clientBenefitFilter) {
        elements.clientBenefitFilter.addEventListener("change", renderClients);
    }
    elements.clientSortOrder.addEventListener("change", renderClients);
    elements.clientTableBody.addEventListener("click", handleClientTableClick);
    if (elements.clientViewCards) {
        elements.clientViewCards.addEventListener("click", () => setClientViewMode("cards"));
    }
    if (elements.clientViewList) {
        elements.clientViewList.addEventListener("click", () => setClientViewMode("list"));
    }
    elements.dashAddEventButton.addEventListener("click", () => {
        resetEventForm();
        setActiveView("agenda");
        elements.sidebar.classList.remove("open");
        openEventFormModal();
    });
    elements.eventForm.addEventListener("submit", handleEventSubmit);
    elements.cancelEventEdit.addEventListener("click", resetEventForm);
    if (elements.openEventFormButton) {
        elements.openEventFormButton.addEventListener("click", () => {
            resetEventForm();
            openEventFormModal();
        });
    }
    if (elements.closeEventFormButton) {
        elements.closeEventFormButton.addEventListener("click", closeEventFormModal);
    }
    if (elements.eventFormOverlay) {
        elements.eventFormOverlay.addEventListener("click", handleEventFormOverlayClick);
    }
    elements.eventSearch.addEventListener("input", renderEvents);
    elements.eventBoard.addEventListener("click", handleEventListClick);
    if (elements.eventViewList) {
        elements.eventViewList.addEventListener("click", () => setEventViewMode("list"));
    }
    if (elements.eventViewCards) {
        elements.eventViewCards.addEventListener("click", () => setEventViewMode("cards"));
    }
    if (elements.printCompletedEventsButton) {
        elements.printCompletedEventsButton.addEventListener("click", printCompletedEventsReport);
    }
    elements.documentForm.addEventListener("submit", handleDocumentSubmit);
    elements.documentList.addEventListener("click", handleDocumentListClick);
    elements.closeDocumentPreview.addEventListener("click", closeDocumentPreview);
    elements.documentPreviewOverlay.addEventListener("click", handlePreviewOverlayClick);
    elements.financeForm.addEventListener("submit", handleFinanceSubmit);
    elements.financeTableBody.addEventListener("click", handleFinanceTableClick);
    if (elements.financeSearch) {
        elements.financeSearch.addEventListener("input", renderFinance);
    }
    if (elements.financeMonthFilter) {
        elements.financeMonthFilter.addEventListener("change", renderFinance);
    }
    if (elements.printFinanceReportButton) {
        elements.printFinanceReportButton.addEventListener("click", printFinanceReport);
    }
    if (elements.financeType) {
        elements.financeType.addEventListener("change", () => {
            updateFinanceCategoryOptions();
            updateFinanceStatusOptions();
        });
    }
    if (elements.financeDate) {
        elements.financeDate.addEventListener("change", updateFinanceStatusOptions);
    }
    if (elements.financeTabMovements) {
        elements.financeTabMovements.addEventListener("click", () => showFinanceTab("movements"));
    }
    if (elements.financeTabReceivables) {
        elements.financeTabReceivables.addEventListener("click", () => showFinanceTab("receivables"));
    }
    if (elements.financeTabPayables) {
        elements.financeTabPayables.addEventListener("click", () => showFinanceTab("payables"));
    }
    if (elements.financeTabCashflow) {
        elements.financeTabCashflow.addEventListener("click", () => showFinanceTab("cashflow"));
    }
    if (elements.financeReceivablesTableBody) {
        elements.financeReceivablesTableBody.addEventListener("click", handleReceivablesTableClick);
    }
    if (elements.financeReceivablesMonthFilter) {
        elements.financeReceivablesMonthFilter.addEventListener("change", renderReceivables);
    }
    if (elements.financePayablesTableBody) {
        elements.financePayablesTableBody.addEventListener("click", handlePayablesTableClick);
    }
    if (elements.financePayablesMonthFilter) {
        elements.financePayablesMonthFilter.addEventListener("change", renderPayables);
    }
    if (elements.printReceivablesReportButton) {
        elements.printReceivablesReportButton.addEventListener("click", printReceivablesReport);
    }
    if (elements.printPayablesReportButton) {
        elements.printPayablesReportButton.addEventListener("click", printPayablesReport);
    }
    if (elements.printCashflowReportButton) {
        elements.printCashflowReportButton.addEventListener("click", printCashflowReport);
    }
    updateFinanceCategoryOptions();
    updateFinanceStatusOptions();
    if (elements.contractsFilter) {
        elements.contractsFilter.addEventListener("change", renderContractsSection);
    }
    if (elements.contractsSearch) {
        elements.contractsSearch.addEventListener("input", renderContractsSection);
    }
    if (elements.contractsMonthFilter) {
        elements.contractsMonthFilter.addEventListener("change", renderContractsSection);
    }
    if (elements.contractsTableBody) {
        elements.contractsTableBody.addEventListener("click", handleContractsTableClick);
    }
    if (elements.rpvTableBody) {
        elements.rpvTableBody.addEventListener("click", handleRpvTableClick);
    }
    if (elements.installmentAddButton) {
        elements.installmentAddButton.addEventListener("click", () => openInstallmentModal({ mode: "create" }));
    }
    if (elements.installmentModalCancelButton) {
        elements.installmentModalCancelButton.addEventListener("click", closeInstallmentModal);
    }
    if (elements.installmentModalSaveButton) {
        elements.installmentModalSaveButton.addEventListener("click", handleInstallmentModalSave);
    }
    if (elements.installmentModalOverlay) {
        elements.installmentModalOverlay.addEventListener("click", handleInstallmentModalOverlayClick);
    }
    if (elements.printContractsReportButton) {
        elements.printContractsReportButton.addEventListener("click", printContractsReport);
    }
    document.addEventListener("keydown", handleGlobalKeydown);
    elements.taskForm.addEventListener("submit", handleTaskSubmit);
    elements.taskList.addEventListener("click", handleTaskListClick);
    elements.replyPdf.addEventListener("change", () => {
        const file = elements.replyPdf.files[0];
        elements.replyPdfName.textContent = file ? file.name : "Anexar PDF";
    });
    if (elements.replyText) {
        elements.replyText.addEventListener("keydown", (event) => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                saveTaskReply();
            }
        });
    }

    elements.navLinks.forEach((link) => {
        link.addEventListener("click", () => {
            setActiveView(link.dataset.view);
            if (link.dataset.view === "settings") {
                renderSettingsInfo();
            }
            elements.sidebar.classList.remove("open");
        });
    });
    if (elements.settingsLogoutButton) {
        elements.settingsLogoutButton.addEventListener("click", handleLogout);
    }
}



async function loadState() {
    appState.clients = await readStorage(STORAGE_KEYS.clients, []);
    appState.documents = await readStorage(STORAGE_KEYS.documents, []);
    appState.finance = await readStorage(STORAGE_KEYS.finance, []);
    appState.events = await readStorage(STORAGE_KEYS.events, []);
    appState.tasks = await readStorage(STORAGE_KEYS.tasks, []);
    appState.installments = await readStorage(STORAGE_KEYS.installments, []);
    appState.history = await readStorage(STORAGE_KEYS.history, []);
}



async function seedInitialData() {
    const isInitialized = await readStorage(STORAGE_KEYS.initialized, false);
    const hasStoredData = appState.clients.length || appState.finance.length || appState.documents.length || appState.events.length;

    if (isInitialized) {
        return;
    }

    if (hasStoredData) {
        await saveStorage(STORAGE_KEYS.initialized, true);
        return;
    }

    appState.clients = [
        {
            id: createId(),
            name: "Mariana Azevedo",
            email: "mariana@empresa.com",
            phone: "(11) 98888-1200",
            inssPassword: "meuinss2026",
            document: "529.982.247-25",
            address: {
                cep: "01001-000",
                street: "Praça da Sé",
                number: "100",
                district: "Sé",
                city: "São Paulo",
                state: "SP",
                complement: "Conjunto 12"
            },
            area: "Empresarial",
            status: "Ativo",
            notes: "Contrato societário em revisão.",
            photoData: "",
            photoName: "",
            createdAt: new Date().toISOString()
        },
        {
            id: createId(),
            name: "Carlos Henrique",
            email: "carlos@email.com",
            phone: "(21) 97777-4500",
            inssPassword: "insscliente",
            document: "111.444.777-35",
            address: {
                cep: "20040-020",
                street: "Rua da Assembleia",
                number: "45",
                district: "Centro",
                city: "Rio de Janeiro",
                state: "RJ",
                complement: "Sala 902"
            },
            area: "Trabalhista",
            status: "Em análise",
            notes: "Aguardando documentos complementares.",
            photoData: "",
            photoName: "",
            createdAt: new Date().toISOString()
        }
    ];

    appState.finance = [
        {
            id: createId(),
            type: "Entrada",
            category: "Honorários iniciais",
            method: "PIX",
            status: "Recebido",
            amount: 4500,
            date: todayISO(),
            clientId: appState.clients[0].id,
            description: "Contrato mensal de consultoria"
        },
        {
            id: createId(),
            type: "Saída",
            category: "Custas judiciais/processuais",
            method: "Boleto",
            status: "Pago",
            amount: 680,
            date: todayISO(),
            clientId: "",
            description: "Custas processuais"
        }
    ];

    appState.events = [
        {
            id: createId(),
            type: "Avaliação social",
            date: todayISO(),
            time: "09:00",
            clientId: appState.clients[0].id,
            alert: "1 dia antes",
            notes: "Levar documentos pessoais e comprovante de residência.",
            createdAt: new Date().toISOString()
        }
    ];

    await persistAll();
    await saveStorage(STORAGE_KEYS.initialized, true);
}



export function renderAll() {
    renderDate();
    renderSummary();
    renderCalendarWidget();
    renderClients();
    renderClientSelects();
    renderDocuments();
    renderFinance();
    renderContractsSection();
    renderEvents();
    renderDashboardEvents();
    renderTasks();
    renderMessagesCenter();
}



const PRINT_TARGETS = {
    dashboard: { sectionId: "dashboardSection", title: "Dashboard" },
    clients: { sectionId: "registeredClientsPanel", title: "Clientes" },
    documents: { sectionId: "documentListPanel", title: "Processos" },
    finance: { sectionId: "financeSection", title: "Financeiro" },
    contracts: { sectionId: "contractsSection", title: "Contratos" },
    agenda: { sectionId: "agendaSection", title: "Agenda" },
    tasks: { sectionId: "taskListPanel", title: "Tarefas" }
};

function handleTopbarPrint() {
    if (appState.currentView === "tasks") {
        printTasksReport();
        return;
    }

    const target = PRINT_TARGETS[appState.currentView];
    if (!target) return;
    printSection(target.sectionId, target.title);
}



function handleGlobalKeydown(event) {
    if (event.key !== "Escape") {
        return;
    }

    closeConfirmModal();
    closeDocumentPreview();
    closeNotifPanel();
    closeMessagesPanel();
    closeNotificationDetail();
    closeContractModal();
    closeInstallmentModal();
}



// Algumas ações do HTML (botões do modal de resposta de tarefa e botões "Imprimir")
// usam atributos onclick="..." inline, então essas funções precisam ficar acessíveis
// globalmente em window — módulos ES não expõem suas funções no escopo global sozinhos.
window.closeTaskReply = closeTaskReply;
window.saveTaskReply = saveTaskReply;
window.printTaskReply = printTaskReply;
window.completeTaskFromReply = completeTaskFromReply;
window.printSection = printSection;
