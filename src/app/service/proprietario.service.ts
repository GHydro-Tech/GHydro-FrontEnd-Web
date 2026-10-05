import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Proprietario, ProprietarioRequestDTO, ProprietarioResponseDTO } from '../models/proprietario.model';

@Injectable({
    providedIn: 'root'
})
export class ProprietarioService {

    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:8080/proprietario';

    listarTodos(): Observable<ProprietarioResponseDTO[]>{
        return this.http.get<ProprietarioResponseDTO[]>(this.API_URL);
    }

    buscarPorId(id: number): Observable<ProprietarioResponseDTO>{
        return this.http.get<ProprietarioResponseDTO>(`${this.API_URL}/${id}`);
    }

    salvar(proprietario: ProprietarioRequestDTO): Observable<ProprietarioResponseDTO> {
        return this.http.post<ProprietarioResponseDTO>(this.API_URL, proprietario);
    }

    atualizar(id: number, proprietario: Partial<ProprietarioRequestDTO>): Observable<ProprietarioResponseDTO> {
        // Partial pois em um PUT/PATCH podemos não querer enviar o objeto completo
        return this.http.put<ProprietarioResponseDTO>(`${this.API_URL}/${id}`, proprietario);
    }

    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.API_URL}/${id}`);
    }
}
