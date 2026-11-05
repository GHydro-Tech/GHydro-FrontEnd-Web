
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  RegistroIrrigacaoRequest,
  RegistroIrrigacaoResponse
} from '../models/registro-irrigacao.model';

@Injectable({
  providedIn: 'root'
})
export class RegistroIrrigacaoService {

  private readonly apiUrl =
    'http://localhost:8080/registroIrrigacao';

  constructor(private http: HttpClient) {}

  criar(
    dados: RegistroIrrigacaoRequest
  ): Observable<RegistroIrrigacaoResponse> {

    return this.http.post<RegistroIrrigacaoResponse>(
      this.apiUrl,
      dados
    );
  }

  listarPorSetor(
    setorId: number
  ): Observable<RegistroIrrigacaoResponse[]> {

    return this.http.get<RegistroIrrigacaoResponse[]>(
      `${this.apiUrl}/setor/${setorId}`
    );
  }

  listarPorPropriedade(
    propriedadeId: number
  ): Observable<RegistroIrrigacaoResponse[]> {

    return this.http.get<RegistroIrrigacaoResponse[]>(
      `${this.apiUrl}/propriedade/${propriedadeId}`
    );
  }
}
