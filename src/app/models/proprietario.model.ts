import { Usuario } from './usuario.model';

export interface Proprietario {
  id?: number;
  nome: string;
  cpf: string;
  usuario?: Usuario;
}

// Payload para criação/edição
export interface ProprietarioRequestDTO {
  nome: string;
  cpf: string;
  email: string;
  senha?: string; // Opcional na edição
}

// Resposta das listagens e consultas
export interface ProprietarioResponseDTO {
  id: number;
  nome: string;
  cpf: string;
  email: string;
}