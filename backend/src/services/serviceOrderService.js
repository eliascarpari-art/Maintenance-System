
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

// Cadastra uma nova ordem de serviço.
async function createServiceOrder(data) {
    return await prisma.serviceOrder.create({
        data
    });
}

// Atualiza uma ordem de serviço existente.
async function updateServiceOrder(id, data) {
    return await prisma.serviceOrder.update({
        where: {
            id
        },
        data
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
    createServiceOrder,
    updateServiceOrder,
    deleteServiceOrder
};
