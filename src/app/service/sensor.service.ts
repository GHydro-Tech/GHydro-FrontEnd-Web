
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Sensor } from '../models/sensor.model';

@Injectable({
  providedIn: 'root'
})
export class SensorService {

  private http = inject(HttpClient);

  private readonly API_URL = 'http://localhost:8080/sensor';

  // BUSCAR SENSOR POR ID
  buscarPorId(id: number): Observable<Sensor> {
    return this.http.get<Sensor>(
      `${this.API_URL}/${id}`
    );
  }

  // LISTAR SENSORES POR SETOR
  listarPorSetor(setorId: number): Observable<Sensor[]> {
    return this.http.get<Sensor[]>(
      `${this.API_URL}/setor/${setorId}`
    );
  }

  // LISTAR TODOS OS SENSORES
  listar(): Observable<Sensor[]> {
    return this.http.get<Sensor[]>(
      this.API_URL
    );
  }

  // CADASTRAR SENSOR
  criar(sensor: Sensor): Observable<Sensor> {
    return this.http.post<Sensor>(
      this.API_URL,
      sensor
    );
  }

  // EDITAR SENSOR
  atualizar(id: number, sensor: Sensor): Observable<Sensor> {
    return this.http.put<Sensor>(
      `${this.API_URL}/${id}`,
      sensor
    );
  }

  // ATIVAR / DESATIVAR SENSOR
  alterarStatus(
    id: number,
    novoStatus: string
  ): Observable<Sensor> {

    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    return this.http.patch<Sensor>(
      `${this.API_URL}/${id}/status`,
      JSON.stringify(novoStatus),
      { headers }
    );
  }

  // EXCLUIR SENSOR
  // Mantido para não quebrar outras funcionalidades.
  deletar(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.API_URL}/${id}/`
    );
  }

  // LISTAR TIPOS DE SENSOR
  listarTiposSensor(): Observable<string[]> {
    return this.http.get<string[]>(
      `${this.API_URL}/tipos`
    );
  }

  // LISTAR STATUS DE SENSOR
  listarStatusSensor(): Observable<string[]> {
    return this.http.get<string[]>(
      `${this.API_URL}/status`
    );
  }
}
