import { AppError } from "../errors/AppError";
import { TarefaProps } from "./tarefas.entity";
import * as repository from "./tarefas.repository";

function required<T>(value: T | null): T {
  if (value === null) throw new AppError("Recurso não encontrado.", 404, "NOT_FOUND");
  return value;
}

export async function listAll(usuarioId: number) {
  return repository.findAll(usuarioId);
}

export async function getById(usuarioId: number, id: number) {
  return required(await repository.getById(usuarioId, id));
}

export async function create(usuarioId: number, props: TarefaProps) {
  return required(await repository.save(usuarioId, props));
}

export async function update(usuarioId: number, id: number, props: TarefaProps) {
  return required(await repository.update(usuarioId, id, props));
}

export async function remove(usuarioId: number, id: number) {
  if (!await repository.remove(usuarioId, id)) throw new AppError("Recurso não encontrado.", 404, "NOT_FOUND");
}
