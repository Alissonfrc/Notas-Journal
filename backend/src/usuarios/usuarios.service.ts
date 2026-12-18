import bcrypt from "bcrypt";
import { AppError } from "../errors/AppError";
import * as repository from "./usuarios.repository";

export async function create(nome: string, email: string, senha: string) {
  try {
    const senhaHash = await bcrypt.hash(senha, 12);
    return await repository.create({ nome, email, senhaHash });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError("Este e-mail já está cadastrado.", 409, "EMAIL_ALREADY_EXISTS");
    }
    throw error;
  }
}

function missing() {
  return new AppError("Conta não encontrada.",404,"NOT_FOUND");
}

export async function profile(id: number) {
  const user = await repository.findById(id);
  if (!user) throw missing();
  return user;
}

export async function update(id: number, nome: string, email: string, senha?: string) {
  try {
    const user = await repository.update(id,nome,email,senha ? await bcrypt.hash(senha,12) : undefined);
    if (!user) throw missing();
    return user;
  } catch (error) {
    if ((error as {code?: string}).code === "23505")
      throw new AppError("Este e-mail já está cadastrado.",409,"EMAIL_ALREADY_EXISTS");
    throw error;
  }
}

export async function remove(id: number) {
  if (!await repository.remove(id)) throw missing();
}
