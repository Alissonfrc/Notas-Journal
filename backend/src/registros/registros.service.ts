import { AppError } from "../errors/AppError";
import { RegistroHabitoProps } from "./registros.entity";
import * as repository from "./registros.repository";
import * as habitos from "../habitos/habitos.service";

function required<T>(value: T | null): T {
  if (value === null) throw new AppError("Recurso não encontrado.", 404, "NOT_FOUND");
  return value;
}

export async function listAll(usuarioId: number, habitoId: number) {
  await habitos.getById(usuarioId, habitoId);
  return repository.findAll(usuarioId, habitoId);
}

export async function getById(usuarioId: number, habitoId: number, id: number) {
  return required(await repository.getById(usuarioId, habitoId, id));
}

export async function create(usuarioId: number, habitoId: number, props: RegistroHabitoProps) {
  return required(await repository.save(usuarioId, habitoId, props));
}

export async function update(usuarioId: number, habitoId: number, id: number, props: RegistroHabitoProps) {
  return required(await repository.update(usuarioId, habitoId, id, props));
}

export async function remove(usuarioId: number, habitoId: number, id: number) {
  if (!await repository.remove(usuarioId, habitoId, id)) throw new AppError("Recurso não encontrado.", 404, "NOT_FOUND");
}
