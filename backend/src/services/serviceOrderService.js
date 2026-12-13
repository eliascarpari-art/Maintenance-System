
const prisma = require("../database/prisma");

// Busca todas as ordens de serviço, ordenando da mais recente para a mais antiga.
async function getAllServiceOrders() {
    return await prisma.serviceOrder.findMany({
        orderBy: {
            id: "desc"
        }
    });
}

// Busca uma ordem de serviço pelo ID.
async function getServiceOrderById(id) {
    return await prisma.serviceOrder.findUnique({
        where: {
            id
        }
    });
}

// Busca todas as ordens de serviço vinculadas a um equipamento,
// incluindo o nome do técnico responsável.
async function getServiceOrdersByEquipment(equipmentId) {
    const serviceOrders = await prisma.serviceOrder.findMany({
        where: {
            equipmentId
        },
        orderBy: {
            date: "desc"
        }
    });

    const technicianIds = [
        ...new Set(serviceOrders.map(order => order.technicianId))
    ];

    const technicians = await prisma.technician.findMany({
        where: {
            id: {
                in: technicianIds
            }
        },
        select: {
            id: true,
            name: true
        }
    });

    return serviceOrders.map(order => {
        const technician = technicians.find(
            technician => technician.id === order.technicianId
        );

        return {
            ...order,
            technicianName: technician
                ? technician.name
                : "Técnico não encontrado"
        };
    });
}

// Cadastra uma nova ordem de serviço.
async function createServiceOrder(data) {
    return await prisma.serviceOrder.create({
        data
    });
}

// Atualiza uma ordem de serviço existente.
async function updateServiceOrder(id, data) {
    const updateData = { ...data };

    if (data.status === "Concluída") {
        updateData.completedAt = new Date();
    } else if (data.status) {
        updateData.completedAt = null;
    }

    return await prisma.serviceOrder.update({
        where: {
            id
        },
        data: updateData
    });
}

// Exclui uma ordem de serviço.
async function deleteServiceOrder(id) {
    return await prisma.serviceOrder.delete({
        where: {
            id
        }
    });
}

module.exports = {
    getAllServiceOrders,
    getServiceOrderById,
    getServiceOrdersByEquipment,
    createServiceOrder,
    updateServiceOrder,
    deleteServiceOrder
};
