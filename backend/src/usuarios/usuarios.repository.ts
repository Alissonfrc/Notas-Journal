import { pool } from "../db";
import { Usuario, UsuarioProps } from "./usuarios.entity";

interface UsuarioRow { id: number; nome: string; email: string; senha_hash: string; criado_em: Date }
function fromRow(row: UsuarioRow) {
  return new Usuario({ nome: row.nome, email: row.email, senhaHash: row.senha_hash }, row.id, row.criado_em);
}

export async function findByEmail(email: string) {
  const result = await pool.query<UsuarioRow>("SELECT * FROM usuario WHERE email = $1", [email]);
  return result.rows[0] ? fromRow(result.rows[0]) : null;
}

export async function create(props: UsuarioProps) {
  const result = await pool.query<UsuarioRow>(
    "INSERT INTO usuario (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING *",
    [props.nome, props.email, props.senhaHash],
  );
  return fromRow(result.rows[0]);
}

export async function findById(id: number) {
  const {rows} = await pool.query<UsuarioRow>("SELECT * FROM usuario WHERE id=$1",[id]);
  return rows.length ? fromRow(rows[0]) : null;
}

export async function update(id: number, nome: string, email: string, hash?: string) {
  const {rows} = await pool.query<UsuarioRow>(
    "UPDATE usuario SET nome=$2,email=$3,senha_hash=coalesce($4,senha_hash) WHERE id=$1 RETURNING *",
    [id,nome,email,hash]);
  return rows.length ? fromRow(rows[0]) : null;
}

export async function remove(id: number) {
  return (await pool.query("DELETE FROM usuario WHERE id=$1",[id])).rowCount;
}
