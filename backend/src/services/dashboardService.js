
const prisma = require("../database/prisma");

// Busca a quantidade de equipamentos ativos.
async function getActiveEquipmentsTotal() {
    return await prisma.equipment.count({
        where: {
            status: "active"
        }
    });
}

// Busca a quantidade de equipamentos em manutenção preventiva.
async function getPreventiveMaintenancesTotal() {
    return await prisma.equipment.count({
        where: {
            status: "preventive"
        }
    });
}

// Busca a quantidade de equipamentos em manutenção.
async function getMaintenanceEquipmentsTotal() {
    console.log("procurando equipamentos em manutenção");
    return await prisma.equipment.count({
        where: {
            status: "maintenance"
        }
    });
    
}


async function getMaintenanceEquipmentsTotal() {
    return await prisma.equipment.count({
        where: {
            status: "inactive"
        }
    });
}

// Busca as ordens de serviço mais recentes.
async function getRecentServiceOrders() {
    return await prisma.serviceOrder.findMany({
        orderBy: {
            date: "desc"
        },
        take: 5
    });
}

// Busca todos os dados necessários para o Dashboard.
async function getDashboardData() {
    const [
        activesTotal,
        preventivesTotal,
        maintenanceEquipmentsTotal,
        recentServiceOrders
    ] = await Promise.all([
        getActiveEquipmentsTotal(),
        getPreventiveMaintenancesTotal(),
        getMaintenanceEquipmentsTotal(),
        getRecentServiceOrders()
    ]);

    return {
        activesTotal,
        preventivesTotal,
        maintenanceEquipmentsTotal,
        recentServiceOrders
    };
}

module.exports = {
    getActiveEquipmentsTotal,
    getPreventiveMaintenancesTotal,
    getMaintenanceEquipmentsTotal,
    getRecentServiceOrders,
    getDashboardData
};
