
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middlewares/authenticateToken");

const {
    getDashboardData
} = require("../controllers/dashboardController");

// Todas as rotas do Dashboard exigem ID Token válido.
router.use(authenticateToken);

// Leitura do Dashboard liberada a qualquer perfil autenticado.
router.get("/", getDashboardData);

module.exports = router;
