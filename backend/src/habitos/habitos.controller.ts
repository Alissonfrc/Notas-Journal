import { Request, Response, NextFunction } from "express";
import { positiveId } from "../validation";
import { habit, day } from "../agenda";
import * as service from "./habitos.service";

/**
 * @swagger
 * components:
 *   schemas:
 *     HabitoEntrada:
 *       type: object
 *       required:
 *         - titulo
 *         - dataInicio
 *       properties:
 *         titulo: {type: string, maxLength: 200}
 *         descricao: {type: string, maxLength: 100000}
 *         horarioLembrete: {type: [string, 'null'], example: '08:30'}
 *         tipoRegistro: {type: string, enum: [check, discreto, continuo], description: "Check diário único, contagem inteira ou medida decimal. Para discreto e continuo informe tipo, metaDiaria e unidadeMedida."}
 *         tipo: {type: string, enum: [construir, abandonar]}
 *         status: {type: string, enum: [ativo, arquivado], default: ativo}
 *         unidadeMedida: {type: string, maxLength: 30}
 *         metaDiaria: {type: number, minimum: 0.001, maximum: 999999999.999, multipleOf: 0.001}
 *         dataInicio: {type: string, format: date}
 *         dataFim: {type: [string, 'null'], format: date}
 *     Habito:
 *       allOf:
 *         - {$ref: '#/components/schemas/HabitoEntrada'}
 *         - {type: object, properties: {id: {type: integer, minimum: 1}, usuarioId: {type: integer, minimum: 1}, criadoEm: {type: string, format: date-time}}, required: [id, usuarioId, criadoEm]}
 *     Progresso:
 *       type: object
 *       properties:
 *         habitoId: {type: integer, minimum: 1}
 *         data: {type: string, format: date}
 *         metaDiaria: {type: number, minimum: 0.001, maximum: 999999999.999, multipleOf: 0.001}
 *         total: {type: number}
 *         percentual: {type: number}
 */

export async function getAll(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.listAll(req.user!.id));
  } catch (error) { next(error); }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.create(req.user!.id, habit(req.body));
    res.location(req.path.replace(/\/$/, "") + "/" + result.id).status(201).json(result);
  } catch (error) { next(error); }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.getById(req.user!.id, positiveId(req.params.id)));
  } catch (error) { next(error); }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.update(req.user!.id, positiveId(req.params.id), habit(req.body)));
  } catch (error) { next(error); }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await service.remove(req.user!.id, positiveId(req.params.id));
    res.sendStatus(204);
  } catch (error) { next(error); }
}

export async function progress(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.progress(req.user!.id, positiveId(req.params.id), req.query.data === undefined ? null : day(req.query.data)));
  } catch (error) { next(error); }
}
