
import { signOut, onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

import { auth } from "./firebase.js";
import { apiRequest } from "./api.js";

import {
    refreshUserRole,
    canEditEquipments as canEditLocations,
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
const btnNewLocation = document.getElementById("btnNewLocation");
const locationsTable = document.getElementById("locationsTable");
const searchInput = document.getElementById("searchInput");

const userInfo = document.getElementById("userInfo");
const roleBadge = document.getElementById("roleBadge");
const navUsers = document.getElementById("navUsers");
const logoutButton = document.getElementById("logoutButton");

const pageAlert = document.getElementById("pageAlert");

// Formulário.
const locationForm = document.getElementById("locationForm");
const locationName = document.getElementById("locationName");
const locationCep = document.getElementById("locationCep");
const locationStreet = document.getElementById("locationStreet");
const locationNumber = document.getElementById("locationNumber");
const locationComplement = document.getElementById("locationComplement");
const locationNeighborhood = document.getElementById("locationNeighborhood");
const locationCity = document.getElementById("locationCity");
const locationUf = document.getElementById("locationUf");

const formAlert = document.getElementById("formAlert");
const modalTitle = document.getElementById("locationModalTitle");

// Modais Bootstrap.
const locationModal = new bootstrap.Modal(
    document.getElementById("locationModal")
);

const deleteModal = new bootstrap.Modal(
    document.getElementById("deleteModal")
);

// Exclusão.
const deleteMessage = document.getElementById("deleteMessage");
const deleteAlert = document.getElementById("deleteAlert");
const btnConfirmDelete = document.getElementById("btnConfirmDelete");

// Estado da página.
let locations = [];
let editingId = null;
let deletingId = null;
let currentRole = "viewer";

// Controle das consultas ao ViaCEP.
let lastSearchedCep = "";
let cepRequestId = 0;


// Exibe mensagem na página.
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


// =====================================================
// VIA CEP
// =====================================================

// Consulta o ViaCEP e preenche os campos do endereço.
async function searchCep() {
    const cep = locationCep.value.replace(/\D/g, "");

    if (cep.length !== 8) {
        lastSearchedCep = "";
        return;
    }

    // Evita consultar novamente o mesmo CEP.
    if (cep === lastSearchedCep) {
        return;
    }

    lastSearchedCep = cep;

    const requestId = ++cepRequestId;

    try {
        const response = await fetch(
            `https://viacep.com.br/ws/${cep}/json/`
        );

        if (!response.ok) {
            throw new Error("Não foi possível consultar o ViaCEP.");
        }

        const data = await response.json();

        // Ignora respostas de consultas anteriores.
        if (requestId !== cepRequestId) return;

        if (data.erro) {
            lastSearchedCep = "";

            showIn(
                formAlert,
                "CEP não encontrado. Verifique o número informado."
            );

            return;
        }

        // Preenche automaticamente os campos.
        locationStreet.value = data.logradouro || "";
        locationNeighborhood.value = data.bairro || "";
        locationCity.value = data.localidade || "";
        locationUf.value = data.uf || "";

        // Mantém número e complemento intactos.
        hideIn(formAlert);

    } catch (error) {
        if (requestId !== cepRequestId) return;

        lastSearchedCep = "";

        console.error("Erro ao consultar ViaCEP:", error);

        showIn(
            formAlert,
            "Não foi possível consultar o CEP. Verifique sua conexão ou preencha o endereço manualmente."
        );
    }
}

// Consulta quando o usuário sai do campo CEP.
locationCep.addEventListener("blur", searchCep);

// Se o CEP mudar, permite uma nova consulta.
locationCep.addEventListener("input", () => {
    const cep = locationCep.value.replace(/\D/g, "");

    if (cep !== lastSearchedCep) {
        lastSearchedCep = "";
        cepRequestId++;
    }
});


// =====================================================
// TABELA
// =====================================================

// Renderiza a tabela de locais.
function renderTable() {
    const search = searchInput.value.trim().toLocaleLowerCase("pt-BR");

    const filteredLocations = locations.filter(location =>
        [
            location.name,
            location.cep,
            location.street,
            location.number,
            location.neighborhood,
            location.city,
            location.uf
        ].some(value =>
            String(value || "").toLocaleLowerCase("pt-BR").includes(search)
        )
    );

    if (filteredLocations.length === 0) {
        renderMessageRow(
            locationsTable,
            locations.length === 0
                ? "Nenhum local cadastrado."
                : "Nenhum local encontrado.",
            8
        );

        return;
    }

    locationsTable.replaceChildren();

    filteredLocations.forEach(location => {
        const row = document.createElement("tr");

        row.appendChild(createCell(location.name));
        row.appendChild(createCell(location.cep));
        row.appendChild(createCell(location.street));
        row.appendChild(createCell(location.number));
        row.appendChild(createCell(location.neighborhood));
        row.appendChild(createCell(location.city));
        row.appendChild(createCell(location.uf
        
       
        
        ));

        const actions = document.createElement("td");

        if (canEditLocations(currentRole)) {
            actions.appendChild(createActionButton(
                "Editar",
                "btn-outline-primary",
                "edit",
                location.id
            ));

            actions.appendChild(createActionButton(
                "Excluir",
                "btn-danger",
                "delete",
                location.id
            ));
        } else {
            actions.textContent = "-";
        }

        row.appendChild(actions);
        locationsTable.appendChild(row);
    });
}


// =====================================================
// CARREGAMENTO
// =====================================================

// Busca os locais na API.
async function loadLocations() {
    renderMessageRow(
        locationsTable,
        "Carregando locais...",
        8
    );

    try {
        locations = await apiRequest("/locations");

        hideIn(pageAlert);

        renderTable();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        console.error("Erro ao carregar locais:", error);

        renderMessageRow(
            locationsTable,
            "Não foi possível carregar os locais.",
            3
        );

        if (pageAlert) {
            pageAlert.className = "alert alert-danger";
            showIn(pageAlert, error.message);
        }
    }
}


// =====================================================
// FORMULÁRIO
// =====================================================

// Limpa o formulário.
function resetForm() {
    locationForm.reset();

    locationForm.querySelectorAll(".is-invalid").forEach(element => {
        element.classList.remove("is-invalid");
    });

    hideIn(formAlert);

    lastSearchedCep = "";
    cepRequestId++;
}

// Valida os campos obrigatórios.
function validateForm() {
    const requiredFields = [
        locationName,
        locationCep,
        locationStreet,
        locationNumber,
        locationNeighborhood,
        locationCity,
        locationUf
    ];

    let valid = true;

    requiredFields.forEach(field => {
        const empty = field.value.trim() === "";

        field.classList.toggle("is-invalid", empty);

        if (empty) {
            valid = false;
        }
    });

    const cep = locationCep.value.replace(/\D/g, "");

    if (cep.length !== 8) {
        locationCep.classList.add("is-invalid");
        valid = false;
    }

    if (!valid) {
        showIn(
            formAlert,
            "Preencha corretamente todos os campos obrigatórios."
        );
    }

    return valid;
}

// Abre o modal para cadastrar um novo local.
btnNewLocation.addEventListener("click", () => {
    editingId = null;

    resetForm();

    modalTitle.textContent = "Novo Local";

    locationModal.show();
});

// Pesquisa enquanto o usuário digita.
searchInput.addEventListener("input", renderTable);

// Cadastra ou atualiza um local.
locationForm.addEventListener("submit", async event => {
    event.preventDefault();

    hideIn(formAlert);

    if (!validateForm()) {
        return;
    }

    const isEditing = editingId !== null;

    const data = {
        name: locationName.value.trim(),
        cep: locationCep.value.replace(/\D/g, ""),
        street: locationStreet.value.trim(),
        number: locationNumber.value.trim(),
        complement: locationComplement.value.trim() || null,
        neighborhood: locationNeighborhood.value.trim(),
        city: locationCity.value.trim(),
        uf: locationUf.value.trim().toUpperCase()
    };

    const btnSaveLocation = locationForm.querySelector(
        '[type="submit"]'
    );

    if (btnSaveLocation) {
        btnSaveLocation.disabled = true;
    }

    try {
        await apiRequest(
            isEditing
                ? `/locations/${editingId}`
                : "/locations",
            {
                method: isEditing ? "PUT" : "POST",
                body: JSON.stringify(data)
            }
        );

        locationModal.hide();

        editingId = null;

        showSuccess(
            isEditing
                ? "Local atualizado com sucesso."
                : "Local cadastrado com sucesso."
        );

        await loadLocations();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(formAlert, error.message);

    } finally {
        if (btnSaveLocation) {
            btnSaveLocation.disabled = false;
        }
    }
});


// =====================================================
// EDIÇÃO E EXCLUSÃO
// =====================================================

// Trata os botões da tabela.
locationsTable.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);

    const location = locations.find(item => item.id === id);

    if (!location) return;

    // Exclusão.
    if (button.dataset.action === "delete") {
        deletingId = id;

        hideIn(deleteAlert);

        deleteMessage.textContent =
            `Deseja realmente excluir o local "${location.name}"? ` +
            "Esta ação não pode ser desfeita.";

        deleteModal.show();

        return;
    }

    // Edição.
    if (button.dataset.action === "edit") {
        try {
            const updatedLocation = await apiRequest(`/locations/${id}`);

            editingId = id;

            resetForm();

            modalTitle.textContent = "Editar Local";

            locationName.value = updatedLocation.name || "";
            locationCep.value = updatedLocation.cep || "";
            locationStreet.value = updatedLocation.street || "";
            locationNumber.value = updatedLocation.number || "";
            locationComplement.value = updatedLocation.complement || "";
            locationNeighborhood.value = updatedLocation.neighborhood || "";
            locationCity.value = updatedLocation.city || "";
            locationUf.value = updatedLocation.uf || "";

            // Evita consultar novamente o CEP ao editar.
            lastSearchedCep = locationCep.value.replace(/\D/g, "");

            locationModal.show();

        } catch (error) {
            if (await redirectIfUnauthorized(error)) {
                return;
            }

            if (pageAlert) {
                pageAlert.className = "alert alert-danger";
                showIn(pageAlert, error.message);
            }

            if (error.status === 404) {
                await loadLocations();
            }
        }
    }
});

