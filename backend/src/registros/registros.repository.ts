import { pool } from "../db";
import { RegistroHabito, RegistroHabitoProps, RegistroHabitoRow } from "./registros.entity";

const recordFields = `id, habito_id AS "habitoId", data_hora AS "dataHora",
  quantidade::float8 AS quantidade, observacao`;
const ownedHabit = "SELECT id FROM habitos WHERE usuario_id=$1 AND id=$2";
const ownedRecord = `WHERE habito_id IN (${ownedHabit}) AND id=$3`;


async function one(sql: string, params: unknown[]) {
  const { rows } = await pool.query<RegistroHabitoRow>(sql, params);
  return rows.length ? new RegistroHabito(rows[0]) : null;
}

export async function findAll(usuarioId: number, habitoId: number) {
  const { rows } = await pool.query<RegistroHabitoRow>(
    `SELECT ${recordFields} FROM registros_habitos WHERE habito_id IN (${ownedHabit}) ORDER BY data_hora DESC,id DESC`, [usuarioId, habitoId]);
  return rows.map(row => new RegistroHabito(row));
}

export async function getById(usuarioId: number, habitoId: number, id: number) {
  return one(`SELECT ${recordFields} FROM registros_habitos ${ownedRecord}`, [usuarioId, habitoId, id]);
}

export async function save(usuarioId: number, habitoId: number, props: RegistroHabitoProps) {
  const { quantidade, observacao, dataHora } = props;
  return one(`INSERT INTO registros_habitos (habito_id,quantidade,observacao,data_hora)
    SELECT id,$3,$4,coalesce($5::timestamptz,now()) FROM (${ownedHabit}) h RETURNING ${recordFields}`,
    [usuarioId, habitoId, quantidade, observacao, dataHora]);
}

export async function update(usuarioId: number, habitoId: number, id: number, props: RegistroHabitoProps) {
  const { quantidade, observacao, dataHora } = props;
  return one(`UPDATE registros_habitos SET quantidade=$4,observacao=$5,data_hora=coalesce($6::timestamptz,data_hora)
    ${ownedRecord} RETURNING ${recordFields}`,
    [usuarioId, habitoId, id, quantidade, observacao, dataHora]);
}

export async function remove(usuarioId: number, habitoId: number, id: number) {
  const result = await pool.query(`DELETE FROM registros_habitos ${ownedRecord} RETURNING id`, [usuarioId, habitoId, id]);
  return result.rowCount === 1;
}
