
import { signOut, onAuthStateChanged } from
    'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';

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
    formatDate,
    showSuccess,
    renderMessageRow
} from "./utils.js";

import { redirectIfUnauthorized } from "./auth-utils.js";

const logoutButton = document.getElementById("logoutButton");
const userInfo = document.getElementById("userInfo");
const equipmentsTable = document.getElementById("equipmentsTable");
const pageAlert = document.getElementById("pageAlert");
const btnNewEquipment = document.getElementById("btnNewEquipment");
const equipmentForm = document.getElementById("equipmentForm");
const formAlert = document.getElementById("formAlert");
const searchInput = document.getElementById("searchInput");

// Modal de equipamento
const modalTitle = document.getElementById("equipmentModalTitle");
const nameInput = document.getElementById("equipmentName");
const patrimonyInput = document.getElementById("equipmentPatrimony");
const statusInput = document.getElementById("equipmentStatus");
const dateInput = document.getElementById("equipmentAcquisitionDate");
const categoryInput = document.getElementById("equipmentCategory");
const locationInput = document.getElementById("equipmentLocation");
const photoInput = document.getElementById("equipmentPhoto");
const equipmentPhotoPreview = document.getElementById("equipmentPhotoPreview");
const equipmentPhotoPreviewContainer = document.getElementById("equipmentPhotoPreviewContainer");
const btnSave = document.getElementById("btnSaveEquipment");

const equipmentModal = new bootstrap.Modal(
    document.getElementById("equipmentModal")
);

// Modal de exclusão
const deleteModal = new bootstrap.Modal(
    document.getElementById("deleteModal")
);

const deleteMessage = document.getElementById("deleteMessage");
const deleteAlert = document.getElementById("deleteAlert");
const btnConfirmDelete = document.getElementById("btnConfirmDelete");

// Modal de histórico
const equipmentHistoryModal = new bootstrap.Modal(
    document.getElementById("equipmentHistoryModal")
);

const equipmentHistoryInfo = document.getElementById("equipmentHistoryInfo");
const equipmentHistoryTable = document.getElementById("equipmentHistoryTable");
const historyAlert = document.getElementById("historyAlert");


const roleBadge = document.getElementById("roleBadge");
const navUsers = document.getElementById("navUsers");

const statusLabels = {
    active: "Ativo",
    maintenance: "Manutenção",
    preventive: "Preventiva",
};

// Estado da tela.
let equipments = [];
let editingId = null;
let deletingId = null;
let currentRole = "viewer";

// Barra de pesquisa
searchInput.addEventListener("input", () => {
    renderTable();
});

// Autenticação e carregamento inicial
onAuthStateChanged(auth, async (user) => {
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

    btnNewEquipment.classList.toggle(
        "d-none",
        !canEditEquipments(currentRole)
    );

    navUsers.classList.toggle(
        "d-none",
        !isAdmin(currentRole)
    );

    await loadEquipments();
    await loadCategoryOptions();
    await loadLocationOptions();
});

// Botão sair
logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);
        window.location.href = "../login.html";
    } catch (error) {
        console.error("Falha ao sair:", error.code);
        showIn(pageAlert, "Não foi possível encerrar a sessão. Tente novamente.");
    }
});

// Renderiza a tabela de equipamentos
function renderTable() {
    const search = searchInput.value.trim().toLowerCase();

    const filteredEquipments = equipments.filter(equipment =>
        [
            equipment.name,
            equipment.patrimony,
            equipment.category,
            equipment.location
        ].some(value =>// some verifica se pelo menos um equipamento atende a condição de algum dos campos de equipamento
            String(value || "").toLowerCase().includes(search)// converte para string  para fazer a pesquisa  do que stá sendo digitado 
        )
    );

    if (filteredEquipments.length === 0) {
        renderMessageRow(
            equipmentsTable,
            search
                ? "Nenhum equipamento encontrado."
                : "Nenhum equipamento cadastrado.",
            8
        );
        return;
    }

    equipmentsTable.replaceChildren();// limpa da tabela

    filteredEquipments.forEach(equipment => {
        const row = document.createElement("tr");

        row.appendChild(createCell(equipment.name));
        row.appendChild(createCell(equipment.patrimony));
        row.appendChild(createCell(equipment.category || "-"));
        row.appendChild(createCell(equipment.location || "-"));
        row.appendChild(createCell(formatDate(equipment.acquisitionDate)));

        row.appendChild(createCell(
            statusLabels[equipment.status] || equipment.status
        ));

        // Foto
        const photoCell = document.createElement("td");

        if (equipment.photo) {
            const img = document.createElement("img");

            img.src = equipment.photo;
            img.alt = "Foto do equipamento";
            img.style.width = "50px";
            img.style.height = "50px";
            img.style.objectFit = "cover";//faz a imagem preencher todo o espaço disponível, mantendo sua proporção. Se necessário, corta um pedaço da imagem.
            img.className = "rounded";//classe do Bootstrap que arredonda os cantos da imagem.
            img.style.cursor = "pointer";
            img.title = "Clique para ampliar a imagem";

            img.addEventListener("click", () => {
                window.open(equipment.photo, "_blank");
            });

            photoCell.appendChild(img);
        } else {
            photoCell.textContent = "-";
        }

        row.appendChild(photoCell);

        // Ações
        const actions = document.createElement("td");

        // Histórico liberado para todos os usuários autenticados.
        actions.appendChild(createActionButton(
            "Histórico",
            "btn-outline-info",
            "history",
            equipment.id
        ));

        if (canEditEquipments(currentRole)) {
            actions.appendChild(createActionButton(
                "Editar",
                "btn-outline-primary",
                "edit",
                equipment.id
            ));

            actions.appendChild(createActionButton(
                "Excluir",
                "btn-danger",
                "delete",
                equipment.id
            ));
        }

        row.appendChild(actions);
        equipmentsTable.appendChild(row);
    });
}

