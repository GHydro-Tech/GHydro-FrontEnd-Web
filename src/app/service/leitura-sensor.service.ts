
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { LeituraSensor } from '../models/leitura-sensor.model';

@Injectable({
  providedIn: 'root'
})
export class LeituraSensorService {

  private http = inject(HttpClient);

  private readonly API_URL =
    'http://localhost:8080/leituraSensor';

  // Lista todas as leituras
  listarTodos(): Observable<LeituraSensor[]> {
    return this.http.get<LeituraSensor[]>(this.API_URL);
  }

  // Busca uma leitura pelo ID
  buscarPorId(id: number): Observable<LeituraSensor> {
    return this.http.get<LeituraSensor>(
      `${this.API_URL}/${id}`
    );
  }

  // Busca o histórico de leituras de um sensor
  listarPorSensor(sensorId: number): Observable<LeituraSensor[]> {
    return this.http.get<LeituraSensor[]>(
      `${this.API_URL}/sensor/${sensorId}`
    );
  }

  // Cadastra uma leitura
  salvar(leituraSensor: LeituraSensor): Observable<LeituraSensor> {
    return this.http.post<LeituraSensor>(
      this.API_URL,
      leituraSensor
    );
  }

  // Atualiza uma leitura
  atualizar(
    id: number,
    leituraSensor: Partial<LeituraSensor>
  ): Observable<LeituraSensor> {
    return this.http.put<LeituraSensor>(
      `${this.API_URL}/${id}`,
      leituraSensor
    );
  }

  // Exclui uma leitura
  deletar(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.API_URL}/${id}/`
    );
  }
}
