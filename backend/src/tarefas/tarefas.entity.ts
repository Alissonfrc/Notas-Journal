export interface TarefaProps {
  titulo: string;
  descricao: string;
  horarioLembrete: string | null;
  status: string;
  dataPrevista: string | null;
}

export type TarefaRow = Omit<TarefaProps, "dataPrevista"> & {
  id: number;
  usuarioId: number;
  criadoEm: Date;
  dataConclusao: Date | null;
  dataPrevista: Date | null;
};

export class Tarefa {
  constructor(private readonly props: TarefaRow) {}

  get id() { return this.props.id; }
  get titulo() { return this.props.titulo; }
  get descricao() { return this.props.descricao; }
  get horarioLembrete() { return this.props.horarioLembrete; }
  get status() { return this.props.status; }
  get dataPrevista() { return this.props.dataPrevista; }
  get usuarioId() { return this.props.usuarioId; }
  get criadoEm() { return this.props.criadoEm; }
  get dataConclusao() { return this.props.dataConclusao; }

  toJSON() {
    return { ...this.props };
  }
}
