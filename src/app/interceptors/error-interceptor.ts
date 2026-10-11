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
        console.warn('Erro 401: usuário não autenticado ou token expirado.');
            }
            else if (error.status === 403) {
              console.warn('Erro 403: acesso negado ao recurso.');
            }
            else if (error.status === 404) {
              console.warn('Erro 404: recurso não encontrado.');
            }
            else if (error.status === 500) {
              console.error('Erro 500: erro interno no servidor Java Spring.');
            }
            else if (error.status === 0) {
              console.error('Não foi possível conectar ao backend.');
            }

            // Não apaga o token.
            // Não redireciona para o login.
            // Repassa o erro para o serviço ou componente tratar.
            return throwError(() => error);
          })
        );
};
