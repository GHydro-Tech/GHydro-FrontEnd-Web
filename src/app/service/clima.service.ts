
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ClimaService {

  private http = inject(HttpClient);

  // Clima atual + probabilidade horária + previsão de 7 dias
  obterClimaAtual(lat: number, lon: number): Observable<any> {

    const url = 'https://api.open-meteo.com/v1/forecast';

    const params = {
      latitude: lat.toString(),
      longitude: lon.toString(),

      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'wind_speed_10m',
        'is_day',
        'precipitation'
      ].join(','),

      // Probabilidade de chuva por hora
      hourly: [
        'precipitation_probability',
        'precipitation'
      ].join(','),

      // Previsão diária dos próximos 7 dias (incluindo hoje)
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'precipitation_probability_max',
        'precipitation_sum',
        'relative_humidity_2m_mean',
        'wind_speed_10m_max'
      ].join(','),

      timezone: 'auto',
      forecast_days: '7'
    };

    return this.http.get<any>(url, { params });
  }
}
