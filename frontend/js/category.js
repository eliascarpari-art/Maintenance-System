
import { signOut, onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

import { auth } from "./firebase.js";
import { apiRequest } from "./api.js";

import {
    refreshUserRole,
    canEditEquipments as canEditCategories,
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
const btnNewCategory = document.getElementById("btnNewCategory");
const categoryTable = document.getElementById("categoryTable");
const searchInput = document.getElementById("searchInput");

const userInfo = document.getElementById("userInfo");
const roleBadge = document.getElementById("roleBadge");
const navUsers = document.getElementById("navUsers");
const logoutButton = document.getElementById("logoutButton");

const pageAlert = document.getElementById("pageAlert");

const categoryForm = document.getElementById("categoryForm");
const categoryName = document.getElementById("categoryName");
const formAlert = document.getElementById("formAlert");
const modalTitle = document.getElementById("categoryModalTitle");
const btnSaveCategory = document.getElementById("btnSaveCategory");

const deleteMessage = document.getElementById("deleteMessage");
const deleteAlert = document.getElementById("deleteAlert");
const btnConfirmDelete = document.getElementById("btnConfirmDelete");

// Instâncias dos modais Bootstrap.
const categoryModal = new bootstrap.Modal(
    document.getElementById("categoryModal")
);

const deleteModal = new bootstrap.Modal(
    document.getElementById("deleteModal")
);

// Dados da página.
let categories = [];
let equipments = [];

let editingId = null;
let deletingId = null;
let currentRole = "viewer";

// Exibe uma mensagem de sucesso na página.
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

// Conta quantos equipamentos utilizam determinada categoria.
// A comparação considera o nome da categoria sem diferenças
// entre letras maiúsculas, minúsculas e espaços nas extremidades.
function countEquipmentsByCategory(categoryName) {
    return equipments.filter(equipment => {
        return typeof equipment.category === "string" &&
            equipment.category.trim().toLocaleLowerCase("pt-BR") ===
            categoryName.trim().toLocaleLowerCase("pt-BR");
    }).length;
}

// Renderiza a tabela de categorias.
function renderTable() {
    const search = searchInput.value.trim().toLocaleLowerCase("pt-BR");

    const filteredCategories = categories.filter(category =>
        category.name.toLocaleLowerCase("pt-BR").includes(search)
    );

    if (filteredCategories.length === 0) {
        renderMessageRow(
            categoryTable,
            categories.length === 0
                ? "Nenhuma categoria cadastrada."
                : "Nenhuma categoria encontrada.",
            3
        );
        return;
    }

    categoryTable.replaceChildren();

    filteredCategories.forEach(category => {
        const row = document.createElement("tr");

        // Nome da categoria.
        row.appendChild(createCell(category.name));

        // Quantidade de equipamentos vinculados.
        const equipmentCount = countEquipmentsByCategory(category.name);
        row.appendChild(createCell(equipmentCount));

        // Ações.
        const actions = document.createElement("td");

        if (canEditCategories(currentRole)) {
            actions.appendChild(createActionButton(
                "Editar",
                "btn-outline-primary",
                "edit",
                category.id
            ));

            actions.appendChild(createActionButton(
                "Excluir",
                "btn-danger",
                "delete",
                category.id
            ));
        } else {
            actions.textContent = "-";
        }

        row.appendChild(actions);
        categoryTable.appendChild(row);
    });
}

// Busca categorias e equipamentos para montar a tabela.
async function loadCategories() {
    renderMessageRow(
        categoryTable,
        "Carregando categorias...",
        3
    );

    try {
        // Busca as duas listas.
        const [categoryData, equipmentData] = await Promise.all([
            apiRequest("/categories"),
            apiRequest("/equipments")
        ]);

        categories = categoryData;
        equipments = equipmentData;

        if (pageAlert) {
            hideIn(pageAlert);
        }

        renderTable();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        console.error("Erro ao carregar dados:", error);

        renderMessageRow(
            categoryTable,
            "Não foi possível carregar as categorias.",
            3
        );

        if (pageAlert) {
            pageAlert.className = "alert alert-danger";
            showIn(pageAlert, error.message);
        }
    }
}

// Limpa o formulário para um novo cadastro ou edição.
function resetForm() {
    categoryForm.reset();

    categoryForm.querySelectorAll(".is-invalid").forEach(element => {
        element.classList.remove("is-invalid");
    });

    hideIn(formAlert);
}

// Valida o nome da categoria.
function validateForm() {
    const empty = categoryName.value.trim() === "";

    categoryName.classList.toggle("is-invalid", empty);

    return !empty;
}

// Abre o modal para cadastrar uma categoria.
btnNewCategory.addEventListener("click", () => {
    editingId = null;

    resetForm();

    modalTitle.textContent = "Nova Categoria";
    btnSaveCategory.textContent = "Salvar";

    categoryModal.show();
});

// Pesquisa categorias enquanto o usuário digita.
searchInput.addEventListener("input", () => {
    renderTable();
});

// Trata os botões de editar e excluir da tabela.
categoryTable.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);

    const category = categories.find(item => item.id === id);

    if (!category) return;

    // Exclusão.
    if (button.dataset.action === "delete") {
        deletingId = id;

        hideIn(deleteAlert);

        const count = countEquipmentsByCategory(category.name);

        deleteMessage.textContent =
            `Deseja realmente excluir a categoria "${category.name}"? ` +
            `Ela possui ${count} equipamento(s) vinculado(s). ` +
            "Esta ação não pode ser desfeita.";

        deleteModal.show();
        return;
    }

    // Edição.
    if (button.dataset.action === "edit") {
        try {
            const updatedCategory = await apiRequest(`/categories/${id}`);

            editingId = id;

            resetForm();

            modalTitle.textContent = "Editar Categoria";
            btnSaveCategory.textContent = "Salvar alterações";

            categoryName.value = updatedCategory.name || "";

            categoryModal.show();

        } catch (error) {
            if (await redirectIfUnauthorized(error)) {
                return;
            }

            if (pageAlert) {
                pageAlert.className = "alert alert-danger";
                showIn(pageAlert, error.message);
            }

            if (error.status === 404) {
                await loadCategories();
            }
        }
    }
});

