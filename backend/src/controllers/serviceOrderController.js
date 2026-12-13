
const serviceOrderService = require("../services/serviceOrderService");

// Converte o parâmetro de rota em inteiro positivo; retorna null se inválido.
function parseId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

// Valida os dados da ordem de serviço.
function buildServiceOrderData(body, partial) {
    const source = body || {};
    const data = {};

    const requiredFields = [
        "equipmentId",
        "technicianId",
        "description",
        "priority",
        "date",
        "status"
    ];

    // Valida os campos obrigatórios.
    for (const field of requiredFields) {
        if (source[field] === undefined) {
            if (!partial) {
                return {
                    error: `O campo ${field} é obrigatório.`
                };
            }

            continue;
        }

        if (
            (field === "equipmentId" || field === "technicianId") &&
            (!Number.isInteger(Number(source[field])) || Number(source[field]) <= 0)
        ) {
            return {
                error: `O campo ${field} deve ser um identificador válido.`
            };
        }

        if (
            (field === "description" || field === "priority" || field === "status") &&
            (typeof source[field] !== "string" || source[field].trim() === "")
        ) {
            return {
                error: `O campo ${field} deve ser um texto não vazio.`
            };
        }

        if (field === "date") {
            const date = new Date(source.date);

            if (source.date === "" || isNaN(date.getTime())) {
                return {
                    error: "O campo date deve conter uma data válida."
                };
            }

            data.date = date;
            continue;
        }

        if (field === "equipmentId" || field === "technicianId") {
            data[field] = Number(source[field]);
            continue;
        }

        if (
            field === "description" ||
            field === "priority" ||
            field === "status"
        ) {
            data[field] = source[field].trim();
        }
    }

    if (partial && Object.keys(data).length === 0) {
        return {
            error: "Informe ao menos um campo para atualizar."
        };
    }

    return { data };
}

// Traduz erros do Prisma em respostas HTTP em português.
function handlePrismaError(error, res, action) {
    if (error.code === "P2025") {
        return res.status(404).json({
            message: "Ordem de serviço não encontrada."
        });
    }

    console.error(`Erro ao ${action} ordem de serviço:`, error);

    return res.status(500).json({
        message: `Erro ao ${action} ordem de serviço.`
    });
}

// Lista todas as ordens de serviço.
async function getAllServiceOrders(req, res) {
    try {
        const serviceOrders = await serviceOrderService.getAllServiceOrders();

        res.json(serviceOrders);
    } catch (error) {
        console.error("Erro ao buscar ordens de serviço:", error);

        res.status(500).json({
            message: "Erro ao buscar ordens de serviço."
        });
    }
}

// Busca uma ordem de serviço pelo ID.
async function getServiceOrderById(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de ordem de serviço inválido."
        });
    }

    try {
        const serviceOrder = await serviceOrderService.getServiceOrderById(id);

        if (!serviceOrder) {
            return res.status(404).json({
                message: "Ordem de serviço não encontrada."
            });
        }

        res.json(serviceOrder);
    } catch (error) {
        handlePrismaError(error, res, "buscar");
    }
}

// Busca todas as ordens de serviço vinculadas a um equipamento.
async function getServiceOrdersByEquipment(req, res) {
    const equipmentId = parseId(req.params.equipmentId);

    if (equipmentId === null) {
        return res.status(400).json({
            message: "Identificador de equipamento inválido."
        });
    }

    try {
        const serviceOrders =
            await serviceOrderService.getServiceOrdersByEquipment(equipmentId);

        res.json(serviceOrders);
    } catch (error) {
        console.error("Erro ao buscar histórico do equipamento:", error);

        res.status(500).json({
            message: "Erro ao buscar histórico do equipamento."
        });
    }
}

// Cadastra uma nova ordem de serviço.
async function createServiceOrder(req, res) {
    const { data, error } = buildServiceOrderData(req.body, false);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const serviceOrder = await serviceOrderService.createServiceOrder(data);

        res.status(201).json(serviceOrder);
    } catch (error) {
        handlePrismaError(error, res, "criar");
    }
}

// Atualiza uma ordem de serviço existente.
async function updateServiceOrder(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de ordem de serviço inválido."
        });
    }

    const { data, error } = buildServiceOrderData(req.body, true);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const serviceOrder = await serviceOrderService.updateServiceOrder(id, data);

        res.json(serviceOrder);
    } catch (error) {
        handlePrismaError(error, res, "atualizar");
    }
}

// Exclui uma ordem de serviço.
async function deleteServiceOrder(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de ordem de serviço inválido."
        });
    }

    try {
        await serviceOrderService.deleteServiceOrder(id);

        res.status(204).send();
    } catch (error) {
        handlePrismaError(error, res, "excluir");
    }
}

module.exports = {
    getAllServiceOrders,
    getServiceOrderById,
    getServiceOrdersByEquipment,
    createServiceOrder,
    updateServiceOrder,
    deleteServiceOrder
};
