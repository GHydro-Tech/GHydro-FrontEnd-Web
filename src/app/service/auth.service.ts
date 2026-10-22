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

  /**
   * Extrai o nome completo ou sub do payload do JWT
   */
  getNomeUsuarioLogado(): string {
    const token = this.obterToken();
    if (!token) return 'Usuário';

    try {
      const payloadBase64 = token.split('.')[1];
      const payloadJson = JSON.parse(atob(payloadBase64));
      
      // Retorna 'nome', 'sub' ou 'email' contido no payload do seu Spring Boot JWT
      return payloadJson.nome || payloadJson.sub || 'Usuário';
    } catch {
      return 'Usuário';
    }
  }

  getPerfilAtual(): UserRole | null {
    const token = this.obterToken();
    if (!token) return null;

    try {
      // Extrai a role a partir do payload do JWT
      const payloadBase64 = token.split('.')[1];
      const payloadJson = JSON.parse(atob(payloadBase64));
      return payloadJson.role as UserRole;
    } catch {
      return null;
    }
  }
}