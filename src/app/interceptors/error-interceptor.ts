import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {

      // Se o Java disser que o Token expirou (401) ou que o acesso foi negado por token inválido (403)
      if (error.status === 401 || error.status === 403) {
        console.warn('Sessão expirada. Redirecionando para o login...');

        // 1. Apaga o token vencido usando o NOME EXATO que vimos no seu F12
        localStorage.removeItem('ghydro_access_token');

        // 2. Chuta o usuário de volta para a tela de Login
        router.navigate(['/login']);
      }
      else if (error.status === 404) {
        console.warn('Recurso não encontrado (404).');
      }
      else if (error.status === 500) {
        console.error('Erro interno no servidor Java Spring (500).');
      }

      return throwError(() => error);
    })
  );
};
