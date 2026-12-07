
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");
const authorizeRoles = require("../middlewares/authorizeRoles");

const {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
} = require("../controllers/categoryController");

// Todas as rotas de categorias exigem ID Token válido.
router.use(authenticateToken);

// Leitura liberada a qualquer perfil autenticado.
router.get("/", getAllCategories);
router.get("/:id", getCategoryById);

// Escrita restrita aos perfis admin e editor.
router.post("/", authorizeRoles("admin", "editor"), createCategory);
router.put("/:id", authorizeRoles("admin", "editor"), updateCategory);
router.delete("/:id", authorizeRoles("admin", "editor"), deleteCategory);

module.exports = router;
