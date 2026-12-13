
import { signOut, onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

import { auth } from "./firebase.js";
import { apiRequest } from "./api.js";

import {
    refreshUserRole,
    canEditEquipments,
    isAdmin,
    getRoleLabel
} from "./auth-role.js";

import {
    showIn,
    hideIn,
    createCell,
    createActionButton,
    renderMessageRow
} from "./utils.js";

// Elementos da página.
const btnNewServiceOrder = document.getElementById("btnNewServiceOrder");
const serviceOrdersTable = document.getElementById("serviceOrdersTable");
const searchInput = document.getElementById("searchInput");

const userInfo = document.getElementById("userInfo");
const roleBadge = document.getElementById("roleBadge");
const navUsers = document.getElementById("navUsers");
const logoutButton = document.getElementById("logoutButton");

const pageAlert = document.getElementById("pageAlert");

// Elementos do formulário.
const serviceOrderForm = document.getElementById("serviceOrderForm");
const equipmentId = document.getElementById("equipmentId");
const technicianId = document.getElementById("technicianId");
const serviceOrderDescription = document.getElementById("serviceOrderDescription");
const serviceOrderPriority = document.getElementById("serviceOrderPriority");
const serviceOrderDate = document.getElementById("serviceOrderDate");
const serviceOrderStatus = document.getElementById("serviceOrderStatus");

const formAlert = document.getElementById("formAlert");
const modalTitle = document.getElementById("serviceOrderModalTitle");
const btnSaveServiceOrder = document.getElementById("btnSaveServiceOrder");

// Elementos do modal de conclusão.
const concludeMessage = document.getElementById("concludeMessage");
const concludeAlert = document.getElementById("concludeAlert");
const btnConfirmConclude = document.getElementById("btnConfirmConclude");

// Elementos do modal de histórico.
const serviceOrderHistory = document.getElementById("serviceOrderHistory");
const historyAlert = document.getElementById("historyAlert");

// Instâncias dos modais Bootstrap.
const serviceOrderModal = new bootstrap.Modal(
    document.getElementById("serviceOrderModal")
);

const concludeModal = new bootstrap.Modal(
    document.getElementById("concludeModal")
);

const historyModal = new bootstrap.Modal(
    document.getElementById("historyModal")
);

// Dados da página.
let serviceOrders = [];
let equipments = [];
let technicians = [];

let editingId = null;
let concludingId = null;
let currentRole = "viewer";

// Exibe uma mensagem de sucesso.
function showSuccess(message) {
    if (!pageAlert) return;

    pageAlert.className = "alert alert-success";
    showIn(pageAlert, message);
}

// Trata erros de autenticação.
async function redirectIfUnauthorized(error) {
    if (error.status === 401) {
        await signOut(auth).catch(() => {});
        window.location.href = "../login.html";
        return true;
    }

    return false;
}

// Formata uma data para exibição.
function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("pt-BR", {
        timeZone: "UTC"
    });
}

// Converte uma data para o formato do input date.
function formatDateInput(value) {
    if (!value) return "";

    const date = new Date(value);

    if (isNaN(date.getTime())) return "";

    return date.toISOString().slice(0, 10);
}

// Retorna o nome do equipamento.
function getEquipmentName(id) {
    const equipment = equipments.find(item => item.id === id);

    return equipment ? equipment.name : "Equipamento não encontrado";
}

// Retorna o nome do técnico.
function getTechnicianName(id) {
    const technician = technicians.find(item => item.id === id);

    return technician ? technician.name : "Técnico não encontrado";
}

// Retorna a classe visual do status.
function getStatusClass(status) {
    const classes = {
        "Aberta": "text-bg-primary",
        "Em andamento": "text-bg-warning",
        "Concluída": "text-bg-success",
        "Cancelada": "text-bg-secondary"
    };

    return classes[status] || "text-bg-secondary";
}

