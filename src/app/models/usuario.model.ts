import { UserRole } from './enums/userRole.enum';

export interface Usuario {
  id?: number;
  email: string;
  role: UserRole;
}

export interface UsuarioAtualizarSenhaDTO {
  novaSenha: string;
}