// Busca equipamentos na API e chama a render table 
async function loadEquipments() {
    renderMessageRow(
        equipmentsTable,
        "Carregando equipamentos...",
        8
    );

    try {
        equipments = await apiRequest("/equipments");

        hideIn(pageAlert);// função de esconder elementos
        renderTable();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        console.error("Erro na API:", error);

        renderMessageRow(
            equipmentsTable,
            "Não foi possível carregar os equipamentos.",
            8
        );

        showIn(pageAlert, error.message);
    }
}

// Busca o histórico de ordens de serviço de um equipamento
async function loadEquipmentHistory(equipment) {
    equipmentHistoryInfo.textContent =
        `${equipment.name} — Patrimônio: ${equipment.patrimony}`;

    equipmentHistoryTable.replaceChildren();

    renderMessageRow(
        equipmentHistoryTable,
        "Carregando histórico...",
        6
    );

    hideIn(historyAlert);

    equipmentHistoryModal.show();

    try {
        const serviceOrders = await apiRequest(
            `/service-orders/equipment/${equipment.id}`
        );

        equipmentHistoryTable.replaceChildren();

        if (serviceOrders.length === 0) {
            renderMessageRow(
                equipmentHistoryTable,
                "Nenhuma ordem de serviço encontrada para este equipamento.",
                6
            );
            return;
        }

        serviceOrders.forEach(order => {
            const row = document.createElement("tr");

            row.appendChild(createCell(formatDate(order.date)));

            // Exibe o ID do técnico enquanto a API não retornar seu nome.
            row.appendChild(createCell(
                order.technicianName || "-"
            ));

            row.appendChild(createCell(order.description || "-"));
            row.appendChild(createCell(order.priority || "-"));
            row.appendChild(createCell(order.status || "-"));

            row.appendChild(createCell(
                order.completedAt
                    ? formatDate(order.completedAt)
                    : "-"
            ));

            equipmentHistoryTable.appendChild(row);
        });

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        console.error("Erro ao carregar histórico:", error);

        renderMessageRow(
            equipmentHistoryTable,
            "Não foi possível carregar o histórico.",
            6
        );

        showIn(historyAlert, error.message);
    }
}

// Limpa o formulário do botão novo equipamento

function resetForm() {
    equipmentForm.reset();

    equipmentForm.querySelectorAll(".is-invalid").forEach(el => {
        el.classList.remove("is-invalid");
    });

    hideIn(formAlert);

    statusInput.querySelectorAll("option[data-legacy]").forEach(option => {
        option.remove();
    });

    equipmentPhotoPreview.src = "";
    equipmentPhotoPreviewContainer.classList.add("d-none");
}


// Seleciona status, incluindo valores antigos
function selectStatus(status) {
    const exists = Array.from(statusInput.options)
        .some(option => option.value === status);

    if (!exists) {
        const option = document.createElement("option");

        option.value = status;
        option.textContent = status;
        option.dataset.legacy = "true";

        statusInput.appendChild(option);
    }

    statusInput.value = status;
}

// Botão novo equipamento
btnNewEquipment.addEventListener("click", () => {
    editingId = null;

    resetForm();

    modalTitle.textContent = "Novo Equipamento";
    statusInput.value = "active";

    equipmentModal.show();
});

