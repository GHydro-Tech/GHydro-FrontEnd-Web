import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ClimaService {

  private http = inject(HttpClient);

  // Busca a temperatura, umidade e precipitação atual usando a API gratuita Open-Meteo
  obterClimaAtual(lat: number, lon: number): Observable<any> {
    // Montamos a URL passando a latitude e longitude recebidas do seu banco de dados
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,is_day&daily=precipitation_probability_max&timezone=auto`;

    return this.http.get<any>(url);
  }
}
