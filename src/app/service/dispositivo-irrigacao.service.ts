
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { DispositivoIrrigacao } from '../models/dispositivo-irrigacao.model';

export interface HistoricoStatusDispositivo {
  id: number;
  statusAnterior: boolean;
  statusNovo: boolean;
  motivo: string;
  dataAlteracao: string;
  usuario?: {
    id: number;
    email: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class DispositivoIrrigacaoService {

  private http = inject(HttpClient);

  private readonly API_URL =
    'http://localhost:8080/dispositivoIrrigacao';

  // ==========================================
  // LISTAR TODOS
  // ==========================================

  listarTodos(): Observable<DispositivoIrrigacao[]> {
    return this.http.get<DispositivoIrrigacao[]>(
      this.API_URL
    );
  }

  // ==========================================
  // BUSCAR POR ID
  // ==========================================

  buscarPorId(id: number): Observable<DispositivoIrrigacao> {
    return this.http.get<DispositivoIrrigacao>(
      `${this.API_URL}/${id}`
    );
  }

  // ==========================================
  // LISTAR POR SETOR
  // ==========================================

  listarPorSetor(setorId: number): Observable<DispositivoIrrigacao[]> {
    return this.http.get<DispositivoIrrigacao[]>(
      `${this.API_URL}/setor/${setorId}`
    );
  }

  // ==========================================
  // BUSCAR DISPOSITIVO ATIVO DO SETOR
  // ==========================================

  buscarAtivoPorSetor(setorId: number): Observable<DispositivoIrrigacao> {
    return this.http.get<DispositivoIrrigacao>(
      `${this.API_URL}/setor/${setorId}/ativo`
    );
  }

  // ==========================================
  // CADASTRAR
  // ==========================================

  salvar(
    dispositivoIrrigacao: Partial<DispositivoIrrigacao>
  ): Observable<DispositivoIrrigacao> {
    return this.http.post<DispositivoIrrigacao>(
      this.API_URL,
      dispositivoIrrigacao
    );
  }

  // ==========================================
  // ATUALIZAR
  // ==========================================

  atualizar(
    id: number,
    dispositivoIrrigacao: Partial<DispositivoIrrigacao>
  ): Observable<DispositivoIrrigacao> {
    return this.http.put<DispositivoIrrigacao>(
      `${this.API_URL}/${id}`,
      dispositivoIrrigacao
    );
  }

  // ==========================================
  // DESATIVAR
  // ==========================================

  desativar(
    id: number,
    motivo: string
  ): Observable<DispositivoIrrigacao> {
    return this.http.patch<DispositivoIrrigacao>(
      `${this.API_URL}/${id}/desativar`,
      { motivo }
    );
  }

  // ==========================================
  // REATIVAR
  // ==========================================

  reativar(
    id: number,
    motivo: string
  ): Observable<DispositivoIrrigacao> {
    return this.http.patch<DispositivoIrrigacao>(
      `${this.API_URL}/${id}/reativar`,
      { motivo }
    );
  }

  // ==========================================
  // HISTÓRICO
  // ==========================================

  listarHistorico(
    id: number
  ): Observable<HistoricoStatusDispositivo[]> {
    return this.http.get<HistoricoStatusDispositivo[]>(
      `${this.API_URL}/${id}/historico`
    );
  }

}
