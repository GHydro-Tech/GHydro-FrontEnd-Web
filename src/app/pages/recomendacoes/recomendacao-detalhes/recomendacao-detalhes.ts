
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { RecomendacaoIrrigacaoService } from '../../../service/recomendacao-irrigacao.service';
import { RecomendacaoIrrigacao } from '../../../models/recomendacao-irrigacao.model';
import { EstacaoMeteorologicaService } from '../../../service/estacao-meteorologica.service';
import { ClimaService } from '../../../service/clima.service';

interface PrevisaoHora {
  horario: string;
  precipitacao: number;
  probabilidade: number | null;
}

@Component({
  selector: 'app-recomendacao-detalhes',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    TagModule,
    ProgressSpinnerModule
  ],
  templateUrl: './recomendacao-detalhes.html',
  styleUrl: './recomendacao-detalhes.css'
})
export class RecomendacaoDetalhes implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  private recomendacaoService = inject(RecomendacaoIrrigacaoService);
  private estacaoService = inject(EstacaoMeteorologicaService);
  private climaService = inject(ClimaService);

  setorId = 0;
  propriedadeId = 0;

  recomendacao: RecomendacaoIrrigacao | null = null;

  carregando = true;
  carregandoClima = false;

  erro = '';
  erroClima = '';

  estacao: any = null;

  previsaoHoras: PrevisaoHora[] = [];

  chuvaAcumulada48h: number | null = null;
  probabilidadeMaxima48h: number | null = null;

  temperaturaAtual: number | null = null;

  ngOnInit(): void {
    this.setorId = Number(
      this.route.snapshot.paramMap.get('id')
    );

    this.propriedadeId = Number(
      this.route.snapshot.queryParamMap.get('propriedadeId')
    );

    if (!this.setorId || !this.propriedadeId) {
      this.erro = 'Setor ou propriedade não informado.';
      this.carregando = false;
      return;
    }

    this.carregarDados();
  }

  carregarDados(): void {
    this.carregando = true;
    this.erro = '';

    this.recomendacaoService
      .listarPorPropriedade(this.propriedadeId)
      .subscribe({
        next: (dados) => {
          this.recomendacao =
            dados.find(r => r.setorId === this.setorId) ?? null;

          this.carregando = false;

          if (!this.recomendacao) {
            this.erro = 'Setor não encontrado nesta propriedade.';
          } else {
            this.carregarEstacao();
          }

          this.cdr.detectChanges();
        },
        error: (erro) => {
          console.error('Erro ao buscar recomendação:', erro);
          this.erro = 'Não foi possível carregar os dados do setor.';
          this.carregando = false;
          this.cdr.detectChanges();
        }
      });
  }

  carregarEstacao(): void {
    this.carregandoClima = true;
    this.erroClima = '';

    this.estacaoService
      .buscarPorPropriedade(this.propriedadeId)
      .subscribe({
        next: (estacao: any) => {
          this.estacao = estacao;

          const latitude = Number(estacao?.latitude);
          const longitude = Number(estacao?.longitude);

          if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
          ) {
            this.erroClima =
              'A estação não possui coordenadas válidas.';
            this.carregandoClima = false;
            this.cdr.detectChanges();
            return;
          }

          this.climaService
            .obterClimaAtual(latitude, longitude)
            .subscribe({
              next: (clima) => {
                this.processarPrevisao(clima);
                this.carregandoClima = false;
                this.cdr.detectChanges();
              },
              error: (erro) => {
                console.error('Erro no Open-Meteo:', erro);
                this.erroClima =
                  'Não foi possível consultar a previsão meteorológica.';
                this.carregandoClima = false;
                this.cdr.detectChanges();
              }
            });
        },
        error: (erro) => {
          console.error('Erro ao buscar estação:', erro);
          this.erroClima =
            'Não foi possível encontrar a estação meteorológica.';
          this.carregandoClima = false;
          this.cdr.detectChanges();
        }
      });
  }

  private processarPrevisao(clima: any): void {
    this.previsaoHoras = [];
    this.chuvaAcumulada48h = null;
    this.probabilidadeMaxima48h = null;

    const horarios: string[] = clima?.hourly?.time ?? [];
    const precipitacoes: number[] =
      clima?.hourly?.precipitation ?? [];
    const probabilidades: (number | null)[] =
      clima?.hourly?.precipitation_probability ?? [];

    // Open-Meteo retorna horários locais da estação.
    // Usamos a hora atual informada pela própria API
    // para evitar deslocamentos indevidos de fuso.
    const horaAtualApi: string = clima?.current?.time ?? '';

    const inicio = horarios.findIndex(
      horario => horario >= horaAtualApi.slice(0, 13)
    );

    if (
      !horaAtualApi ||
      inicio < 0 ||
      horarios.length - inicio < 48
    ) {
      this.erroClima =
        'A previsão de 48 horas está indisponível.';
      return;
    }

    const proximas48 = horarios.slice(inicio, inicio + 48);

    let acumulado = 0;
    let probabilidadeMaxima: number | null = null;

    for (let i = 0; i < proximas48.length; i++) {
      const indice = inicio + i;

      const chuva = Number(precipitacoes[indice]);
      const probabilidadeBruta = probabilidades[indice];

      if (!Number.isFinite(chuva) || chuva < 0) {
        this.erroClima =
          'A previsão de precipitação está incompleta.';
        return;
      }

      const probabilidade =
        probabilidadeBruta == null
          ? null
          : Number(probabilidadeBruta);

      acumulado += chuva;

      if (
        probabilidade !== null &&
        Number.isFinite(probabilidade)
      ) {
        probabilidadeMaxima = Math.max(
          probabilidadeMaxima ?? 0,
          probabilidade
        );
      }

      this.previsaoHoras.push({
        horario: proximas48[i],
        precipitacao: chuva,
        probabilidade
      });
    }

    this.chuvaAcumulada48h = acumulado;
    this.probabilidadeMaxima48h = probabilidadeMaxima;

    const temperatura = Number(
      clima?.current?.temperature_2m
    );

    this.temperaturaAtual =
      Number.isFinite(temperatura) ? temperatura : null;
  }

  get percentualUmidade(): number {
    return Math.max(
      0,
      Math.min(100, this.recomendacao?.umidadeAtual ?? 0)
    );
  }

  getSituacaoLabel(situacao: string): string {
    const labels: Record<string, string> = {
      UMIDADE_BAIXA: 'Abaixo da referência',
      UMIDADE_ADEQUADA: 'Dentro da referência',
      UMIDADE_ELEVADA: 'Acima da referência',
      SEM_PLANTIO: 'Sem plantio',
      MULTIPLOS_PLANTIOS: 'Múltiplos plantios',
      SEM_LIMITES: 'Sem limites',
      SEM_SENSOR: 'Sem sensor',
      SEM_LEITURA: 'Sem leitura',
      SENSOR_INDISPONIVEL: 'Sensor indisponível',
      LEITURA_DESATUALIZADA: 'Leitura desatualizada',
      DADOS_INSUFICIENTES: 'Dados insuficientes'
    };

    return labels[situacao] ?? situacao;
  }



  getSituacaoSeverity(
    situacao: string
  ): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {

    switch (situacao) {
      case 'UMIDADE_ADEQUADA':
        return 'success';

      case 'UMIDADE_BAIXA':
        return 'warn';

      case 'UMIDADE_ELEVADA':
        return 'info';

      case 'SEM_SENSOR':
        return 'danger';

      case 'DADOS_INSUFICIENTES':
      case 'SEM_LEITURA':
      case 'LEITURA_DESATUALIZADA':
        return 'secondary';

      case 'SEM_PLANTIO':
        return 'secondary';

      default:
        return 'secondary';
    }
  }




  get analiseClimatica(): string {
    const r = this.recomendacao;

    if (!r) {
      return 'Dados do setor indisponíveis.';
    }

    const situacao = r.situacao;
    const chuva = this.chuvaAcumulada48h;

    const textoChuva = chuva === null
      ? 'A previsão de chuva está indisponível.'
      : chuva > 0
        ? `Há previsão de ${chuva.toFixed(1).replace('.', ',')} mm de chuva nas próximas 48h.`
        : 'Não há chuva prevista nas próximas 48h.';

    switch (situacao) {
      case 'UMIDADE_BAIXA':
        return `A umidade está abaixo da faixa configurada. ${textoChuva} Acompanhe as leituras e avalie as condições do solo antes de decidir sobre a irrigação.`;

      case 'UMIDADE_ADEQUADA':
        return `A umidade está dentro da faixa configurada. ${textoChuva} Mantenha o monitoramento do setor.`;

      case 'UMIDADE_ELEVADA':
        return `A umidade está acima da faixa configurada. ${textoChuva} Acompanhe as próximas leituras antes de decidir sobre a irrigação.`;

      default:
        return r.mensagem;
    }
  }


  voltar(): void {
    this.router.navigate(['/admin/recomendacoes']);
  }
}
