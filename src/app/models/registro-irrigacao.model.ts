
export interface RegistroIrrigacaoRequest {
  setorId: number;
  dataIrrigacao: string;
  duracaoMinutos: number;
}

export interface RegistroIrrigacaoResponse {
  id: number;
  setorId: number;
  nomeSetor: string;
  dispositivoId: number;
  nomeDispositivo: string;
  dataIrrigacao: string;
  duracaoMinutos: number;
  vazaoUtilizada: number;
  potenciaUtilizada: number;
  volumeAgua: number;
  consumoEnergia: number;
  tarifaAgua: number;
  tarifaEnergia: number;
  custoAgua: number;
  custoEnergia: number;
  custoTotal: number;
}
