import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthRequest } from '../models/auth-request.model';
import { AuthResponse } from '../models/auth-response.model';
import { UserRole } from '../models/enums/userRole.enum';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly API_URL = 'http://localhost:8080/auth';
  private readonly TOKEN_KEY = 'ghydro_access_token';

  login(credenciais: AuthRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/login`, credenciais).pipe(
      tap(response => {
        if (response && response.token) {
          this.salvarToken(response.token);
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this.router.navigate(['/login']);
  }

  salvarToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  obterToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  estaAutenticado(): boolean {
    return !!this.obterToken();
  }

  // Extrai e retorna a UserRole (ADMIN ou TECNICO) contida na claim 'role' do JWT
  getPerfilAtual(): UserRole | null {
    const token = this.obterToken();
    if (!token) return null;

    try {
      const payloadBase64 = token.split('.')[1];
      const payloadJson = JSON.parse(atob(payloadBase64));
      return payloadJson.role as UserRole;
    } catch {
      return null;
    }
  }


  // Retorna o nome completo gravado no token para exibição no Popover no Layout
  getNomeUsuarioLogado(): string {
    const token = this.obterToken();
    if (!token) return 'Usuário';

    try {
      const payloadBase64 = token.split('.')[1];
      const payloadJson = JSON.parse(atob(payloadBase64));
      return payloadJson.nome || 'Usuário';
    } catch {
      return 'Usuário';
    }
  }

  // Retorna a role formatada para exibição no Popover no Layout ("Administrador" ou "Técnico")
  getRoleFormatada(): string {
    const role = this.getPerfilAtual();
    if (role === UserRole.ADMIN) return 'Administrador';
    if (role === UserRole.TECNICO) return 'Técnico';
    return '';
  }
  
}