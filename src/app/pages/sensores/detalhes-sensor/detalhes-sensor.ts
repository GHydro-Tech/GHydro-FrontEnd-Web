
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { forkJoin, Subscription, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ChartModule } from 'primeng/chart';
import { SelectModule } from 'primeng/select';

import { SensorService } from '../../../service/sensor.service';
import { LeituraSensorService } from '../../../service/leitura-sensor.service';
import { LeituraSensor } from '../../../models/leitura-sensor.model';

@Component({
  selector: 'app-detalhes-sensor',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    TagModule,
    ChartModule,
    SelectModule
  ],
  templateUrl: './detalhes-sensor.html',
  styleUrls: ['./detalhes-sensor.css']
})
export class DetalhesSensor implements OnInit, OnDestroy {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sensorService = inject(SensorService);
  private leituraService = inject(LeituraSensorService);
  private cdr = inject(ChangeDetectorRef);

  sensorId = 0;
  sensor: any = null;

  urlOrigem = '';

  leituras: LeituraSensor[] = [];
  ultimaLeitura: LeituraSensor | null = null;

  carregando = true;
  erro = '';
  erroLeituras = '';


periodoSelecionado: '24h' | '7d' = '24h';

opcoesPeriodo = [
  { label: '24 horas', value: '24h' },
  { label: '7 dias', value: '7d' }
];

leiturasFiltradas: LeituraSensor[] = [];


  graficoDados: any = null;
  graficoOpcoes: any = {};

  unidadesDisponiveis: { label: string; value: string }[] = [];
  unidadeSelecionada = '';

  private atualizacao?: Subscription;

  ngOnInit(): void {
    this.sensorId = Number(this.route.snapshot.paramMap.get('id'));
    this.urlOrigem = history.state?.urlOrigem || '';

    if (!Number.isInteger(this.sensorId) || this.sensorId <= 0) {
      this.erro = 'ID do sensor inválido.';
      this.carregando = false;
      return;
    }

    this.configurarGrafico();

    // Carrega imediatamente e atualiza a cada minuto.
    this.atualizacao = timer(0, 60000).pipe(
      switchMap(() =>
        forkJoin({
          sensor: this.sensorService.buscarPorId(this.sensorId),
          leituras: this.leituraService.listarPorSensor(this.sensorId)
        })
      )
    ).subscribe({
      next: ({ sensor, leituras }) => {
        this.sensor = sensor;
        this.processarLeituras(leituras);
        this.erro = '';
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: err => {
        console.error('Erro ao carregar detalhes do sensor:', err);

        console.error('URL:', err.url);
        console.error('Status HTTP:', err.status);
        console.error('Resposta do backend:', err.error);

        this.erro = `Erro ao carregar dados do sensor (HTTP ${err.status}).`;

        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  ngOnDestroy(): void {
    this.atualizacao?.unsubscribe();
  }


  filtrarLeiturasPorPeriodo(): void {

    const leiturasDaUnidade = this.leituras.filter(
      leitura => leitura.unidadeMedida === this.unidadeSelecionada
    );

    const agora = new Date();
    const dataLimite = new Date(agora);

    if (this.periodoSelecionado === '24h') {
      dataLimite.setHours(dataLimite.getHours() - 24);
    } else {
      dataLimite.setDate(dataLimite.getDate() - 7);
    }

    this.leiturasFiltradas = leiturasDaUnidade
      .filter(leitura => {
        const dataLeitura = new Date(leitura.timestamp);

        return !Number.isNaN(dataLeitura.getTime())
          && dataLeitura >= dataLimite
          && dataLeitura <= agora;
      })
      .sort(
        (a, b) =>
          new Date(a.timestamp).getTime() -
          new Date(b.timestamp).getTime()
      );
  }


  processarLeituras(leituras: LeituraSensor[]): void {
    this.leituras = [...leituras].sort(
      (a, b) =>
        new Date(a.timestamp).getTime() -
        new Date(b.timestamp).getTime()
    );

    this.ultimaLeitura = this.leituras.at(-1) ?? null;

    const unidades = [
      ...new Set(this.leituras.map(l => l.unidadeMedida))
    ];

    this.unidadesDisponiveis = unidades.map(unidade => ({
      label: this.formatarUnidade(unidade),
      value: unidade
    }));

    if (!unidades.includes(this.unidadeSelecionada as any)) {
      this.unidadeSelecionada = unidades[0] || '';
    }

    this.montarGrafico();
  }


montarGrafico(): void {

  // Aplica o período e a unidade selecionados.
  this.filtrarLeiturasPorPeriodo();

  this.graficoDados = {
    labels: this.leiturasFiltradas.map(
      leitura => this.formatarData(leitura.timestamp)
    ),
    datasets: [
      {
        label: this.formatarUnidade(this.unidadeSelecionada),

        data: this.leiturasFiltradas.map(
          leitura => leitura.valorTratado
        ),

        borderColor: '#2196F3',
        backgroundColor: 'rgba(33, 150, 243, 0.12)',

        tension: 0.3,
        fill: true,
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  };
}


  selecionarPeriodo(periodo: string): void {
    if (periodo !== '24h' && periodo !== '7d') {
      return;
    }

    this.periodoSelecionado = periodo;
    this.montarGrafico();
  }


  configurarGrafico(): void {
    this.graficoOpcoes = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Data e hora'
          }
        },
        y: {
          title: {
            display: true,
            text: 'Valor da leitura'
          },
          beginAtZero: true
        }
      }
    };
  }

  formatarData(data: string): string {
    if (!data) return '-';

    const valor = new Date(data);

    if (Number.isNaN(valor.getTime())) return data;

    return valor.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatarUnidade(unidade: string): string {
    if (!unidade) return 'Leituras';

    return unidade
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/\b\w/g, letra => letra.toUpperCase());
  }

  formatarStatus(status: string): string {
    switch (status) {
      case 'ATIVO': return 'Ativo';
      case 'INATIVO': return 'Inativo';
      case 'MANUTENCAO': return 'Em manutenção';
      default: return status || 'Desconhecido';
    }
  }

  get bateria(): number | null {
    return this.ultimaLeitura?.bateriaPorcentagem
      ?? this.sensor?.nivelBateria
      ?? null;
  }

  get valorAtual(): number | null {
    return this.leituras
      .filter(l => l.unidadeMedida === this.unidadeSelecionada)
      .at(-1)?.valorTratado ?? null;
  }

  get nomeSetor(): string {
    return this.sensor?.setor?.nome || 'Setor não informado';
  }


voltar(): void {

  // Retorna à tela GerenciarSensores de onde o usuário veio
  if (
    this.urlOrigem.startsWith('/admin/setores/') &&
    this.urlOrigem.includes('/sensores')
  ) {
    this.router.navigateByUrl(this.urlOrigem);
    return;
  }

  // Alternativa: utiliza o setor associado ao sensor
  const setorId = this.sensor?.setor?.id;

  if (setorId) {
    this.router.navigate([
      '/admin/setores',
      setorId,
      'sensores'
    ]);
    return;
  }

  // Caso o usuário tenha aberto a URL diretamente
  // e ainda não tenhamos o ID do setor
  console.warn('Não foi possível identificar o setor de origem.');
}

}
