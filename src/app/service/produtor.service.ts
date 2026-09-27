import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Produtor } from '../models/produtor.model';

@Injectable({
    providedIn: 'root'
})
export class ProprietarioService {

    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:8080/proprietario';

    listarTodos(): Observable<Produtor[]>{
        return this.http.get<Produtor[]>(this.API_URL);
    }

    buscarPorId(id: number): Observable<Produtor>{
        return this.http.get<Produtor>(`${this.API_URL}/${id}`);
    }

    salvar(proprietario: Produtor): Observable<Produtor> {
        return this.http.post<Produtor>(this.API_URL, proprietario);
    }

    atualizar(id: number, proprietario: Partial<Produtor>): Observable<Produtor> {
        // Partial pois em um PUT/PATCH podemos não querer enviar o objeto completo
        return this.http.put<Produtor>(`${this.API_URL}/${id}`, proprietario);
    }

    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.API_URL}/${id}`);
    }
}
