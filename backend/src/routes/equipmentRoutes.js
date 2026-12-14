const upload = require("../middlewares/upload");
const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeRoles = require("../middlewares/authorizeRoles");
const {
    getAllEquipments,
    getEquipmentById,
    createEquipment,
    updateEquipment,
    deleteEquipment
} = require("../controllers/equipmentController");

// Todas as rotas de equipamentos exigem ID Token válido.
router.use(authenticateToken);

router.get("/", getAllEquipments);// procura todos os equipamentos no controller
router.get("/:id", getEquipmentById);
// Escrita restrita aos perfis admin e editor; leitura liberada a qualquer perfil.
router.post("/", authorizeRoles("admin", "editor"), upload.single("photo"), createEquipment);

router.put("/:id", authorizeRoles("admin", "editor"), upload.single("photo"), updateEquipment);
router.delete("/:id", authorizeRoles("admin", "editor"), deleteEquipment);

module.exports = router;
