const express = require("express");
const router = express.Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeRoles = require("../middlewares/authorizeRoles");

const {
    getMe,
    listUsers,
    updateUserRole,
    deleteUser
} = require("../controllers/userController");

router.use(authenticateToken);

// Retorna os dados do usuário autenticado.
router.get("/me", getMe);

// Lista todos os usuários (somente admin).
router.get("/", authorizeRoles("admin"), listUsers);

// Atualiza o perfil de um usuário (somente admin).
router.put("/:uid/role", authorizeRoles("admin"), updateUserRole);

// Exclui um usuário (somente admin).
router.delete("/:uid", authorizeRoles("admin"), deleteUser);

module.exports = router;