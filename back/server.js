import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import produitsRoutes from "./routes/produits.routes.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api", authRoutes);
app.use("/api/produits", produitsRoutes);

app.listen(3000, () => console.log("API démarrée sur http://localhost:3000"));
