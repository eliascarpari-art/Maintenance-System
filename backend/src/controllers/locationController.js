
const locationService = require("../services/locationService");

// Converte o parâmetro de rota em inteiro positivo.
function parseId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function isBlank(value) {
    return typeof value !== "string" || value.trim() === "";
}

// Valida e filtra os campos permitidos.
function buildLocationData(body, partial) {
    const source = body || {};
    const data = {};

    const requiredFields = [
        "name",
        "cep",
        "street",
        "number",
        "neighborhood",
        "city",
        "uf"
    ];

    for (const field of [
        "name",
        "cep",
        "street",
        "number",
        "complement",
        "neighborhood",
        "city",
        "uf"
    ]) {
        if (source[field] === undefined) {
            if (!partial && requiredFields.includes(field)) {
                return {
                    error: `O campo ${field} é obrigatório.`
                };
            }
            continue;
        }

        if (field === "complement" &&
            (source[field] === null || source[field].trim() === "")) {
            data[field] = null;
            continue;
        }

        if (isBlank(source[field])) {
            return {
                error: `O campo ${field} deve ser um texto não vazio.`
            };
        }

        data[field] = source[field].trim();
    }

    // Validação do CEP: aceita 89801000 ou 89801-000.
    if (data.cep !== undefined) {
        const cep = data.cep.replace(/\D/g, "");

        if (!/^\d{8}$/.test(cep)) {
            return {
                error: "Informe um CEP válido com 8 números."
            };
        }

        data.cep = cep;
    }

    // UF deve conter exatamente duas letras.
    if (data.uf !== undefined) {
        data.uf = data.uf.toUpperCase();

        if (!/^[A-Z]{2}$/.test(data.uf)) {
            return {
                error: "A UF deve conter exatamente duas letras."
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
            message: "Local não encontrado."
        });
    }

    console.error(`Erro ao ${action} local:`, error);

    return res.status(500).json({
        message: `Erro ao ${action} local.`
    });
}

// Lista todos os locais.
async function getAllLocations(req, res) {
    try {
        const locations = await locationService.getAllLocations();
        res.json(locations);
    } catch (error) {
        console.error("Erro ao buscar locais:", error);

        res.status(500).json({
            message: "Erro ao buscar locais."
        });
    }
}

// Busca um local pelo ID.
async function getLocationById(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de local inválido."
        });
    }

    try {
        const location = await locationService.getLocationById(id);

        if (!location) {
            return res.status(404).json({
                message: "Local não encontrado."
            });
        }

        res.json(location);
    } catch (error) {
        handlePrismaError(error, res, "buscar");
    }
}

// Cadastra um novo local.
async function createLocation(req, res) {
    const { data, error } = buildLocationData(req.body, false);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const location = await locationService.createLocation(data);

        res.status(201).json(location);
    } catch (error) {
        handlePrismaError(error, res, "criar");
    }
}

// Atualiza um local existente.
async function updateLocation(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de local inválido."
        });
    }

    const { data, error } = buildLocationData(req.body, true);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const location = await locationService.updateLocation(id, data);

        res.json(location);
    } catch (error) {
        handlePrismaError(error, res, "atualizar");
    }
}

// Exclui um local.
async function deleteLocation(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de local inválido."
        });
    }

    try {
        await locationService.deleteLocation(id);

        res.status(204).send();
    } catch (error) {
        handlePrismaError(error, res, "excluir");
    }
}

module.exports = {
    getAllLocations,
    getLocationById,
    createLocation,
    updateLocation,
    deleteLocation
};
