import { pool } from "../db";
import { Habito, HabitoProps, HabitoRow } from "./habitos.entity";

const habitFields = `id, titulo, descricao, tipo, tipo_registro AS "tipoRegistro", status, unidade_medida AS "unidadeMedida",
  meta_diaria::float8 AS "metaDiaria", data_inicio::text AS "dataInicio", data_fim::text AS "dataFim",
  horario_lembrete AS "horarioLembrete", criado_em AS "criadoEm", usuario_id AS "usuarioId"`;
const owned = "FROM habitos WHERE usuario_id=$1";

async function one(sql: string, params: unknown[]) {
  const { rows } = await pool.query<HabitoRow>(sql, params);
  return rows.length ? new Habito(rows[0]) : null;
}

export async function findAll(usuarioId: number) {
  const { rows } = await pool.query<HabitoRow>(
    `SELECT ${habitFields} ${owned} ORDER BY id DESC`, [usuarioId]);
  return rows.map(row => new Habito(row));
}

export async function getById(usuarioId: number, id: number) {
  return one(`SELECT ${habitFields} ${owned} AND id=$2`, [usuarioId, id]);
}

export async function save(usuarioId: number, props: HabitoProps) {
  const { titulo, descricao, tipo, status, unidadeMedida, metaDiaria, dataInicio, dataFim, horarioLembrete } = props;
  return one(`INSERT INTO habitos (usuario_id,titulo,descricao,tipo,status,unidade_medida,
    meta_diaria,data_inicio,data_fim,horario_lembrete,tipo_registro) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,coalesce($11,'continuo'))
    RETURNING ${habitFields}`,
    [usuarioId, titulo, descricao, tipo, status, unidadeMedida, metaDiaria, dataInicio, dataFim, horarioLembrete, props.tipoRegistro]);
}

export async function update(usuarioId: number, id: number, props: HabitoProps) {
  const { titulo, descricao, tipo, status, unidadeMedida, metaDiaria, dataInicio, dataFim, horarioLembrete } = props;
  return one(`UPDATE habitos SET titulo=$3,descricao=$4,tipo=$5,status=$6,unidade_medida=$7,
    meta_diaria=$8,data_inicio=$9,data_fim=$10,horario_lembrete=$11,tipo_registro=coalesce($12,tipo_registro)
    WHERE usuario_id=$1 AND id=$2 RETURNING ${habitFields}`,
    [usuarioId, id, titulo, descricao, tipo, status, unidadeMedida, metaDiaria, dataInicio, dataFim, horarioLembrete, props.tipoRegistro]);
}

export async function remove(usuarioId: number, id: number) {
  const result = await pool.query(`DELETE ${owned} AND id=$2 RETURNING id`, [usuarioId, id]);
  return result.rowCount === 1;
}

export async function progress(usuarioId: number, id: number, date: string | null) {
  const { rows } = await pool.query(`WITH dia AS (SELECT coalesce($3::date,(now() AT TIME ZONE $4)::date) AS d)
    SELECT h.id AS "habitoId", h.tipo_registro AS "tipoRegistro", d::text AS data, h.meta_diaria::float8 AS "metaDiaria",
      coalesce(sum(r.quantidade),0)::float8 AS total,
      round(coalesce(sum(r.quantidade),0)*100/h.meta_diaria,2)::float8 AS percentual
    FROM habitos h CROSS JOIN dia LEFT JOIN registros_habitos r ON r.habito_id=h.id
      AND r.data_hora >= (d::timestamp AT TIME ZONE $4)
      AND r.data_hora < ((d+1)::timestamp AT TIME ZONE $4)
    WHERE h.usuario_id=$1 AND h.id=$2 GROUP BY h.id,d`, [usuarioId, id, date, "America/Sao_Paulo"]);
  return rows[0] ?? null;
}
