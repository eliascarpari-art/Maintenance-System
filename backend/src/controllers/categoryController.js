
const categoryService = require("../services/categoryService");

// Converte o parâmetro de rota em inteiro positivo; retorna null se inválido.
function parseId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

// Valida o nome da categoria.
function buildCategoryData(body, partial) {
    const source = body || {};
    const data = {};

    if (source.name === undefined) {
        if (!partial) {
            return { error: "O campo name é obrigatório." };
        }
    } else {
        if (typeof source.name !== "string" || source.name.trim() === "") {
            return {
                error: "O campo name deve ser um texto não vazio."
            };
        }

        data.name = source.name.trim();
    }

    if (partial && Object.keys(data).length === 0) {
        return { error: "Informe ao menos um campo para atualizar." };
    }

    return { data };
}

// Traduz erros do Prisma em respostas HTTP em português.
function handlePrismaError(error, res, action) {
    if (error.code === "P2025") {
        return res.status(404).json({
            message: "Categoria não encontrada."
        });
    }

    if (error.code === "P2002") {
        return res.status(409).json({
            message: "Já existe uma categoria com este nome."
        });
    }

    console.error(`Erro ao ${action} categoria:`, error);

    return res.status(500).json({
        message: `Erro ao ${action} categoria.`
    });
}

// Lista todas as categorias.
async function getAllCategories(req, res) {
    try {
        const categories = await categoryService.getAllCategories();
        res.json(categories);
    } catch (error) {
        console.error("Erro ao buscar categorias:", error);

        res.status(500).json({
            message: "Erro ao buscar categorias."
        });
    }
}

// Busca uma categoria pelo ID.
async function getCategoryById(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de categoria inválido."
        });
    }

    try {
        const category = await categoryService.getCategoryById(id);

        if (!category) {
            return res.status(404).json({
                message: "Categoria não encontrada."
            });
        }

        res.json(category);
    } catch (error) {
        handlePrismaError(error, res, "buscar");
    }
}

// Cadastra uma nova categoria.
async function createCategory(req, res) {
    const { data, error } = buildCategoryData(req.body, false);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const category = await categoryService.createCategory(data);

        res.status(201).json(category);
    } catch (error) {
        handlePrismaError(error, res, "criar");
    }
}

// Atualiza uma categoria existente.
async function updateCategory(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de categoria inválido."
        });
    }

    const { data, error } = buildCategoryData(req.body, true);

    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const category = await categoryService.updateCategory(id, data);

        res.json(category);
    } catch (error) {
        handlePrismaError(error, res, "atualizar");
    }
}

// Exclui uma categoria.
async function deleteCategory(req, res) {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            message: "Identificador de categoria inválido."
        });
    }

    try {
        await categoryService.deleteCategory(id);

        res.status(204).send();
    } catch (error) {
        handlePrismaError(error, res, "excluir");
    }
}

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
};
