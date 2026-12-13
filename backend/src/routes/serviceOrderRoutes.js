
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");
const authorizeRoles = require("../middlewares/authorizeRoles");

const {
    getAllServiceOrders,
    getServiceOrderById,
    createServiceOrder,
    updateServiceOrder,
    deleteServiceOrder
} = require("../controllers/serviceOrderController");

// Todas as rotas de ordens de serviço exigem ID Token válido.
router.use(authenticateToken);

// Leitura liberada a qualquer perfil autenticado.
router.get("/", getAllServiceOrders);
router.get("/:id", getServiceOrderById);

// Escrita restrita aos perfis admin e editor.
router.post("/", authorizeRoles("admin", "editor"), createServiceOrder);
router.put("/:id", authorizeRoles("admin", "editor"), updateServiceOrder);
router.delete("/:id", authorizeRoles("admin", "editor"), deleteServiceOrder);

module.exports = router;
