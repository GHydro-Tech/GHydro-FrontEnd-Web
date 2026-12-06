
export type TipoDispositivo =
  | 'PIVO'
  | 'ASPERSOR'
  | 'GOTEJAMENTO'
  | 'TUBO_PERFURADO'
  | 'MICROASPERSOR';

export interface DispositivoIrrigacao {
  id?: number;
  nome: string;
  tipoDispositivo: TipoDispositivo;
  eficienciaIrrigacao: number;
  vazaoNominal: number;
  potenciaMotor: number;
  ativo?: boolean;
  setor: {
    id: number;
    nome?: string;
  };
}
