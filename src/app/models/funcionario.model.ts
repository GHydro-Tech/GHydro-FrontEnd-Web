import { Usuario } from './usuario.model';
import { UserRole } from './enums/userRole.enum';

export interface Funcionario {
  id?: number;
  nomeFuncionario: string;
  cpfFuncionario: string;
  telefoneFuncionario: string;
  usuario?: Usuario;
}

// Payload para criação/edição
export interface FuncionarioRequestDTO {
  nomeFuncionario: string;
  cpfFuncionario: string;
  telefoneFuncionario: string;
  email: string;
  senha?: string; // Opcional na edição
  role: UserRole; // ADMIN ou TECNICO
}

// Resposta das listagens e consultas
export interface FuncionarioResponseDTO {
  id: number;
  nomeFuncionario: string;
  cpfFuncionario: string;
  telefoneFuncionario: string;
  email: string;
  role: UserRole;
}