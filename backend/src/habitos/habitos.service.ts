import { AppError } from "../errors/AppError";
import { HabitoProps } from "./habitos.entity";
import * as repository from "./habitos.repository";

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

export async function create(usuarioId: number, props: HabitoProps) {
  return required(await repository.save(usuarioId, props));
}

export async function update(usuarioId: number, id: number, props: HabitoProps) {
  return required(await repository.update(usuarioId, id, props));
}

export async function remove(usuarioId: number, id: number) {
  try {
    if (!await repository.remove(usuarioId, id)) throw new AppError("Recurso não encontrado.", 404, "NOT_FOUND");
  } catch (error) {
    if ((error as { constraint?: string }).constraint === "notas_habito_usuario_fk")
      throw new AppError("Desvincule as notas antes de excluir o hábito.", 409, "HABIT_IN_USE");
    throw error;
  }
}

export async function progress(usuarioId: number, id: number, date: string | null) {
  return required(await repository.progress(usuarioId, id, date));
}
