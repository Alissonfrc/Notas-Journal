import { pool } from "../db";
import { Tarefa, TarefaProps, TarefaRow } from "./tarefas.entity";

const taskFields = `id, titulo, descricao, status, data_prevista AS "dataPrevista",
  data_conclusao AS "dataConclusao", horario_lembrete AS "horarioLembrete",
  criado_em AS "criadoEm", usuario_id AS "usuarioId"`;
const owned = "FROM tarefas WHERE usuario_id=$1";

async function one(sql: string, params: unknown[]) {
  const { rows } = await pool.query<TarefaRow>(sql, params);
  return rows.length ? new Tarefa(rows[0]) : null;
}

export async function findAll(usuarioId: number) {
  const { rows } = await pool.query<TarefaRow>(
    `SELECT ${taskFields} ${owned} ORDER BY id DESC`, [usuarioId]);
  return rows.map(row => new Tarefa(row));
}

export async function getById(usuarioId: number, id: number) {
  return one(`SELECT ${taskFields} ${owned} AND id=$2`, [usuarioId, id]);
}

export async function save(usuarioId: number, props: TarefaProps) {
  const { titulo, descricao, status, dataPrevista, horarioLembrete } = props;
  return one(`INSERT INTO tarefas
    (usuario_id,titulo,descricao,status,data_prevista,horario_lembrete,data_conclusao)
    VALUES ($1,$2,$3,$4,$5,$6,CASE WHEN $4::varchar='concluida' THEN now() END)
    RETURNING ${taskFields}`,
    [usuarioId, titulo, descricao, status, dataPrevista, horarioLembrete]);
}

export async function update(usuarioId: number, id: number, props: TarefaProps) {
  const { titulo, descricao, status, dataPrevista, horarioLembrete } = props;
  return one(`UPDATE tarefas SET titulo=$3,descricao=$4,status=$5,data_prevista=$6,
    horario_lembrete=$7,data_conclusao=CASE WHEN $5::varchar='concluida' THEN coalesce(data_conclusao,now()) END
    WHERE usuario_id=$1 AND id=$2 RETURNING ${taskFields}`,
    [usuarioId, id, titulo, descricao, status, dataPrevista, horarioLembrete]);
}

export async function remove(usuarioId: number, id: number) {
  const result = await pool.query(`DELETE ${owned} AND id=$2 RETURNING id`, [usuarioId, id]);
  return result.rowCount === 1;
}
