import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import * as controller from "./habitos.controller";

const router = Router();

/**
 * @swagger
 * /api/habitos:
 *   get:
 *     tags:
 *       - Hábitos
 *     summary: Listar
 *     parameters: []
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {type: array, items: {$ref: '#/components/schemas/Habito'}}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/habitos", requireAuth, controller.getAll);

/**
 * @swagger
 * /api/habitos:
 *   post:
 *     tags:
 *       - Hábitos
 *     summary: Criar
 *     parameters: []
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: {schema: {$ref: '#/components/schemas/HabitoEntrada'}}
 *     responses:
 *       '201':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Habito'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.post("/api/habitos", requireAuth, controller.create);

/**
 * @swagger
 * /api/habitos/{id}:
 *   get:
 *     tags:
 *       - Hábitos
 *     summary: Consultar por ID
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Habito'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/habitos/:id", requireAuth, controller.getById);

/**
 * @swagger
 * /api/habitos/{id}:
 *   put:
 *     tags:
 *       - Hábitos
 *     summary: Substituir
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: {schema: {$ref: '#/components/schemas/HabitoEntrada'}}
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Habito'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.put("/api/habitos/:id", requireAuth, controller.update);

/**
 * @swagger
 * /api/habitos/{id}:
 *   delete:
 *     tags:
 *       - Hábitos
 *     summary: Excluir
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '204':
 *         description: Excluído
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 *       '409':
 *         description: Existem notas vinculadas
 */
router.delete("/api/habitos/:id", requireAuth, controller.remove);

/**
 * @swagger
 * /api/habitos/{id}/progresso:
 *   get:
 *     tags:
 *       - Hábitos
 *     summary: Somar registros e calcular percentual da meta diária
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *       - name: data
 *         in: query
 *         schema: {type: string, format: date}
 *         description: Dia em São Paulo. Padrão de hoje.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Progresso'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/habitos/:id/progresso", requireAuth, controller.progress);

export default router;
