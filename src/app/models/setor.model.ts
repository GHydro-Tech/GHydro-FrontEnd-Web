export interface Setor {
    id?: number;
    propriedade_id: number;
    tipoSolo_id: number;
    nome: string;
    poligonoGeografico: Record<string, any>; // JSON mapeado como objeto genérico
    plantios?: any[]; // <-- ADICIONE ESTA LINHA

    // Tipagem flexível para evitar quebra em outras telas que usam o modelo Setor
    propriedade?: any
}
