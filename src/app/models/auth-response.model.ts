import { UserRole } from './enums/userRole.enum';

export interface AuthResponse {
  token: string;
  role: UserRole;
  usuarioId: number;
}