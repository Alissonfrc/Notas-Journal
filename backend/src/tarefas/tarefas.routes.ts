import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import * as controller from "./tarefas.controller";

const router = Router();

/**
 * @swagger
 * /api/tarefas:
 *   get:
 *     tags:
 *       - Tarefas
 *     summary: Listar
 *     parameters: []
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {type: array, items: {$ref: '#/components/schemas/Tarefa'}}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/tarefas", requireAuth, controller.getAll);

/**
 * @swagger
 * /api/tarefas:
 *   post:
 *     tags:
 *       - Tarefas
 *     summary: Criar
 *     parameters: []
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: {schema: {$ref: '#/components/schemas/TarefaEntrada'}}
 *     responses:
 *       '201':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Tarefa'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.post("/api/tarefas", requireAuth, controller.create);

/**
 * @swagger
 * /api/tarefas/{id}:
 *   get:
 *     tags:
 *       - Tarefas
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
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Tarefa'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/tarefas/:id", requireAuth, controller.getById);

/**
 * @swagger
 * /api/tarefas/{id}:
 *   put:
 *     tags:
 *       - Tarefas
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
 *         application/json: {schema: {$ref: '#/components/schemas/TarefaEntrada'}}
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Tarefa'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.put("/api/tarefas/:id", requireAuth, controller.update);

/**
 * @swagger
 * /api/tarefas/{id}:
 *   delete:
 *     tags:
 *       - Tarefas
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
 */
router.delete("/api/tarefas/:id", requireAuth, controller.remove);

export default router;
