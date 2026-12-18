export interface HabitoProps {
  titulo: string;
  descricao: string;
  horarioLembrete: string | null;
  tipo: string;
  tipoRegistro?: string;
  status: string;
  unidadeMedida: string;
  metaDiaria: number;
  dataInicio: string;
  dataFim: string | null;
}

export type HabitoRow = HabitoProps & {
  id: number;
  usuarioId: number;
  criadoEm: Date;
};

export class Habito {
  constructor(private readonly props: HabitoRow) {}

  get id() { return this.props.id; }
  get titulo() { return this.props.titulo; }
  get descricao() { return this.props.descricao; }
  get horarioLembrete() { return this.props.horarioLembrete; }
  get tipoRegistro() { return this.props.tipoRegistro; }
  get tipo() { return this.props.tipo; }
  get status() { return this.props.status; }
  get unidadeMedida() { return this.props.unidadeMedida; }
  get metaDiaria() { return this.props.metaDiaria; }
  get dataInicio() { return this.props.dataInicio; }
  get dataFim() { return this.props.dataFim; }
  get usuarioId() { return this.props.usuarioId; }
  get criadoEm() { return this.props.criadoEm; }

  toJSON() {
    return { ...this.props };
  }
}
