import { Request, Response, NextFunction } from "express";
import { positiveId } from "../validation";
import { task } from "../agenda";
import * as service from "./tarefas.service";

/**
 * @swagger
 * components:
 *   schemas:
 *     TarefaEntrada:
 *       type: object
 *       required:
 *         - titulo
 *       properties:
 *         titulo: {type: string, maxLength: 200}
 *         descricao: {type: string, maxLength: 100000}
 *         horarioLembrete: {type: [string, 'null'], example: '08:30'}
 *         status: {type: string, enum: [pendente, em_andamento, concluida], default: pendente}
 *         dataPrevista: {type: [string, 'null'], format: date-time}
 *     Tarefa:
 *       allOf:
 *         - {$ref: '#/components/schemas/TarefaEntrada'}
 *         - {type: object, properties: {id: {type: integer, minimum: 1}, usuarioId: {type: integer, minimum: 1}, criadoEm: {type: string, format: date-time}, dataConclusao: {type: [string, 'null'], format: date-time}}, required: [id, usuarioId, criadoEm, dataConclusao]}
 */

export async function getAll(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.listAll(req.user!.id));
  } catch (error) { next(error); }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.create(req.user!.id, task(req.body));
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
    res.json(await service.update(req.user!.id, positiveId(req.params.id), task(req.body)));
  } catch (error) { next(error); }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await service.remove(req.user!.id, positiveId(req.params.id));
    res.sendStatus(204);
  } catch (error) { next(error); }
}
