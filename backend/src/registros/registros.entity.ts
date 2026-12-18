export interface RegistroHabitoProps {
  quantidade: number;
  observacao: string | null;
  dataHora?: string;
}

export type RegistroHabitoRow = Omit<RegistroHabitoProps, "dataHora"> & {
  id: number;
  habitoId: number;
  dataHora: Date;
};

export class RegistroHabito {
  constructor(private readonly props: RegistroHabitoRow) {}

  get id() { return this.props.id; }
  get quantidade() { return this.props.quantidade; }
  get observacao() { return this.props.observacao; }
  get dataHora() { return this.props.dataHora; }
  get habitoId() { return this.props.habitoId; }

  toJSON() {
    return { ...this.props };
  }
}
