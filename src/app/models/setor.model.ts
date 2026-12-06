import { Propriedade } from "./propriedade.model";

export interface Setor {
    id?: number;
    propriedade_id: number;
    tipoSolo_id: number;
    nome: string;
    poligonoGeografico: Record<string, any>; // JSON mapeado como objeto genérico
    plantios?: any[]; // <-- ADICIONE ESTA LINHA

    // gambiarra, era melhor ter um dto.
    propriedade?: Partial<Propriedade>; // relacionamento necessário para exibir o nome da propriedade que o setor pertence
}
