
import { signOut, onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

import { auth } from "./firebase.js";
import { apiRequest } from "./api.js";

import {
    refreshUserRole,
    canEditEquipments as canEditTechnicians,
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
const btnNewTechnician = document.getElementById("btnNewTechnician");
const techniciansTable = document.getElementById("techniciansTable");
const searchInput = document.getElementById("searchInput");

const userInfo = document.getElementById("userInfo");
const roleBadge = document.getElementById("roleBadge");
const navUsers = document.getElementById("navUsers");
const logoutButton = document.getElementById("logoutButton");

const pageAlert = document.getElementById("pageAlert");

// Elementos do formulário.
const technicianForm = document.getElementById("technicianForm");
const technicianName = document.getElementById("technicianName");
const technicianEmail = document.getElementById("technicianEmail");
const technicianPhone = document.getElementById("technicianPhone");
const technicianSpecialty = document.getElementById("technicianSpecialty");
const technicianProfile = document.getElementById("technicianProfile");
const technicianStatus = document.getElementById("technicianStatus");

const formAlert = document.getElementById("formAlert");
const modalTitle = document.getElementById("technicianModalTitle");
const btnSaveTechnician = document.getElementById("btnSaveTechnician");

// Elementos do modal de exclusão.
const deleteMessage = document.getElementById("deleteMessage");
const deleteAlert = document.getElementById("deleteAlert");
const btnConfirmDelete = document.getElementById("btnConfirmDelete");

// Instâncias dos modais Bootstrap.
const technicianModal = new bootstrap.Modal(
    document.getElementById("technicianModal")
);

const deleteModal = new bootstrap.Modal(
    document.getElementById("deleteModal")
);

// Dados da página.
let technicians = [];

let editingId = null;
let deletingId = null;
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

// Renderiza a tabela de técnicos.
function renderTable() {
    const search = searchInput.value.trim().toLocaleLowerCase("pt-BR");

    const filteredTechnicians = technicians.filter(technician => {
        return [
            technician.name,
            technician.email,
            technician.phone,
            technician.specialty,
            technician.profile
        ].some(value =>
            String(value || "").toLocaleLowerCase("pt-BR").includes(search)
        );
    });

    if (filteredTechnicians.length === 0) {
        renderMessageRow(
            techniciansTable,
            technicians.length === 0
                ? "Nenhum técnico cadastrado."
                : "Nenhum técnico encontrado.",
            7
        );
        return;
    }

    techniciansTable.replaceChildren();

    filteredTechnicians.forEach(technician => {
        const row = document.createElement("tr");

        row.appendChild(createCell(technician.name));
        row.appendChild(createCell(technician.email));
        row.appendChild(createCell(technician.phone));
        row.appendChild(createCell(technician.specialty));
        row.appendChild(createCell(technician.profile));

        // Status.
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.className = technician.status
            ? "badge text-bg-success"
            : "badge text-bg-secondary";

        statusBadge.textContent = technician.status
            ? "Ativo"
            : "Inativo";

        statusCell.appendChild(statusBadge);
        row.appendChild(statusCell);

        // Ações.
        const actions = document.createElement("td");

        if (canEditTechnicians(currentRole)) {
            actions.appendChild(createActionButton(
                "Editar",
                "btn-outline-primary",
                "edit",
                technician.id
            ));

            actions.appendChild(createActionButton(
                "Excluir",
                "btn-danger",
                "delete",
                technician.id
            ));
        } else {
            actions.textContent = "-";
        }

        row.appendChild(actions);
        techniciansTable.appendChild(row);
    });
}

// Busca todos os técnicos.
async function loadTechnicians() {
    renderMessageRow(
        techniciansTable,
        "Carregando técnicos...",
        7
    );

    try {
        technicians = await apiRequest("/technicians");

        if (pageAlert) {
            hideIn(pageAlert);
        }

        renderTable();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        console.error("Erro ao carregar técnicos:", error);

        renderMessageRow(
            techniciansTable,
            "Não foi possível carregar os técnicos.",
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
    technicianForm.reset();

    technicianForm.querySelectorAll(".is-invalid").forEach(element => {
        element.classList.remove("is-invalid");
    });

    hideIn(formAlert);
}

// Valida os campos do formulário.
function validateForm() {
    const fields = [
        technicianName,
        technicianEmail,
        technicianPhone,
        technicianSpecialty,
        technicianProfile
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

// Abre o modal para cadastrar um técnico.
btnNewTechnician.addEventListener("click", () => {
    editingId = null;

    resetForm();

    modalTitle.textContent = "Novo Técnico";
    btnSaveTechnician.textContent = "Salvar";

    technicianModal.show();
});

// Pesquisa enquanto o usuário digita.
searchInput.addEventListener("input", () => {
    renderTable();
});

// Trata os botões de editar e excluir.
techniciansTable.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);

    const technician = technicians.find(item => item.id === id);

    if (!technician) return;

    // Exclusão.
    if (button.dataset.action === "delete") {
        deletingId = id;

        hideIn(deleteAlert);

        deleteMessage.textContent =
            `Deseja realmente excluir o técnico "${technician.name}"? ` +
            "Esta ação não pode ser desfeita.";

        deleteModal.show();
        return;
    }

    // Edição.
    if (button.dataset.action === "edit") {
        try {
            const updatedTechnician = await apiRequest(`/technicians/${id}`);

            editingId = id;

            resetForm();

            modalTitle.textContent = "Editar Técnico";
            btnSaveTechnician.textContent = "Salvar alterações";

            technicianName.value = updatedTechnician.name || "";
            technicianEmail.value = updatedTechnician.email || "";
            technicianPhone.value = updatedTechnician.phone || "";
            technicianSpecialty.value = updatedTechnician.specialty || "";
            technicianProfile.value = updatedTechnician.profile || "";
            technicianStatus.value = String(updatedTechnician.status);

            technicianModal.show();

        } catch (error) {
            if (await redirectIfUnauthorized(error)) {
                return;
            }

            if (pageAlert) {
                pageAlert.className = "alert alert-danger";
                showIn(pageAlert, error.message);
            }

            if (error.status === 404) {
                await loadTechnicians();
            }
        }
    }
});

// Cadastra ou atualiza um técnico.
technicianForm.addEventListener("submit", async event => {
    event.preventDefault();

    hideIn(formAlert);

    if (!validateForm()) {
        return;
    }

    const isEditing = editingId !== null;

    const data = {
        name: technicianName.value.trim(),
        email: technicianEmail.value.trim(),
        phone: technicianPhone.value.trim(),
        specialty: technicianSpecialty.value.trim(),
        profile: technicianProfile.value.trim(),
        status: technicianStatus.value === "true"
    };

    btnSaveTechnician.disabled = true;

    try {
        await apiRequest(
            isEditing ? `/technicians/${editingId}` : "/technicians",
            {
                method: isEditing ? "PUT" : "POST",
                body: JSON.stringify(data)
            }
        );

        technicianModal.hide();

        showSuccess(
            isEditing
                ? "Técnico atualizado com sucesso."
                : "Técnico cadastrado com sucesso."
        );

        editingId = null;

        await loadTechnicians();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(formAlert, error.message);

    } finally {
        btnSaveTechnician.disabled = false;
    }
});

// Confirma a exclusão.
btnConfirmDelete.addEventListener("click", async () => {
    if (deletingId === null) return;

    btnConfirmDelete.disabled = true;

    try {
        await apiRequest(`/technicians/${deletingId}`, {
            method: "DELETE"
        });

        deleteModal.hide();

        deletingId = null;

        showSuccess("Técnico excluído com sucesso.");

        await loadTechnicians();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(deleteAlert, error.message);

    } finally {
        btnConfirmDelete.disabled = false;
    }
});

// Encerra a sessão.
logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);
        window.location.href = "../login.html";

    } catch (error) {
        console.error("Falha ao sair:", error.code);

        if (pageAlert) {
            pageAlert.className = "alert alert-danger";

            showIn(
                pageAlert,
                "Não foi possível encerrar a sessão. Tente novamente."
            );
        }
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

    btnNewTechnician.classList.toggle(
        "d-none",
        !canEditTechnicians(currentRole)
    );

    navUsers.classList.toggle(
        "d-none",
        !isAdmin(currentRole)
    );

    await loadTechnicians();
});
