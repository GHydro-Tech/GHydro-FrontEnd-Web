import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Usuario } from '../models/usuario.model';

@Injectable({
    providedIn: 'root'
})
export class UsuarioService {

    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:8080/api/usuarios';

    listarTodos(): Observable<Usuario[]> {
        return this.http.get<Usuario[]>(this.API_URL);
    }

    buscarPorId(id: number): Observable<Usuario> {
        return this.http.get<Usuario>(`${this.API_URL}/${id}`);
    }

    salvar(usuario: Usuario): Observable<Usuario> {
        return this.http.post<Usuario>(this.API_URL, usuario);
    }

    atualizar(id: number, usuario: Partial<Usuario>): Observable<Usuario> {
        return this.http.put<Usuario>(`${this.API_URL}/${id}`, usuario);
    }

    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.API_URL}/${id}`);
    }
}