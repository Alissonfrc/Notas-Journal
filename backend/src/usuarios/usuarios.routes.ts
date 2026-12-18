import { requireAuth } from "../auth/auth.middleware";
import { Router } from "express";
import * as controller from "./usuarios.controller";

const router = Router();
/**
 * @swagger
 * /api/usuarios:
 *   post:
 *     summary: Cadastra um usuário para fazer login
 *     tags: [Usuários]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/Cadastro' }
 *     responses:
 *       '201':
 *         description: Usuário cadastrado sem exposição da senha
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Usuario' }
 *       '400': { $ref: '#/components/responses/BadRequest' }
 *       '409': { description: E-mail já cadastrado }
 */
router.post("/api/usuarios", controller.create);

/**
 * @swagger
 * /api/usuarios/me:
 *   get:
 *     tags:
 *       - Usuários
 *     summary: Consultar minha conta
 *     parameters: []
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Usuario'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/api/usuarios/me", requireAuth, controller.profile);

/**
 * @swagger
 * /api/usuarios/me:
 *   put:
 *     tags:
 *       - Usuários
 *     summary: Editar minha conta e opcionalmente trocar senha
 *     parameters: []
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json: {schema: {$ref: '#/components/schemas/UsuarioEdicao'}}
 *     responses:
 *       '200':
 *         description: Sucesso
 *         content: {application/json: {schema: {$ref: '#/components/schemas/Usuario'}}}
 *       '400':
 *         $ref: '#/components/responses/BadRequest'
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '404':
 *         $ref: '#/components/responses/NotFound'
 *       '409':
 *         description: E-mail em uso
 */
router.put("/api/usuarios/me", requireAuth, controller.update);

/**
 * @swagger
 * /api/usuarios/me:
 *   delete:
 *     tags:
 *       - Usuários
 *     summary: Excluir minha conta e todos os dados associados
 *     parameters: []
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
router.delete("/api/usuarios/me", requireAuth, controller.remove);

export default router;
