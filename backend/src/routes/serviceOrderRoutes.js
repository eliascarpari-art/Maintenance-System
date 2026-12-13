
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");
const authorizeRoles = require("../middlewares/authorizeRoles");

const {
    getAllServiceOrders,
    getServiceOrderById,
    getServiceOrdersByEquipment,
    createServiceOrder,
    updateServiceOrder,
    deleteServiceOrder
} = require("../controllers/serviceOrderController");

// Todas as rotas exigem autenticação.
router.use(authenticateToken);

// Leitura liberada a qualquer perfil autenticado.
router.get("/", getAllServiceOrders);

// Histórico de ordens de serviço por equipamento.
router.get("/equipment/:equipmentId", getServiceOrdersByEquipment);

// Consulta de uma ordem específica.
router.get("/:id", getServiceOrderById);

// Admin, editor e visualizador podem gerenciar ordens de serviço.
router.post("/", authorizeRoles("admin", "editor", "viewer"), createServiceOrder);
router.put("/:id", authorizeRoles("admin", "editor", "viewer"), updateServiceOrder);
router.delete("/:id", authorizeRoles("admin", "editor", "viewer"), deleteServiceOrder);

module.exports = router;
