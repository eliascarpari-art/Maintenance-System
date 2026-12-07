
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");
const authorizeRoles = require("../middlewares/authorizeRoles");

const {
    getAllLocations,
    getLocationById,
    createLocation,
    updateLocation,
    deleteLocation
} = require("../controllers/locationController");

// Todas as rotas exigem ID Token válido.
router.use(authenticateToken);

// Leitura liberada para qualquer perfil autenticado.
router.get("/", getAllLocations);
router.get("/:id", getLocationById);

// Escrita restrita aos perfis admin e editor.
router.post("/", authorizeRoles("admin", "editor"), createLocation);
router.put("/:id", authorizeRoles("admin", "editor"), updateLocation);
router.delete("/:id", authorizeRoles("admin", "editor"), deleteLocation);

module.exports = router;
