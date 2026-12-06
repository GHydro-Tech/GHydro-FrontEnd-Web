import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {

  const router = inject(Router);

  return next(req).pipe(

    catchError((error: HttpErrorResponse) => {

      // TOKEN EXPIRADO OU USUÁRIO NÃO AUTENTICADO
      if (error.status === 401) {

        console.warn(
          'Erro 401: sessão expirada ou usuário não autenticado.'
        );

        // Redireciona para a tela de login
        router.navigate(['/login']);

      }

      // ACESSO NEGADO
      else if (error.status === 403) {

        console.warn(
          'Erro 403: acesso negado ao recurso.'
        );

        // Não redirecionamos automaticamente:
        // pode ser apenas falta de permissão.

      }

      // RECURSO NÃO ENCONTRADO
      else if (error.status === 404) {

        console.warn(
          'Erro 404: recurso não encontrado.'
        );

      }

      // ERRO INTERNO DO BACKEND
      else if (error.status === 500) {

        console.error(
          'Erro 500: erro interno no servidor Java Spring.'
        );

      }

      // BACKEND INDISPONÍVEL
      else if (error.status === 0) {

        console.error(
          'Não foi possível conectar ao backend.'
        );

      }

      // Repassa o erro para o componente
      return throwError(() => error);

    })

  );

};
