
const express = require("express");
const cors = require("cors");
const equipmentRoutes = require("./routes/equipmentRoutes");
const userRoutes = require("./routes/userRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const locationRoutes = require("./routes/locationRoutes");
const technicianRoutes = require("./routes/technicianRoutes");
const serviceOrderRoutes = require("./routes/serviceOrderRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

const allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://maintenance-system-e68c9.web.app",
    "https://maintenance-system-lwak.onrender.com",
    ...(process.env.CORS_ORIGINS || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
];

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

app.use("/equipments", equipmentRoutes);// vai para a equipamentRoutes
app.use("/users", userRoutes);
app.use("/categories", categoryRoutes);
app.use("/locations", locationRoutes);
app.use("/technicians", technicianRoutes);
app.use("/service-orders", serviceOrderRoutes);
app.use("/dashboard", dashboardRoutes);

// Rota não encontrada.
app.use((req, res) => {
    res.status(404).json({ message: "Rota não encontrada." });
});

// Tratamento global de erros.
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "JSON inválido na requisição." });
    }
    console.error("Erro não tratado:", err);
    res.status(500).json({ message: "Erro interno do servidor." });
});

module.exports = app;
