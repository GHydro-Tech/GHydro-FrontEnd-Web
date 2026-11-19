
export interface RecomendacaoIrrigacao {

  setorId: number;
  setorNome: string;

  propriedadeId: number;
  propriedadeNome: string;

  plantioId: number | null;
  culturaNome: string | null;

  umidadeMinima: number | null;
  umidadeMaxima: number | null;

  sensorId: number | null;
  umidadeAtual: number | null;
  dataUltimaLeitura: string | null;

  totalSensores: number;
  sensoresUtilizados: number;

  umidadeMinimaRegistrada: number | null;
  umidadeMaximaRegistrada: number | null;

  situacao: string;
  mensagem: string;
}
