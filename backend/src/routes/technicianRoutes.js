
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");
const authorizeRoles = require("../middlewares/authorizeRoles");

const {
    getAllTechnicians,
    getTechnicianById,
    createTechnician,
    updateTechnician,
    deleteTechnician
} = require("../controllers/technicianController");

// Todas as rotas exigem ID Token válido.
router.use(authenticateToken);

// Leitura liberada para qualquer perfil autenticado.
router.get("/", getAllTechnicians);
router.get("/:id", getTechnicianById);

// Escrita restrita aos perfis admin e editor.
router.post("/", authorizeRoles("admin", "editor"), createTechnician);
router.put("/:id", authorizeRoles("admin", "editor"), updateTechnician);
router.delete("/:id", authorizeRoles("admin", "editor"), deleteTechnician);

module.exports = router;
