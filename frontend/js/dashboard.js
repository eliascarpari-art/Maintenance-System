
import { signOut, onAuthStateChanged } from
    "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

import { auth } from "./firebase.js";
import { apiRequest } from "./api.js";

import {
    refreshUserRole,
    isAdmin,
    getRoleLabel
} from "./auth-role.js";

import {
    showIn,
    hideIn
} from "./utils.js";

import { redirectIfUnauthorized } from "./auth-utils.js";

// Elementos da página.
const logoutButton = document.getElementById("logoutButton");
const userInfo = document.getElementById("userInfo");
const roleBadge = document.getElementById("roleBadge");
const navUsers = document.getElementById("navUsers");
const pageAlert = document.getElementById("pageAlert");

// Indicadores do Dashboard.
const activesTotal = document.getElementById("activesTotal");
const preventivesTotal = document.getElementById("preventivesTotal");
const maintenanceEquipmentsTotal = document.getElementById("maintenanceEquipmentsTotal");

// Perfil do usuário.
let currentRole = "viewer";

// Verifica a autenticação e carrega o Dashboard.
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

    // Atualiza as informações do usuário.
    roleBadge.textContent = `Perfil: ${getRoleLabel(currentRole)}`;
    roleBadge.classList.remove("d-none");

    // Exibe o menu de usuários somente para administradores.
    navUsers.classList.toggle(
        "d-none",
        !isAdmin(currentRole)
    );

    // Carrega os dados do Dashboard.
    await loadDashboard();
    
});

// Encerra a sessão do usuário.
logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);
        window.location.href = "../login.html";
    } catch (error) {
        console.error("Falha ao sair:", error.code);
        showIn(pageAlert, "Não foi possível encerrar a sessão. Tente novamente.");
    }
});

// Busca os dados do Dashboard na API.
async function loadDashboard() {
    showIn(pageAlert, "Carregando dados do Dashboard...");

    try {
        const dashboard = await apiRequest("/dashboard");
        console.log("Dados recebidos do Dashboard:", dashboard);

        hideIn(pageAlert);

        renderIndicators(dashboard);

    } catch (error) {
        if (await redirectIfUnauthorized(error)) {
            return;
        }

        console.error("Erro ao carregar Dashboard:", error);

        showIn(pageAlert, "Não foi possível carregar os dados do Dashboard.");

        // Reseta os indicadores em caso de erro.
        renderIndicators({
            activesTotal: 0,
            preventivesTotal: 0,
            maintenanceEquipmentsTotal: 0
        });
    }
}

// Atualiza os indicadores do Dashboard.
function renderIndicators(dashboard) {
    activesTotal.textContent = dashboard.activesTotal ?? 0;

    preventivesTotal.textContent = dashboard.preventivesTotal ?? 0;

    maintenanceEquipmentsTotal.textContent =
        dashboard.maintenanceEquipmentsTotal ?? 0;
}
