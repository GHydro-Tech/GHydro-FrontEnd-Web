
import { UnidadeMedida } from './enums/unidade-medida.enum';

export interface LeituraSensor {
  id?: number;

  sensorId: number;

  timestamp: string;

  valorBruto: number;

  valorTratado: number;

  unidadeMedida: UnidadeMedida;

  bateriaPorcentagem: number;
}
