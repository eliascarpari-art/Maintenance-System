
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

// // Busca a quantidade de equipamentos em manutenção.
// async function getMaintenanceEquipmentsTotal() {
//     return await prisma.equipment.count({
//         where: {
//             status: "maintenance"
//         }
//     });
    
// }

async function getMaintenanceEquipmentsTotal() {

    const equipments = await prisma.equipment.findMany({
        select: {
            id: true,
            name: true,
            status: true
        }
    });

    console.log("STATUS DOS EQUIPAMENTOS:");

    console.table(equipments);

    const total = await prisma.equipment.count({
        where: {
            status: "maintenance"
        }
    });

    console.log("Total em manutenção:", total);

    return total;
}


// Busca todos os dados necessários para o Dashboard.
async function getDashboardData() {
    const [
        activesTotal,
        preventivesTotal,
        maintenanceEquipmentsTotal,
    ] = await Promise.all([
        getActiveEquipmentsTotal(),
        getPreventiveMaintenancesTotal(),
        getMaintenanceEquipmentsTotal()
    ]);

    return {
        activesTotal,
        preventivesTotal,
        maintenanceEquipmentsTotal
    };
}

module.exports = {
    getActiveEquipmentsTotal,
    getPreventiveMaintenancesTotal,
    getMaintenanceEquipmentsTotal,
    getDashboardData
};
