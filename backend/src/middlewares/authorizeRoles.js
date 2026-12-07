// Permite o acesso apenas aos perfis informados (usa req.user definido por authenticateToken).
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Você não tem permissão para realizar esta ação."
            });
        }
        next();
    };
}

module.exports = authorizeRoles;
