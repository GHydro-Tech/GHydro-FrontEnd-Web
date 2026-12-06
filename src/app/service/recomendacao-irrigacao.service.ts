
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { RecomendacaoIrrigacao } from '../models/recomendacao-irrigacao.model';

@Injectable({
  providedIn: 'root'
})
export class RecomendacaoIrrigacaoService {

  private http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:8080/recomendacoes-irrigacao';

  listarPorPropriedade(
    propriedadeId: number
  ): Observable<RecomendacaoIrrigacao[]> {

    return this.http.get<RecomendacaoIrrigacao[]>(
      `${this.apiUrl}/propriedade/${propriedadeId}`
    );
  }
}
