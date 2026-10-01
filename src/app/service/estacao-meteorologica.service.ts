import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EstacaoMeteorologica } from '../models/estacao-meteorologica.model';

@Injectable({
    providedIn: 'root'
})
export class EstacaoMeteorologicaService {

    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:8080/estacaoMetereologica';

    listarTodos(): Observable<EstacaoMeteorologica[]> {
        return this.http.get<EstacaoMeteorologica[]>(this.API_URL);
    }

    buscarPorId(id: number): Observable<EstacaoMeteorologica> {
        return this.http.get<EstacaoMeteorologica>(`${this.API_URL}/${id}`);
    }

    // Omite o ID, pois será gerado pelo BD
    salvar(estacaoMeteorologica: EstacaoMeteorologica): Observable<EstacaoMeteorologica> {
        return this.http.post<EstacaoMeteorologica>(this.API_URL, estacaoMeteorologica);
    }

    atualizar(id: number, estacaoMeteorologica: Partial<EstacaoMeteorologica>): Observable<EstacaoMeteorologica> {
        // Partial pois em um PUT/PATCH podemos não querer enviar o objeto completo
        return this.http.put<EstacaoMeteorologica>(`${this.API_URL}/${id}`, estacaoMeteorologica);
    }

    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.API_URL}/${id}`);
    }

    buscarPorPropriedade(propriedadeId: number): Observable<EstacaoMeteorologica> {
        return this.http.get<EstacaoMeteorologica>(`${this.API_URL}/propriedade/${propriedadeId}`);
    }
}
