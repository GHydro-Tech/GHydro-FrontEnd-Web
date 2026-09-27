import { UserRole } from './enums/userRole.enum';
import { Proprietario } from './proprietario.model';

export interface Usuario {
  id?: number;
  email: string;
  senha?: string; // Opcional ao listar/editar para não expor a hash
  role: UserRole;
  proprietario?: Proprietario | null; // Objeto opcional quando for ADMIN ou TECNICO
}