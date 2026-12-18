import "dotenv/config";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger";
import authRoutes from "./auth/auth.routes";
import usuariosRoutes from "./usuarios/usuarios.routes";
import tarefasRoutes from "./tarefas/tarefas.routes";
import habitosRoutes from "./habitos/habitos.routes";
import registrosRoutes from "./registros/registros.routes";
import notasRoutes from "./notas/notas.routes";
import { AppError } from "./errors/AppError";
import { errorHandler } from "./errors/errorHandler";

export const app = express();
app.disable("x-powered-by");
const origins = (process.env.CORS_ORIGINS ?? "http://localhost:5173,http://localhost:3000")
  .split(",").map(origin => origin.trim());
app.use((req,res,next) => {
  const origin = req.get("Origin");
  res.vary("Origin");
  if (origin && origins.includes(origin)) {
    res.set("Access-Control-Allow-Origin",origin);
    res.set("Access-Control-Allow-Headers","Authorization, Content-Type");
    res.set("Access-Control-Allow-Methods","GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
  }
  next();
});
app.use(express.json({ limit: "4mb" }));
app.get("/api-docs.json", (_req, res) => { res.json(swaggerSpec); });
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use(usuariosRoutes);
app.use(authRoutes);
app.use(notasRoutes);
app.use(tarefasRoutes);
app.use(habitosRoutes);
app.use(registrosRoutes);
app.use((_req, _res, next) => next(new AppError("A rota solicitada não existe.", 404, "ROUTE_NOT_FOUND")));
app.use(errorHandler);