// Confirma a exclusão.
btnConfirmDelete.addEventListener("click", async () => {
    if (deletingId === null) return;

    btnConfirmDelete.disabled = true;

    try {
        await apiRequest(`/locations/${deletingId}`, {
            method: "DELETE"
        });

        deleteModal.hide();

        deletingId = null;

        showSuccess("Local excluído com sucesso.");

        await loadLocations();

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        showIn(deleteAlert, error.message);

    } finally {
        btnConfirmDelete.disabled = false;
    }
});


// =====================================================
// AUTENTICAÇÃO
// =====================================================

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

// Verifica autenticação e permissões.
onAuthStateChanged(auth, async user => {
    if (!user) {
        window.location.href = "../login.html";
        return;
    }

    userInfo.textContent = `Usuário: ${user.email}`;

    try {
        currentRole = await refreshUserRole(user);

    } catch (error) {
        console.error("Falha ao obter perfil:", error.code);

        currentRole = "viewer";
    }

    roleBadge.textContent = `Perfil: ${getRoleLabel(currentRole)}`;
    roleBadge.classList.remove("d-none");

    btnNewLocation.classList.toggle(
        "d-none",
        !canEditLocations(currentRole)
    );

    navUsers.classList.toggle(
        "d-none",
        !isAdmin(currentRole)
    );

    await loadLocations();
});
