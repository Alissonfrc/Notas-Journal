import { Request, Response, NextFunction } from "express";
import { positiveId } from "../validation";
import { entry } from "../agenda";
import * as service from "./registros.service";

/**
 * @swagger
 * components:
 *   schemas:
 *     RegistroHabitoEntrada:
 *       type: object
 *       required:
 *         - quantidade
 *       properties:
 *         quantidade: {type: number, minimum: 0.00001, maximum: 999999999.99999, multipleOf: 0.00001}
 *         observacao: {type: [string, 'null'], maxLength: 10000}
 *         dataHora: {type: string, format: date-time, description: Omitir usa agora na criação e preserva o instante na edição.}
 *     RegistroHabito:
 *       allOf:
 *         - {$ref: '#/components/schemas/RegistroHabitoEntrada'}
 *         - {type: object, properties: {id: {type: integer, minimum: 1}, habitoId: {type: integer, minimum: 1}}, required: [id, habitoId]}
 */

export async function getAll(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.listAll(req.user!.id, positiveId(req.params.habitoId)));
  } catch (error) { next(error); }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.create(req.user!.id, positiveId(req.params.habitoId), entry(req.body));
    res.location(req.path.replace(/\/$/, "") + "/" + result.id).status(201).json(result);
  } catch (error) { next(error); }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.getById(req.user!.id, positiveId(req.params.habitoId), positiveId(req.params.id)));
  } catch (error) { next(error); }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.update(req.user!.id, positiveId(req.params.habitoId), positiveId(req.params.id), entry(req.body)));
  } catch (error) { next(error); }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await service.remove(req.user!.id, positiveId(req.params.habitoId), positiveId(req.params.id));
    res.sendStatus(204);
  } catch (error) { next(error); }
}
