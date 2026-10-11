import { StatusPlantio } from './enums/status-plantio.enum';

export interface Plantio {
    id?: number;
    cultura_id: number;
    setor_id: number;
    dataPlantio: Date | string; // DateTime
    dataColheitaEstimada?: Date | string; // <-- ADICIONADO (Opcional, pois pode não existir no momento da criação dependendo da regra)
    dataColheitaReal?: Date | string;     // <-- ADICIONADO (Opcional, pois fica null enquanto a safra estiver EM_ANDAMENTO)
    statusPlantio: StatusPlantio;
}