// Renderiza a tabela de ordens de serviço.
function renderTable() {
    const search = searchInput.value.trim().toLocaleLowerCase("pt-BR");

    const filteredServiceOrders = serviceOrders.filter(serviceOrder => {
        return [
            getEquipmentName(serviceOrder.equipmentId),
            getTechnicianName(serviceOrder.technicianId),
            serviceOrder.description,
            serviceOrder.priority,
            serviceOrder.status,
            formatDate(serviceOrder.date)
        ].some(value =>
            String(value || "").toLocaleLowerCase("pt-BR").includes(search)
        );
    });

    if (filteredServiceOrders.length === 0) {
        renderMessageRow(
            serviceOrdersTable,
            serviceOrders.length === 0
                ? "Nenhuma ordem de serviço cadastrada."
                : "Nenhuma ordem de serviço encontrada.",
            7
        );

        return;
    }

    serviceOrdersTable.replaceChildren();

    filteredServiceOrders.forEach(serviceOrder => {
        const row = document.createElement("tr");

        row.appendChild(createCell(
            getEquipmentName(serviceOrder.equipmentId)
        ));

        row.appendChild(createCell(
            getTechnicianName(serviceOrder.technicianId)
        ));

        row.appendChild(createCell(serviceOrder.description));

        row.appendChild(createCell(serviceOrder.priority));

        row.appendChild(createCell(formatDate(serviceOrder.date)));

        // Status.
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.className = `badge ${getStatusClass(serviceOrder.status)}`;
        statusBadge.textContent = serviceOrder.status;

        statusCell.appendChild(statusBadge);
        row.appendChild(statusCell);

        // Ações.
        const actions = document.createElement("td");

        if (canEditEquipments(currentRole)) {
            actions.appendChild(createActionButton(
                "Editar",
                "btn-outline-primary",
                "edit",
                serviceOrder.id
            ));

            if (
                serviceOrder.status !== "Concluída" &&
                serviceOrder.status !== "Cancelada"
            ) {
                actions.appendChild(createActionButton(
                    "Concluir",
                    "btn-success",
                    "conclude",
                    serviceOrder.id
                ));
            }
        }

        actions.appendChild(createActionButton(
            "Histórico",
            "btn-outline-secondary",
            "history",
            serviceOrder.id
        ));

        row.appendChild(actions);
        serviceOrdersTable.appendChild(row);
    });
}

// Carrega os equipamentos e técnicos para os selects.
async function loadFormOptions() {
    const [equipmentData, technicianData] = await Promise.all([
        apiRequest("/equipments"),
        apiRequest("/technicians")
    ]);

    equipments = equipmentData;
    technicians = technicianData;

    equipmentId.replaceChildren();
    technicianId.replaceChildren();

    const equipmentPlaceholder = document.createElement("option");
    equipmentPlaceholder.value = "";
    equipmentPlaceholder.textContent = "Selecione um equipamento";
    equipmentId.appendChild(equipmentPlaceholder);

    equipments.forEach(equipment => {
        const option = document.createElement("option");

        option.value = equipment.id;
        option.textContent = equipment.name;

        equipmentId.appendChild(option);
    });

    const technicianPlaceholder = document.createElement("option");
    technicianPlaceholder.value = "";
    technicianPlaceholder.textContent = "Selecione um técnico";
    technicianId.appendChild(technicianPlaceholder);

    technicians
        .filter(technician => technician.status)
        .forEach(technician => {
            const option = document.createElement("option");

            option.value = technician.id;
            option.textContent = technician.name;

            technicianId.appendChild(option);
        });
}

// Busca todas as ordens de serviço.
async function loadServiceOrders() {
    renderMessageRow(
        serviceOrdersTable,
        "Carregando ordens de serviço...",
        7
    );

    try {
        const [serviceOrderData, equipmentData, technicianData] =
            await Promise.all([
                apiRequest("/service-orders"),
                apiRequest("/equipments"),
                apiRequest("/technicians")
            ]);

        serviceOrders = serviceOrderData;
        equipments = equipmentData;
        technicians = technicianData;

        hideIn(pageAlert);

        renderTable();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        console.error("Erro ao carregar ordens de serviço:", error);

        renderMessageRow(
            serviceOrdersTable,
            "Não foi possível carregar as ordens de serviço.",
            7
        );

        if (pageAlert) {
            pageAlert.className = "alert alert-danger";
            showIn(pageAlert, error.message);
        }
    }
}

// Limpa o formulário.
function resetForm() {
    serviceOrderForm.reset();

    serviceOrderForm.querySelectorAll(".is-invalid").forEach(element => {
        element.classList.remove("is-invalid");
    });

    hideIn(formAlert);
}

// Valida os campos do formulário.
function validateForm() {
    const fields = [
        equipmentId,
        technicianId,
        serviceOrderDescription,
        serviceOrderPriority,
        serviceOrderDate,
        serviceOrderStatus
    ];

    let valid = true;

    fields.forEach(field => {
        const empty = field.value.trim() === "";

        field.classList.toggle("is-invalid", empty);

        if (empty) {
            valid = false;
        }
    });

    return valid;
}

// Abre o modal para cadastrar uma ordem de serviço.
btnNewServiceOrder.addEventListener("click", async () => {
    editingId = null;

    resetForm();

    try {
        await loadFormOptions();

        modalTitle.textContent = "Nova Ordem de Serviço";
        btnSaveServiceOrder.textContent = "Salvar";

        serviceOrderStatus.value = "Aberta";

        serviceOrderModal.show();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(pageAlert, error.message);
    }
});

// Pesquisa enquanto o usuário digita.
searchInput.addEventListener("input", () => {
    renderTable();
});

