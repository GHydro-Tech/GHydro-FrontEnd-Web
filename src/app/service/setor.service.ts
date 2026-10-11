import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Setor } from '../models/setor.model';

@Injectable({
  providedIn: 'root'
})
export class SetorService {
  private http = inject(HttpClient);
  // Rota corrigida para /setor
  private readonly API_URL = 'http://localhost:8080/setor';

  listarTodos(): Observable<Setor[]> {
    return this.http.get<Setor[]>(this.API_URL);
  }

  listarPorPropriedade(propriedadeId: number): Observable<Setor[]> {
    return this.http.get<Setor[]>(
      `${this.API_URL}/propriedade/${propriedadeId}`
    );
  }

  buscarPorId(id: number): Observable<Setor>{
    return this.http.get<Setor>(`${this.API_URL}/${id}`);
  }

  salvar(setor: any): Observable<Setor> { // Coloquei 'any' temporariamente para aceitar o DTO do nosso form
    return this.http.post<Setor>(this.API_URL, setor);
  }

  atualizar(id: number, setor: Partial<Setor>): Observable<Setor> {
    return this.http.put<Setor>(`${this.API_URL}/${id}`, setor);
  }

  deletar(id: number): Observable<void> {
    // A barra no final é necessária se o Controller no Java estiver mapeado como "/{id}/"
    return this.http.delete<void>(`${this.API_URL}/${id}/`);
  }
}
