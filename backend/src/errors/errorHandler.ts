import { ErrorRequestHandler } from "express";
import { AppError } from "./AppError";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err?.code === "P1001" || err?.code === "P1002") {
    res.status(err.code === "P1001" ? 400 : 409).json({error:{code:"INVALID_HABIT_ENTRY",message:err.message}});
    return;
  }
  if (err?.constraint === "habitos_tipo_registro_valido") {
    res.status(400).json({error:{code:"INVALID_HABIT_TYPE",message:"A meta é incompatível com o tipo de registro."}});
    return;
  }
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "JSON inválido." } });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Corpo da requisição excede 4 MB." } });
    return;
  }
  console.error("Erro interno:", err instanceof Error ? err.message : "Erro desconhecido");
  res.status(500).json({ error: { code: "INTERNAL_SERVER_ERROR", message: "Ocorreu um erro interno no servidor." } });
};
