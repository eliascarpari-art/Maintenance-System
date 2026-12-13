
const dashboardService = require("../services/dashboardService");

// Busca todos os dados necessários para o Dashboard.
async function getDashboardData(req, res) {
    try {
        const dashboard = await dashboardService.getDashboardData();

        res.json(dashboard);

    } catch (error) {
        console.error("Erro ao buscar dados do Dashboard: ", error);

        res.status(500).json({
            message: "Erro ao buscar dados do Dashboard."
        });
    }
}

module.exports = {
    getDashboardData
};
