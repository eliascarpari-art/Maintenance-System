
const technicianService = require("../services/technicianService");

// Converte o parâmetro de rota em inteiro positivo.
function parseId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function isBlank(value) {
    return typeof value !== "string" || value.trim() === "";
}

// Valida e filtra os campos permitidos.
function buildTechnicianData(body, partial) {
    const source = body || {};
    const data = {};

    const requiredFields = [
        "name",
        "email",
        "phone",
        "specialty",
        "profile"
    ];

    for (const field of [
        "name",
        "email",
        "phone",
        "specialty",
        "profile",
        "status"
    ]) {
        if (source[field] === undefined) {
            if (!partial && requiredFields.includes(field)) {
                return {
                    error: `O campo ${field} é obrigatório.`
                };
            }
            continue;
        }

        if (field === "status") {
            if (typeof source[field] !== "boolean") {
                return {
                    error: "O campo status deve ser verdadeiro ou falso."
                };
            }

            data[field] = source[field];
            continue;
        }

        if (isBlank(source[field])) {
            return {
                error: `O campo ${field} deve ser um texto não vazio.`
            };
        }

        data[field] = source[field].trim();
    }

    // Validação básica do e-mail.
    if (data.email !== undefined) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        data.email = data.email.toLowerCase();

        if (!emailRegex.test(data.email)) {
            return {
                error: "Informe um e-mail válido."
            };
        }
    }

    if (partial && Object.keys(data).length === 0) {
        return {
            error: "Informe ao menos um campo para atualizar."
        };
    }

    return { data };
}

// Traduz erros do Prisma em respostas HTTP.
function handlePrismaError(error, res, action) {
    if (error.code === "P2025") {
        return res.status(404).json({
            message: "Técnico não encontrado."
        });
    }

    if (error.code === "P2002") {
        return res.status(409).json({
            message: "Este e-mail já está cadastrado."
        });
    }

    console.error(`Erro ao ${action} técnico:`, error);

    return res.status(500).json({
        message: `Erro ao ${action} técnico.`
    });
}

// Lista todos os técnicos.
async function getAllTechnicians(req, res) {
    try {
        const technicians = await technicianService.getAllTechnicians();
        res.json(technicians);
    } catch (error) {
        console.error("Erro ao buscar técnicos:", error);

        res.status(500).json({
            message: "Erro ao buscar técnicos."
        });
    }
}

// Busca um técnico pelo ID.
async function getTechnicianById(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de técnico inválido."
        });
    }

    try {
        const technician = await technicianService.getTechnicianById(id);

        if (!technician) {
            return res.status(404).json({
                message: "Técnico não encontrado."
            });
        }

        res.json(technician);
    } catch (error) {
        handlePrismaError(error, res, "buscar");
    }
}

// Cadastra um novo técnico.
async function createTechnician(req, res) {
    const { data, error } = buildTechnicianData(req.body, false);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const technician = await technicianService.createTechnician(data);

        res.status(201).json(technician);
    } catch (error) {
        handlePrismaError(error, res, "criar");
    }
}

// Atualiza um técnico existente.
async function updateTechnician(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de técnico inválido."
        });
    }

    const { data, error } = buildTechnicianData(req.body, true);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const technician = await technicianService.updateTechnician(id, data);

        res.json(technician);
    } catch (error) {
        handlePrismaError(error, res, "atualizar");
    }
}

// Exclui um técnico.
async function deleteTechnician(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de técnico inválido."
        });
    }

    try {
        await technicianService.deleteTechnician(id);

        res.status(204).send();
    } catch (error) {
        handlePrismaError(error, res, "excluir");
    }
}

module.exports = {
    getAllTechnicians,
    getTechnicianById,
    createTechnician,
    updateTechnician,
    deleteTechnician
};
