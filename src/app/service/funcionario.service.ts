import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FuncionarioRequestDTO, FuncionarioResponseDTO } from '../models/funcionario.model';
import { UsuarioAtualizarSenhaDTO } from '../models/usuario.model';

@Injectable({
    providedIn: 'root'
})
export class FuncionarioService {

    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:8080/funcionarios';

    listarTodos(): Observable<FuncionarioResponseDTO[]>{
        return this.http.get<FuncionarioResponseDTO[]>(this.API_URL);
    }

    buscarPorId(id: number): Observable<FuncionarioResponseDTO>{
        return this.http.get<FuncionarioResponseDTO>(`${this.API_URL}/${id}`);
    }

    salvar(funcionario: FuncionarioRequestDTO): Observable<FuncionarioResponseDTO> {
        return this.http.post<FuncionarioResponseDTO>(this.API_URL, funcionario);
    }

    atualizar(id: number, funcionario: Partial<FuncionarioRequestDTO>): Observable<FuncionarioResponseDTO> {
        // Partial pois em um PUT/PATCH podemos não querer enviar o objeto completo
        return this.http.put<FuncionarioResponseDTO>(`${this.API_URL}/${id}`, funcionario);
    }

    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.API_URL}/${id}`);
    }
}