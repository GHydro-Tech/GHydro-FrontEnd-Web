import { UserRole } from './enums/userRole.enum';
import { Produtor } from './produtor.model';

export interface Usuario {
  id?: number;
  email: string;
  senha?: string; // Opcional ao listar/editar para não expor a hash
  role: UserRole;
  produtor?: Produtor | null; // Objeto opcional quando for ADMIN ou TECNICO
}