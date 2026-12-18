import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware";
import * as controller from "./registros.controller";

const router = Router();

/**
 * @swagger
 * /api/habitos/{habitoId}/registros:
 *   get:
 *     tags:
 *       - Registros
 *     summary: Listar
 *     parameters:
 *       - name: habitoId
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {type: array, items: {$ref: '#/components/schemas/RegistroHabito'}}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/habitos/:habitoId/registros", requireAuth, controller.getAll);

/**
 * @swagger
 * /api/habitos/{habitoId}/registros:
 *   post:
 *     tags:
 *       - Registros
 *     summary: Criar
 *     parameters:
 *       - name: habitoId
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: {schema: {$ref: '#/components/schemas/RegistroHabitoEntrada'}}
 *     responses:
 *       '201':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/RegistroHabito'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.post("/api/habitos/:habitoId/registros", requireAuth, controller.create);

/**
 * @swagger
 * /api/habitos/{habitoId}/registros/{id}:
 *   get:
 *     tags:
 *       - Registros
 *     summary: Consultar por ID
 *     parameters:
 *       - name: habitoId
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *       - name: id
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/RegistroHabito'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/habitos/:habitoId/registros/:id", requireAuth, controller.getById);

/**
 * @swagger
 * /api/habitos/{habitoId}/registros/{id}:
 *   put:
 *     tags:
 *       - Registros
 *     summary: Substituir
 *     parameters:
 *       - name: habitoId
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *       - name: id
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: {schema: {$ref: '#/components/schemas/RegistroHabitoEntrada'}}
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/RegistroHabito'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.put("/api/habitos/:habitoId/registros/:id", requireAuth, controller.update);

/**
 * @swagger
 * /api/habitos/{habitoId}/registros/{id}:
 *   delete:
 *     tags:
 *       - Registros
 *     summary: Excluir
 *     parameters:
 *       - name: habitoId
 *         in: path
 *         required: true
 *         schema: {type: integer, minimum: 1}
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
router.delete("/api/habitos/:habitoId/registros/:id", requireAuth, controller.remove);

export default router;