// Eventos dos botões da tabela
equipmentsTable.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const id = Number(button.dataset.id);

    // Histórico
    if (button.dataset.action === "history") {
        const equipment = equipments.find(item => item.id === id);

        if (equipment) {
            await loadEquipmentHistory(equipment);
        }

        return;
    }

    // Exclusão
    if (button.dataset.action === "delete") {
        const equipment = equipments.find(item => item.id === id);

        deletingId = id;

        hideIn(deleteAlert);

        deleteMessage.textContent =
            `Deseja realmente excluir o equipamento "${equipment ? equipment.name : id}"? Esta ação não pode ser desfeita.`;

        deleteModal.show();

        return;
    }

    // Edição
    if (button.dataset.action !== "edit") {
        return;
    }

    try {
        const equipment = await apiRequest(`/equipments/${id}`);

        editingId = id;

        resetForm();

        modalTitle.textContent = "Editar Equipamento";

        nameInput.value = equipment.name || "";
        patrimonyInput.value = equipment.patrimony || "";
        categoryInput.value = equipment.category || "";
        locationInput.value = equipment.location || "";

        selectStatus(equipment.status);

        dateInput.value = equipment.acquisitionDate
            ? String(equipment.acquisitionDate).slice(0, 10)
            : "";

        if (equipment.photo) {
            equipmentPhotoPreview.src = equipment.photo;
            equipmentPhotoPreviewContainer.classList.remove("d-none");
        } else {
            equipmentPhotoPreview.src = "";
            equipmentPhotoPreviewContainer.classList.add("d-none");
        }

        equipmentModal.show();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(pageAlert, error.message);

        if (error.status === 404) {
            await loadEquipments();
            await loadCategoryOptions();
            await loadLocationOptions();
        }
    }
});

// Validação do formulário
function validateForm() {
    let valid = true;

    [nameInput, patrimonyInput, statusInput].forEach(input => {
        const empty = input.value.trim() === "";

        input.classList.toggle("is-invalid", empty);

        if (empty) {
            valid = false;
        }
    });

    return valid;
}

// Cadastro e edição de equipamento
equipmentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideIn(formAlert);

    if (!validateForm()) {
        return;
    }

    const formData = new FormData();

    formData.append("name", nameInput.value.trim());
    formData.append("patrimony", patrimonyInput.value.trim());
    formData.append("category", categoryInput.value.trim());
    formData.append("location", locationInput.value.trim());
    formData.append("status", statusInput.value);

    formData.append(
        "acquisitionDate",
        dateInput.value || ""
    );

    if (photoInput.files.length > 0) {
        formData.append("photo", photoInput.files[0]);
    }

    const isEditing = editingId !== null;

    btnSave.disabled = true;

    try {
        await apiRequest(
            isEditing
                ? `/equipments/${editingId}`
                : "/equipments",
            {
                method: isEditing ? "PUT" : "POST",
                body: formData
            }
        );

        equipmentModal.hide();

        showSuccess(
            isEditing
                ? "Equipamento atualizado com sucesso."
                : "Equipamento cadastrado com sucesso."
        );

        await loadEquipments();
        await loadCategoryOptions();
        await loadLocationOptions();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(formAlert, error.message);

    } finally {
        btnSave.disabled = false;
    }
});

// Exclusão de equipamento
btnConfirmDelete.addEventListener("click", async () => {
    if (deletingId === null) {
        return;
    }

    btnConfirmDelete.disabled = true;

    try {
        await apiRequest(
            `/equipments/${deletingId}`,
            { method: "DELETE" }
        );

        deleteModal.hide();

        deletingId = null;

        showSuccess("Equipamento excluído com sucesso.");

        await loadEquipments();
        await loadCategoryOptions();
        await loadLocationOptions();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(deleteAlert, error.message);

    } finally {
        btnConfirmDelete.disabled = false;
    }
});

// Carrega as categorias cadastradas
async function loadCategoryOptions() {
    const categoryData = await apiRequest("/categories");

    categoryInput.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = "Selecione uma categoria";

    categoryInput.appendChild(defaultOption);

    categoryData.forEach(category => {
        const option = document.createElement("option");

        option.value = category.name;
        option.textContent = category.name;

        categoryInput.appendChild(option);
    });
}

// Carrega os locais cadastrados
async function loadLocationOptions() {
    const locationData = await apiRequest("/locations");

    locationInput.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = "Selecione um local";

    locationInput.appendChild(defaultOption);

    locationData.forEach(location => {
        const option = document.createElement("option");

        option.value = location.name;
        option.textContent = location.name;

        locationInput.appendChild(option);
    });
}