// Trata os botões de editar, concluir e consultar histórico.
serviceOrdersTable.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);

    const serviceOrder = serviceOrders.find(item => item.id === id);

    if (!serviceOrder) return;

    // Edição.
    if (button.dataset.action === "edit") {
        try {
            await loadFormOptions();

            const updatedServiceOrder = await apiRequest(
                `/service-orders/${id}`
            );

            editingId = id;

            resetForm();

            modalTitle.textContent = "Editar Ordem de Serviço";
            btnSaveServiceOrder.textContent = "Salvar alterações";

            equipmentId.value = String(updatedServiceOrder.equipmentId);
            technicianId.value = String(updatedServiceOrder.technicianId);
            serviceOrderDescription.value = updatedServiceOrder.description || "";
            serviceOrderPriority.value = updatedServiceOrder.priority || "";
            serviceOrderDate.value = formatDateInput(updatedServiceOrder.date);
            serviceOrderStatus.value = updatedServiceOrder.status || "Aberta";

            serviceOrderModal.show();

        } catch (error) {
            if (await redirectIfUnauthorized(error)) {
                return;
            }

            showIn(pageAlert, error.message);

            if (error.status === 404) {
                await loadServiceOrders();
            }
        }

        return;
    }

    // Conclusão da manutenção.
    if (button.dataset.action === "conclude") {
        concludingId = id;

        hideIn(concludeAlert);

        concludeMessage.textContent =
            `Deseja realmente concluir a ordem de serviço do equipamento ` +
            `"${getEquipmentName(serviceOrder.equipmentId)}"?`;

        concludeModal.show();

        return;
    }

    // Consulta do histórico.
    if (button.dataset.action === "history") {
        hideIn(historyAlert);

        serviceOrderHistory.replaceChildren();

        const row = document.createElement("tr");

        row.appendChild(createCell(formatDate(serviceOrder.date)));
        row.appendChild(createCell(serviceOrder.description));
        row.appendChild(createCell(
            getTechnicianName(serviceOrder.technicianId)
        ));
        row.appendChild(createCell(serviceOrder.status));

        serviceOrderHistory.appendChild(row);

        showIn(
            historyAlert,
            "Esta é a situação atual da ordem. O histórico de alterações ainda precisa ser implementado no backend."
        );

        historyModal.show();
    }
});

// Cadastra ou atualiza uma ordem de serviço.
serviceOrderForm.addEventListener("submit", async event => {
    event.preventDefault();

    hideIn(formAlert);

    if (!validateForm()) {
        return;
    }

    const isEditing = editingId !== null;

    const data = {
        equipmentId: Number(equipmentId.value),
        technicianId: Number(technicianId.value),
        description: serviceOrderDescription.value.trim(),
        priority: serviceOrderPriority.value,
        date: serviceOrderDate.value,
        status: serviceOrderStatus.value
    };

    btnSaveServiceOrder.disabled = true;

    try {
        await apiRequest(
            isEditing
                ? `/service-orders/${editingId}`
                : "/service-orders",
            {
                method: isEditing ? "PUT" : "POST",
                body: JSON.stringify(data)
            }
        );

        serviceOrderModal.hide();

        showSuccess(
            isEditing
                ? "Ordem de serviço atualizada com sucesso."
                : "Ordem de serviço cadastrada com sucesso."
        );

        editingId = null;

        await loadServiceOrders();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(formAlert, error.message);

    } finally {
        btnSaveServiceOrder.disabled = false;
    }
});

// Confirma a conclusão da manutenção.
btnConfirmConclude.addEventListener("click", async () => {
    if (concludingId === null) return;

    btnConfirmConclude.disabled = true;

    try {
        await apiRequest(`/service-orders/${concludingId}`, {
            method: "PUT",
            body: JSON.stringify({
                status: "Concluída"
            })
        });

        concludeModal.hide();

        concludingId = null;

        showSuccess("Manutenção concluída com sucesso.");

        await loadServiceOrders();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(concludeAlert, error.message);

    } finally {
        btnConfirmConclude.disabled = false;
    }
});

// Encerra a sessão.
logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);
        window.location.href = "../login.html";

    } catch (error) {
        console.error("Falha ao sair:", error.code);

        pageAlert.className = "alert alert-danger";

        showIn(
            pageAlert,
            "Não foi possível encerrar a sessão. Tente novamente."
        );
    }
});

// Verifica autenticação e perfil.
onAuthStateChanged(auth, async user => {
    if (!user) {
        window.location.href = "../login.html";
        return;
    }

    userInfo.textContent = `Usuário: ${user.email}`;

    try {
        currentRole = await refreshUserRole(user);
    } catch (error) {
        console.error("Falha ao obter o perfil:", error.code);
        currentRole = "viewer";
    }

    roleBadge.textContent = `Perfil: ${getRoleLabel(currentRole)}`;
    roleBadge.classList.remove("d-none");

    btnNewServiceOrder.classList.toggle(
        "d-none",
        !canEditEquipments(currentRole)
    );

    navUsers.classList.toggle(
        "d-none",
        !isAdmin(currentRole)
    );

    await loadServiceOrders();
});
