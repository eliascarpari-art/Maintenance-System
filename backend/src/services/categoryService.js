
const prisma = require("../database/prisma");

// Busca todas as categorias, ordenando da mais recente para a mais antiga.
async function getAllCategories() {
    return await prisma.category.findMany({
        orderBy: {
            id: "desc"
        }
    });
}

// Busca uma categoria pelo ID.
async function getCategoryById(id) {
    return await prisma.category.findUnique({
        where: {
            id
        }
    });
}

// Cadastra uma nova categoria.
async function createCategory(data) {
    return await prisma.category.create({
        data
    });
}

// Atualiza uma categoria existente.
async function updateCategory(id, data) {
    return await prisma.category.update({
        where: {
            id
        },
        data
    });
}

// Exclui uma categoria.
async function deleteCategory(id) {
    return await prisma.category.delete({
        where: {
            id
        }
    });
}

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
};