// Cadastra ou atualiza uma categoria.
categoryForm.addEventListener("submit", async event => {
    event.preventDefault();

    hideIn(formAlert);

    if (!validateForm()) {
        return;
    }

    const isEditing = editingId !== null;

    const data = {
        name: categoryName.value.trim()
    };

    btnSaveCategory.disabled = true;

    try {
        await apiRequest(
            isEditing ? `/categories/${editingId}` : "/categories",
            {
                method: isEditing ? "PUT" : "POST",
                body: JSON.stringify(data)
            }
        );

        categoryModal.hide();

        showSuccess(
            isEditing
                ? "Categoria atualizada com sucesso."
                : "Categoria cadastrada com sucesso."
        );

        editingId = null;

        await loadCategories();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(formAlert, error.message);

    } finally {
        btnSaveCategory.disabled = false;
    }
});

// Confirma a exclusão de uma categoria.
btnConfirmDelete.addEventListener("click", async () => {
    if (deletingId === null) return;

    btnConfirmDelete.disabled = true;

    try {
        await apiRequest(`/categories/${deletingId}`, {
            method: "DELETE"
        });

        deleteModal.hide();

        deletingId = null;

        showSuccess("Categoria excluída com sucesso.");

        await loadCategories();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(deleteAlert, error.message);

    } finally {
        btnConfirmDelete.disabled = false;
    }
});

// Encerra a sessão do usuário.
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

// Verifica a autenticação e o perfil do usuário.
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

    btnNewCategory.classList.toggle(
        "d-none",
        !canEditCategories(currentRole)
    );

    navUsers.classList.toggle(
        "d-none",
        !isAdmin(currentRole)
    );

    await loadCategories();
});
