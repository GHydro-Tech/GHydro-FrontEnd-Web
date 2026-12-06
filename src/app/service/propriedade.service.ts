import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Propriedade } from '../models/propriedade.model';


@Injectable({
    providedIn: 'root'
})
export class PropriedadeService {

    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:8080/propriedade';

    listarTodos(): Observable<Propriedade[]>{
        return this.http.get<Propriedade[]>(this.API_URL);
    }

    buscarPorId(id: number): Observable<Propriedade>{
        return this.http.get<Propriedade>(`${this.API_URL}/${id}`);
    }

   // Método POST para criar a propriedade no Java
     salvarPropriedade(propriedade: any): Observable<any> {
       return this.http.post(this.API_URL, propriedade); // <-- Alterado para API_URL
     }

    atualizar(id: number, propriedade: Partial<Propriedade>): Observable<Propriedade> {
        // Partial pois em um PUT/PATCH podemos não querer enviar o objeto completo
        return this.http.put<Propriedade>(`${this.API_URL}/${id}`, propriedade);
    }

    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.API_URL}/${id}`);
    }

  listarMoedas(): Observable<string[]> {
      // Aponta para o novo DominioController do Java
      return this.http.get<string[]>('http://localhost:8080/dominios/moedas');
    }


  listarDesativadas() {
  return this.http.get<Propriedade[]>(
    `${this.API_URL}/desativadas`
  );
  }

  desativar(id: number) {
  return this.http.patch<void>(
    `${this.API_URL}/${id}/desativar`,
    {}
  );
  }

  reativar(id: number) {
  return this.http.patch<void>(
    `${this.API_URL}/${id}/reativar`,
    {}
  );
  }

}
