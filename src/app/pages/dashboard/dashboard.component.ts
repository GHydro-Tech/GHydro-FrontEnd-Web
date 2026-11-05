
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of, catchError, finalize, map } from 'rxjs';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';

import { PropriedadeService } from '../../service/propriedade.service';
import { SetorService } from '../../service/setor.service';
import { PlantioService } from '../../service/plantio.service';
import { SensorService } from '../../service/sensor.service';
import { LeituraSensorService } from '../../service/leitura-sensor.service';
import { RegistroIrrigacaoService } from '../../service/registro-irrigacao.service';

import { Propriedade } from '../../models/propriedade.model';
import { Setor } from '../../models/setor.model';
import { Plantio } from '../../models/plantio.model';
import { Sensor } from '../../models/sensor.model';
import { LeituraSensor } from '../../models/leitura-sensor.model';
import { RegistroIrrigacaoResponse } from '../../models/registro-irrigacao.model';

interface BarraConsumoIrrigacao {
  chave: string;
  mes: string;
  volumeAgua: number;
  percentual: number;
}

interface ResumoConsumoIrrigacao {
  volumeAgua: number;
  consumoEnergia: number;
  custoAgua: number;
  custoEnergia: number;
  custoTotal: number;
  registros: number;
}

interface Indicadores {
  propriedades: number;
  setores: number;
  plantiosAtivos: number;
  safrasConcluidas: number;
  sensoresAtivos: number;
  sensoresSemResposta: number;
  bateriasBaixas: number;
  sensoresManutencao: number;
  sensoresInativos: number;
  plantiosPlanejados: number;
  setoresDescanso: number;
  setoresComPlantio: number;
}

interface AlertaDashboard {
  id: string;
  titulo: string;
  descricao: string;
  propriedade: string;
  setor: string;
  severidade: 'danger' | 'warn' | 'secondary';
  icone: string;
  sensorId: number;
}

interface ColheitaDashboard {
  id: number;
  propriedade: string;
  setor: string;
  cultura: string;
  data: Date;
  atrasada: boolean;
}

interface ResumoPropriedade {
  id: number;
  nome: string;
  setores: number;
  plantios: number;
  sensores: number;
  alertas: number;
}

interface AtividadeDashboard {
  id: string;
  titulo: string;
  descricao: string;
  data: Date;
  icone: string;
}

interface CulturaResumo {
  id: number;
  quantidade: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    SelectModule,
    TagModule,
    TableModule,
    DialogModule,
    DatePickerModule,
    InputNumberModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {

  propriedades: Propriedade[] = [];
  setores: Setor[] = [];
  plantios: Plantio[] = [];
  sensores: Sensor[] = [];
  leituras: LeituraSensor[] = [];

  propriedadesFiltradas: Propriedade[] = [];
  setoresFiltrados: Setor[] = [];
  plantiosFiltrados: Plantio[] = [];
  sensoresFiltrados: Sensor[] = [];

  filtroPropriedade = 0;

  opcoesPropriedades: {
    label: string;
    value: number;
  }[] = [
    { label: 'Todas as propriedades', value: 0 }
  ];

  indicadores: Indicadores = this.criarIndicadores();

  alertas: AlertaDashboard[] = [];
  colheitas: ColheitaDashboard[] = [];
  resumoPropriedades: ResumoPropriedade[] = [];
  atividades: AtividadeDashboard[] = [];
  culturasMaisPlantadas: CulturaResumo[] = [];

  carregando = false;
  atualizando = false;
  erro = '';
  avisos: string[] = [];
  ultimaAtualizacao: Date | null = null;

  private intervalo: ReturnType<typeof setInterval> | null = null;
  private requisicaoEmAndamento = false;
  private readonly INTERVALO_MS = 60000;
  private readonly LIMITE_BATERIA = 20;
  private readonly LIMITE_ATIVIDADES = 8;

  // ============================================
  // ANÁLISE DE IRRIGAÇÃO
  // ============================================

  carregandoAnaliseIrrigacao = false;
  erroAnaliseIrrigacao = '';

  registrosAnaliseIrrigacao: RegistroIrrigacaoResponse[] = [];

  barrasConsumoIrrigacao: BarraConsumoIrrigacao[] = [];

  resumoConsumoIrrigacao: ResumoConsumoIrrigacao = {
    volumeAgua: 0,
    consumoEnergia: 0,
    custoAgua: 0,
    custoEnergia: 0,
    custoTotal: 0,
    registros: 0
  };

  private versaoConsultaIrrigacao = 0;

  // ============================================
  // REGISTRO DE IRRIGAÇÃO
  // ============================================

  modalRegistroIrrigacaoAberto = false;
  modalHistoricoIrrigacaoAberto = false;

  salvandoIrrigacao = false;
  carregandoHistoricoIrrigacao = false;

  erroIrrigacao = '';
  mensagemIrrigacao = '';

  registroIrrigacaoResultado: RegistroIrrigacaoResponse | null = null;
  historicoIrrigacoes: RegistroIrrigacaoResponse[] = [];

  propriedadeIrrigacaoId: number | null = null;
  setorIrrigacaoId: number | null = null;

  modoDuracaoIrrigacao: 'MANUAL' | 'PERIODO' = 'MANUAL';

  dataInicioIrrigacao: Date | null =
    new Date(Date.now() - 30 * 60000);

  dataFimIrrigacao: Date | null = null;

  horasIrrigacao = 0;
  minutosIrrigacao = 30;

  constructor(
    private propriedadeService: PropriedadeService,
    private setorService: SetorService,
    private plantioService: PlantioService,
    private sensorService: SensorService,
    private leituraSensorService: LeituraSensorService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private registroIrrigacaoService: RegistroIrrigacaoService
  ) {}

  ngOnInit(): void {
    this.carregarDashboard();

    this.intervalo = setInterval(() => {
      this.carregarDashboard(true);
    }, this.INTERVALO_MS);
  }

  ngOnDestroy(): void {
    if (this.intervalo) {
      clearInterval(this.intervalo);
      this.intervalo = null;
    }
  }

  private criarIndicadores(): Indicadores {
    return {
      propriedades: 0,
      setores: 0,
      plantiosAtivos: 0,
      safrasConcluidas: 0,
      sensoresAtivos: 0,
      sensoresSemResposta: 0,
      bateriasBaixas: 0,
      sensoresManutencao: 0,
      sensoresInativos: 0,
      plantiosPlanejados: 0,
      setoresDescanso: 0,
      setoresComPlantio: 0
    };
  }

  carregarDashboard(silencioso = false): void {
    if (this.requisicaoEmAndamento) return;

    this.requisicaoEmAndamento = true;
    this.atualizando = true;

    if (!silencioso) {
      this.carregando = true;
    }

    this.erro = '';
    const falhas: string[] = [];

    forkJoin({
      propriedades: this.propriedadeService.listarTodos().pipe(
        catchError(erro => {
          console.error('Propriedades:', erro);
          falhas.push('propriedades');
          return of([] as Propriedade[]);
        })
      ),
      setores: this.setorService.listarTodos().pipe(
        catchError(erro => {
          console.error('Setores:', erro);
          falhas.push('setores');
          return of([] as Setor[]);
        })
      ),
      plantios: this.plantioService.listarTodos().pipe(
        catchError(erro => {
          console.error('Plantios:', erro);
          falhas.push('plantios');
          return of([] as Plantio[]);
        })
      ),
      sensores: this.sensorService.listar().pipe(
        catchError(erro => {
          console.error('Sensores:', erro);
          falhas.push('sensores');
          return of([] as Sensor[]);
        })
      ),
      leituras: this.leituraSensorService.listarTodos().pipe(
        catchError(erro => {
          console.error('Leituras:', erro);
          falhas.push('leituras');
          return of([] as LeituraSensor[]);
        })
      )
    })
    .pipe(
      finalize(() => {
        this.requisicaoEmAndamento = false;
        this.carregando = false;
        this.atualizando = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({
      next: dados => {
        if (!falhas.includes('propriedades')) {
          this.propriedades = dados.propriedades;
        }

        if (!falhas.includes('setores')) {
          this.setores = dados.setores;
        }

        if (!falhas.includes('plantios')) {
          this.plantios = dados.plantios;
        }

        if (!falhas.includes('sensores')) {
          this.sensores = dados.sensores;
        }

        if (!falhas.includes('leituras')) {
          this.leituras = dados.leituras;
        }

        this.avisos = falhas.map(
          nome => `Não foi possível atualizar: ${nome}.`
        );

        this.montarOpcoesPropriedades();
        this.aplicarFiltro();
        this.carregarAnaliseIrrigacao();
        this.ultimaAtualizacao = new Date();
      },
      error: erro => {
        console.error('Erro no dashboard:', erro);
        this.erro = 'Não foi possível carregar a Visão Geral.';
      }
    });
  }

  private montarOpcoesPropriedades(): void {
    const ids = new Set(
      this.propriedades
        .map(p => p.id)
        .filter((id): id is number => id != null)
    );

    if (
      this.filtroPropriedade !== 0 &&
      !ids.has(this.filtroPropriedade)
    ) {
      this.filtroPropriedade = 0;
    }

    this.opcoesPropriedades = [
      { label: 'Todas as propriedades', value: 0 },
      ...this.propriedades
        .filter(p => p.id != null)
        .sort((a, b) => a.nome.localeCompare(b.nome))
        .map(p => ({
          label: p.nome,
          value: p.id!
        }))
    ];
  }

  aplicarFiltro(): void {
    const propriedadeId = this.filtroPropriedade;

    this.propriedadesFiltradas = propriedadeId === 0
      ? [...this.propriedades]
      : this.propriedades.filter(p => p.id === propriedadeId);

    this.setoresFiltrados = this.setores.filter(setor =>
      propriedadeId === 0 ||
      this.idPropriedadeSetor(setor) === propriedadeId
    );

    const idsSetores = new Set(
      this.setoresFiltrados
        .map(s => s.id)
        .filter((id): id is number => id != null)
    );

    this.plantiosFiltrados = this.plantios.filter(
      p => idsSetores.has(this.idSetorPlantio(p))
    );

    this.sensoresFiltrados = this.sensores.filter(
      s => idsSetores.has(this.idSetorSensor(s))
    );

    this.calcularIndicadores();
    this.montarAlertas();
    this.montarColheitas();
    this.montarResumoPropriedades();
    this.montarCulturas();
    this.montarAtividades();
    this.calcularAnaliseIrrigacao();
  }

  private idPropriedadeSetor(setor: Setor): number {
    const s = setor as any;

    return Number(
      s.propriedade?.id ??
      s.propriedade_id ??
      s.propriedadeId ??
      0
    );
  }

  private idSetorPlantio(plantio: Plantio): number {
    const p = plantio as any;

    const setorDireto =
      p.setor?.id ??
      p.setor_id ??
      p.setorId;

    if (setorDireto != null) {
      return Number(setorDireto);
    }

    for (const setor of this.setores) {
      const plantiosDoSetor = (setor as any).plantios ?? [];

      const encontrado = plantiosDoSetor.some(
        (plantioSetor: any) =>
          Number(plantioSetor.id) === Number(p.id)
      );

      if (encontrado) {
        return Number(setor.id);
      }
    }

    return 0;
  }

  private idCulturaPlantio(plantio: Plantio): number {
    const p = plantio as any;

    return Number(
      p.cultura?.id ??
      p.cultura_id ??
      p.culturaId ??
      0
    );
  }

  private nomeCulturaPlantio(plantio: Plantio): string {
    const p = plantio as any;

    return (
      p.cultura?.nomePopular ??
      p.cultura?.nome ??
      `Cultura #${this.idCulturaPlantio(plantio)}`
    );
  }

  private idSetorSensor(sensor: Sensor): number {
    const s = sensor as any;

    return Number(
      s.setor?.id ??
      s.setorId ??
      s.setor_id ??
      0
    );
  }

  private statusPlantio(plantio: Plantio): string {
    return String(plantio.statusPlantio ?? '').toUpperCase();
  }

  private statusSensor(sensor: Sensor): string {
    return String(sensor.status ?? '').toUpperCase();
  }

  private ultimaLeituraPorSensor(): Map<number, LeituraSensor> {
    const mapa = new Map<number, LeituraSensor>();

    for (const leitura of this.leituras) {
      const sensorId = Number(
        (leitura as any).sensorId ??
        (leitura as any).sensor?.id ??
        0
      );

      if (!sensorId) continue;

      const anterior = mapa.get(sensorId);

      if (
        !anterior ||
        this.paraData(leitura.timestamp).getTime() >
        this.paraData(anterior.timestamp).getTime()
      ) {
        mapa.set(sensorId, leitura);
      }
    }

    return mapa;
  }

  private bateriaSensor(
    sensor: Sensor,
    ultimas: Map<number, LeituraSensor>
  ): number | null {
    if (sensor.id == null) return null;

    const leitura = ultimas.get(sensor.id);

    if (leitura?.bateriaPorcentagem != null) {
      return Number(leitura.bateriaPorcentagem);
    }

    return sensor.nivelBateria != null
      ? Number(sensor.nivelBateria)
      : null;
  }

  private calcularIndicadores(): void {
    const ultimas = this.ultimaLeituraPorSensor();

    const idsSetoresComPlantio = new Set(
      this.plantiosFiltrados
        .filter(p => this.statusPlantio(p) === 'EM_ANDAMENTO')
        .map(p => this.idSetorPlantio(p))
    );

    this.indicadores = {
      propriedades: this.propriedadesFiltradas.length,
      setores: this.setoresFiltrados.length,
      plantiosAtivos: this.plantiosFiltrados.filter(
        p => this.statusPlantio(p) === 'EM_ANDAMENTO'
      ).length,
      safrasConcluidas: this.plantiosFiltrados.filter(
        p => this.statusPlantio(p) === 'CONCLUIDO'
      ).length,
      sensoresAtivos: this.sensoresFiltrados.filter(
        s => this.statusSensor(s) === 'ATIVO'
      ).length,
      sensoresSemResposta: this.sensoresFiltrados.filter(
        s => this.statusSensor(s) === 'SEM_RESPOSTA'
      ).length,
      bateriasBaixas: this.sensoresFiltrados.filter(s => {
        const bateria = this.bateriaSensor(s, ultimas);
        return bateria != null && bateria <= this.LIMITE_BATERIA;
      }).length,
      sensoresManutencao: this.sensoresFiltrados.filter(
        s => this.statusSensor(s) === 'MANUTENCAO'
      ).length,
      sensoresInativos: this.sensoresFiltrados.filter(
        s => this.statusSensor(s) === 'INATIVO'
      ).length,
      plantiosPlanejados: this.plantiosFiltrados.filter(
        p => this.statusPlantio(p) === 'PLANEJADO'
      ).length,
      setoresDescanso: this.setoresFiltrados.filter(
        s => s.id != null && !idsSetoresComPlantio.has(s.id)
      ).length,
      setoresComPlantio: this.setoresFiltrados.filter(
        s => s.id != null && idsSetoresComPlantio.has(s.id)
      ).length
    };
  }

  private nomePropriedade(id: number): string {
    return this.propriedades.find(p => p.id === id)?.nome
      ?? `Propriedade #${id}`;
  }

  private setorPorId(id: number): Setor | undefined {
    return this.setores.find(s => s.id === id);
  }

  private montarAlertas(): void {
    const ultimas = this.ultimaLeituraPorSensor();
    const alertas: AlertaDashboard[] = [];

    for (const sensor of this.sensoresFiltrados) {
      if (sensor.id == null) continue;

      const setor = this.setorPorId(this.idSetorSensor(sensor));

      const propriedade = setor
        ? this.nomePropriedade(this.idPropriedadeSetor(setor))
        : 'Propriedade não identificada';

      const local = setor?.nome ?? 'Setor não identificado';
      const status = this.statusSensor(sensor);
      const ultima = ultimas.get(sensor.id);
      const bateria = this.bateriaSensor(sensor, ultimas);

      if (status === 'SEM_RESPOSTA') {
        alertas.push({
          id: `sem-resposta-${sensor.id}`,
          titulo: `Sensor #${sensor.id} sem resposta`,
          descricao: ultima
            ? `Última leitura: ${this.formatarData(ultima.timestamp)}`
            : 'Nenhuma leitura registrada',
          propriedade,
          setor: local,
          severidade: 'danger',
          icone: 'pi-wifi',
          sensorId: sensor.id
        });
      }

      if (bateria != null && bateria <= this.LIMITE_BATERIA) {
        alertas.push({
          id: `bateria-${sensor.id}`,
          titulo: `Sensor #${sensor.id} com bateria baixa`,
          descricao: `Bateria em ${bateria}%`,
          propriedade,
          setor: local,
          severidade: 'warn',
          icone: 'pi-exclamation-triangle',
          sensorId: sensor.id
        });
      }

      if (status === 'MANUTENCAO') {
        alertas.push({
          id: `manutencao-${sensor.id}`,
          titulo: `Sensor #${sensor.id} em manutenção`,
          descricao: 'Equipamento marcado para manutenção',
          propriedade,
          setor: local,
          severidade: 'secondary',
          icone: 'pi-wrench',
          sensorId: sensor.id
        });
      }
    }

    const ordem = { danger: 0, warn: 1, secondary: 2 };

    this.alertas = alertas.sort(
      (a, b) => ordem[a.severidade] - ordem[b.severidade]
    );
  }

  private paraData(valor: Date | string | null | undefined): Date {
    if (!valor) return new Date(NaN);

    if (valor instanceof Date) return valor;

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return new Date(`${valor}T00:00:00`);
    }

    return new Date(valor);
  }

  formatarData(valor: Date | string | null | undefined): string {
    const data = this.paraData(valor);

    return Number.isNaN(data.getTime())
      ? 'Data indisponível'
      : data.toLocaleString('pt-BR');
  }

  private montarColheitas(): void {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    this.colheitas = this.plantiosFiltrados
      .filter(p =>
        this.statusPlantio(p) === 'EM_ANDAMENTO' &&
        p.dataColheitaEstimada != null &&
        p.id != null
      )
      .map(p => {
        const setor = this.setorPorId(this.idSetorPlantio(p));
        const data = this.paraData(p.dataColheitaEstimada);

        return {
          id: p.id!,
          propriedade: setor
            ? this.nomePropriedade(this.idPropriedadeSetor(setor))
            : 'Não identificada',
          setor: setor?.nome ?? 'Não identificado',
          cultura: this.nomeCulturaPlantio(p),
          data,
          atrasada: data < hoje
        };
      })
      .filter(p => !Number.isNaN(p.data.getTime()))
      .sort((a, b) => a.data.getTime() - b.data.getTime())
      .slice(0, 8);
  }

  private montarCulturas(): void {
    const contagem = new Map<number, number>();

    for (const plantio of this.plantiosFiltrados) {
      const id = this.idCulturaPlantio(plantio);

      if (!id) continue;

      contagem.set(id, (contagem.get(id) ?? 0) + 1);
    }

    this.culturasMaisPlantadas = [...contagem.entries()]
      .map(([id, quantidade]) => ({ id, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 5);
  }

  nomeCulturaPorId(id: number): string {
    const plantio = this.plantiosFiltrados.find(
      p => this.idCulturaPlantio(p) === id
    );

    return plantio
      ? this.nomeCulturaPlantio(plantio)
      : `Cultura #${id}`;
  }

  private montarResumoPropriedades(): void {
    const ultimas = this.ultimaLeituraPorSensor();

    this.resumoPropriedades = this.propriedadesFiltradas
      .filter(p => p.id != null)
      .map(propriedade => {
        const id = propriedade.id!;

        const setores = this.setores.filter(
          s => this.idPropriedadeSetor(s) === id
        );

        const idsSetores = new Set(
          setores.map(s => s.id).filter(
            (valor): valor is number => valor != null
          )
        );

        const sensores = this.sensores.filter(
          s => idsSetores.has(this.idSetorSensor(s))
        );

        const plantios = this.plantios.filter(
          p => idsSetores.has(this.idSetorPlantio(p)) &&
          this.statusPlantio(p) === 'EM_ANDAMENTO'
        );

        let alertas = 0;

        for (const sensor of sensores) {
          const status = this.statusSensor(sensor);
          const bateria = this.bateriaSensor(sensor, ultimas);

          if (status === 'SEM_RESPOSTA') alertas++;
          if (status === 'MANUTENCAO') alertas++;

          if (bateria != null && bateria <= this.LIMITE_BATERIA) {
            alertas++;
          }
        }

        return {
          id,
          nome: propriedade.nome,
          setores: setores.length,
          plantios: plantios.length,
          sensores: sensores.length,
          alertas
        };
      })
      .sort(
        (a, b) =>
          b.alertas - a.alertas ||
          a.nome.localeCompare(b.nome)
      );
  }

  private montarAtividades(): void {
    const atividades: AtividadeDashboard[] = [];

    const idsSensores = new Set(
      this.sensoresFiltrados
        .map(s => s.id)
        .filter((id): id is number => id != null)
    );

    for (const leitura of this.leituras) {
      const sensorId = Number(
        (leitura as any).sensorId ??
        (leitura as any).sensor?.id ??
        0
      );

      if (!idsSensores.has(sensorId)) continue;

      const data = this.paraData(leitura.timestamp);

      if (Number.isNaN(data.getTime())) continue;

      atividades.push({
        id: `leitura-${leitura.id ?? `${sensorId}-${leitura.timestamp}`}`,
        titulo: `Leitura recebida - Sensor #${sensorId}`,
        descricao: `${Math.round(leitura.valorTratado)}%`,
        data,
        icone: 'pi-chart-line'
      });
    }

    for (const plantio of this.plantiosFiltrados) {
      const setor = this.setorPorId(
        this.idSetorPlantio(plantio)
      );

      const local = setor?.nome ?? 'Setor não identificado';
      const nomeCultura = this.nomeCulturaPlantio(plantio);
      const dataPlantio = this.paraData(plantio.dataPlantio);

      if (!Number.isNaN(dataPlantio.getTime())) {
        atividades.push({
          id: `plantio-${plantio.id}`,
          titulo: 'Plantio registrado',
          descricao: `${local} - ${nomeCultura}`,
          data: dataPlantio,
          icone: 'pi-sun'
        });
      }

      if (
        this.statusPlantio(plantio) === 'CONCLUIDO' &&
        plantio.dataColheitaReal
      ) {
        const dataColheita = this.paraData(
          plantio.dataColheitaReal
        );

        if (!Number.isNaN(dataColheita.getTime())) {
          atividades.push({
            id: `colheita-${plantio.id}`,
            titulo: 'Colheita concluída',
            descricao: `${local} - ${nomeCultura}`,
            data: dataColheita,
            icone: 'pi-check-circle'
          });
        }
      }
    }

    this.atividades = atividades
      .sort((a, b) => b.data.getTime() - a.data.getTime())
      .slice(0, this.LIMITE_ATIVIDADES);
  }

  selecionarPropriedade(id: number): void {
    this.filtroPropriedade = id;
    this.aplicarFiltro();
    this.carregarAnaliseIrrigacao();
  }

  abrirPropriedade(id: number): void {
    this.router.navigate([
      '/admin/propriedades/detalhes',
      id
    ]);
  }

  abrirSensor(id: number): void {
    this.router.navigate([
      '/admin/sensores',
      id,
      'detalhes'
    ]);
  }

  get totalAlertas(): number {
    return this.alertas.length;
  }

  get totalPlantios(): number {
    return this.indicadores.plantiosAtivos +
      this.indicadores.plantiosPlanejados +
      this.indicadores.safrasConcluidas;
  }

  trackById(
    _: number,
    item: { id: number | string }
  ): number | string {
    return item.id;
  }

  // ============================================
  // CONTROLE DE IRRIGAÇÃO
  // ============================================

  get opcoesPropriedadesIrrigacao(): {
    label: string;
    value: number;
  }[] {
    return this.propriedades
      .filter(p => p.id != null)
      .map(p => ({
        label: p.nome,
        value: Number(p.id)
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  get opcoesSetoresIrrigacao(): {
    label: string;
    value: number;
  }[] {
    if (this.propriedadeIrrigacaoId == null) {
      return [];
    }

    return this.setores
      .filter(s =>
        s.id != null &&
        this.idPropriedadeSetor(s) === this.propriedadeIrrigacaoId
      )
      .map(s => ({
        label: s.nome,
        value: Number(s.id)
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  get duracaoTotalIrrigacao(): number {
    if (this.modoDuracaoIrrigacao === 'MANUAL') {
      return Math.round(
        Number(this.horasIrrigacao || 0) * 60 +
        Number(this.minutosIrrigacao || 0)
      );
    }

    if (!this.dataInicioIrrigacao || !this.dataFimIrrigacao) {
      return 0;
    }

    return Math.round(
      (
        this.dataFimIrrigacao.getTime() -
        this.dataInicioIrrigacao.getTime()
      ) / 60000
    );
  }

  abrirRegistroIrrigacao(): void {
    this.erroIrrigacao = '';
    this.mensagemIrrigacao = '';
    this.registroIrrigacaoResultado = null;

    this.propriedadeIrrigacaoId =
      this.filtroPropriedade !== 0
        ? this.filtroPropriedade
        : null;

    this.setorIrrigacaoId = null;
    this.modoDuracaoIrrigacao = 'MANUAL';

    this.dataInicioIrrigacao =
      new Date(Date.now() - 30 * 60000);

    this.dataFimIrrigacao = null;
    this.horasIrrigacao = 0;
    this.minutosIrrigacao = 30;

    this.modalRegistroIrrigacaoAberto = true;
    this.cdr.detectChanges();
  }

  alterarPropriedadeIrrigacao(): void {
    this.setorIrrigacaoId = null;
    this.erroIrrigacao = '';
  }

  alterarModoDuracaoIrrigacao(
    modo: 'MANUAL' | 'PERIODO'
  ): void {
    this.modoDuracaoIrrigacao = modo;
    this.erroIrrigacao = '';

    if (
      modo === 'PERIODO' &&
      this.dataInicioIrrigacao &&
      !this.dataFimIrrigacao
    ) {
      this.dataFimIrrigacao = new Date(
        this.dataInicioIrrigacao.getTime() + 30 * 60000
      );
    }
  }

  private formatarDataLocalIrrigacao(data: Date): string {
    const dois = (n: number) =>
      String(n).padStart(2, '0');

    return (
      `${data.getFullYear()}-` +
      `${dois(data.getMonth() + 1)}-` +
      `${dois(data.getDate())}T` +
      `${dois(data.getHours())}:` +
      `${dois(data.getMinutes())}:` +
      `${dois(data.getSeconds())}`
    );
  }

  salvarRegistroIrrigacao(): void {
    this.erroIrrigacao = '';
    this.mensagemIrrigacao = '';

    if (this.salvandoIrrigacao) return;

    if (!this.propriedadeIrrigacaoId || !this.setorIrrigacaoId) {
      this.erroIrrigacao =
        'Selecione a propriedade e o setor.';
      return;
    }

    if (
      !this.opcoesSetoresIrrigacao.some(
        s => s.value === this.setorIrrigacaoId
      )
    ) {
      this.erroIrrigacao =
        'O setor selecionado não pertence à propriedade.';
      return;
    }

    const inicio = this.dataInicioIrrigacao;
    const duracao = this.duracaoTotalIrrigacao;

    if (
      !inicio ||
      Number.isNaN(inicio.getTime()) ||
      inicio.getTime() > Date.now()
    ) {
      this.erroIrrigacao =
        'Informe uma data de início válida, que não esteja no futuro.';
      return;
    }

    if (
      this.modoDuracaoIrrigacao === 'MANUAL' &&
      (
        !Number.isInteger(this.horasIrrigacao) ||
        this.horasIrrigacao < 0 ||
        !Number.isInteger(this.minutosIrrigacao) ||
        this.minutosIrrigacao < 0 ||
        this.minutosIrrigacao > 59
      )
    ) {
      this.erroIrrigacao =
        'Informe horas e minutos válidos (minutos entre 0 e 59).';
      return;
    }

    if (
      this.modoDuracaoIrrigacao === 'PERIODO' &&
      (
        !this.dataFimIrrigacao ||
        Number.isNaN(this.dataFimIrrigacao.getTime()) ||
        this.dataFimIrrigacao.getTime() > Date.now()
      )
    ) {
      this.erroIrrigacao =
        'Informe um horário de término válido, que não esteja no futuro.';
      return;
    }

    if (!Number.isSafeInteger(duracao) || duracao < 1) {
      this.erroIrrigacao =
        'A duração deve ser de pelo menos 1 minuto, com término após o início.';
      return;
    }

    if (
      inicio.getTime() + duracao * 60000 >
      Date.now() + 60000
    ) {
      this.erroIrrigacao =
        'A irrigação não pode terminar no futuro.';
      return;
    }

    this.salvandoIrrigacao = true;
    this.registroIrrigacaoResultado = null;

    this.registroIrrigacaoService.criar({
      setorId: this.setorIrrigacaoId,
      dataIrrigacao: this.formatarDataLocalIrrigacao(inicio),
      duracaoMinutos: duracao
    })
    .pipe(
      finalize(() => {
        this.salvandoIrrigacao = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({
      next: registro => {
        this.registroIrrigacaoResultado = registro;
        this.mensagemIrrigacao =
          'Irrigação registrada com sucesso!';

        this.carregarHistoricoIrrigacao();
        this.carregarAnaliseIrrigacao();
        this.cdr.detectChanges();
      },
      error: err => {
        console.error('Erro ao registrar irrigação:', err);

        this.erroIrrigacao =
          err?.error?.message ||
          err?.error?.mensagem ||
          'Não foi possível registrar a irrigação. Verifique o dispositivo ativo e as tarifas da propriedade.';

        this.cdr.detectChanges();
      }
    });
  }

  abrirHistoricoIrrigacao(): void {
    this.erroIrrigacao = '';
    this.modalHistoricoIrrigacaoAberto = true;
    this.carregarHistoricoIrrigacao();
  }

  carregarHistoricoIrrigacao(): void {
    const propriedadeId =
      this.propriedadeIrrigacaoId ??
      (this.filtroPropriedade || null);

    if (!propriedadeId) {
      this.historicoIrrigacoes = [];
      this.erroIrrigacao =
        'Selecione uma propriedade para consultar o histórico.';
      this.cdr.detectChanges();
      return;
    }

    this.carregandoHistoricoIrrigacao = true;

    this.registroIrrigacaoService
      .listarPorPropriedade(propriedadeId)
      .pipe(
        finalize(() => {
          this.carregandoHistoricoIrrigacao = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: registros => {
          this.historicoIrrigacoes = this.setorIrrigacaoId
            ? registros.filter(
                r => r.setorId === this.setorIrrigacaoId
              )
            : registros;

          this.cdr.detectChanges();
        },
        error: err => {
          console.error(
            'Erro ao consultar histórico de irrigação:',
            err
          );

          this.erroIrrigacao =
            'Não foi possível consultar o histórico de irrigação.';

          this.cdr.detectChanges();
        }
      });
  }

  formatarValorIrrigacao(
    valor: number | null | undefined,
    casas = 2
  ): string {
    return Number(valor ?? 0).toLocaleString('pt-BR', {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas
    });
  }

  formatarMoedaIrrigacao(
    valor: number | null | undefined
  ): string {
    return Number(valor ?? 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  // ============================================
  // ANÁLISE MENSAL E GRÁFICO DE IRRIGAÇÃO
  // ============================================

  carregarAnaliseIrrigacao(): void {
    const versao = ++this.versaoConsultaIrrigacao;

    const ids = this.propriedadesFiltradas
      .map(p => p.id)
      .filter((id): id is number => id != null);

    this.erroAnaliseIrrigacao = '';

    if (ids.length === 0) {
      this.registrosAnaliseIrrigacao = [];
      this.carregandoAnaliseIrrigacao = false;
      this.calcularAnaliseIrrigacao();
      return;
    }

    this.carregandoAnaliseIrrigacao = true;

    forkJoin(
      ids.map(id =>
        this.registroIrrigacaoService
          .listarPorPropriedade(id)
          .pipe(
            map(registros => ({
              registros,
              falhou: false
            })),
            catchError(erro => {
              console.error(
                `Erro ao carregar irrigação da propriedade ${id}:`,
                erro
              );

              return of({
                registros: [] as RegistroIrrigacaoResponse[],
                falhou: true
              });
            })
          )
      )
    ).subscribe({
      next: respostas => {
        if (versao !== this.versaoConsultaIrrigacao) {
          return;
        }

        this.registrosAnaliseIrrigacao =
          respostas.flatMap(r => r.registros);

        if (respostas.some(r => r.falhou)) {
          this.erroAnaliseIrrigacao =
            'Algumas propriedades não puderam ser consultadas. Os totais podem estar incompletos.';
        }

        this.carregandoAnaliseIrrigacao = false;
        this.calcularAnaliseIrrigacao();
        this.cdr.detectChanges();
      },
      error: erro => {
        if (versao !== this.versaoConsultaIrrigacao) {
          return;
        }

        console.error('Erro na análise de irrigação:', erro);

        this.erroAnaliseIrrigacao =
          'Não foi possível carregar a análise de irrigação.';

        this.carregandoAnaliseIrrigacao = false;
        this.cdr.detectChanges();
      }
    });
  }

  private calcularAnaliseIrrigacao(): void {
    const hoje = new Date();

    const mesAtual =
      hoje.getFullYear() * 12 + hoje.getMonth();

    const idsSetores = new Set(
      this.setoresFiltrados
        .map(s => s.id)
        .filter((id): id is number => id != null)
    );

    const registros = this.registrosAnaliseIrrigacao.filter(
      r => idsSetores.has(Number(r.setorId))
    );

    const registrosDoMes = registros.filter(registro => {
      const data = this.paraData(registro.dataIrrigacao);

      return !Number.isNaN(data.getTime()) &&
        data.getFullYear() * 12 + data.getMonth() === mesAtual;
    });

    const somar = (
      campo: keyof RegistroIrrigacaoResponse
    ): number => {
      return registrosDoMes.reduce(
        (total, registro) =>
          total + Number(registro[campo] ?? 0),
        0
      );
    };

    this.resumoConsumoIrrigacao = {
      volumeAgua: somar('volumeAgua'),
      consumoEnergia: somar('consumoEnergia'),
      custoAgua: somar('custoAgua'),
      custoEnergia: somar('custoEnergia'),
      custoTotal: somar('custoTotal'),
      registros: registrosDoMes.length
    };

    const meses: BarraConsumoIrrigacao[] = [];

    for (let i = 5; i >= 0; i--) {
      const data = new Date(
        hoje.getFullYear(),
        hoje.getMonth() - i,
        1
      );

      const chave =
        `${data.getFullYear()}-` +
        `${String(data.getMonth() + 1).padStart(2, '0')}`;

      const mes = data
        .toLocaleDateString('pt-BR', { month: 'short' })
        .replace('.', '');

      meses.push({
        chave,
        mes,
        volumeAgua: 0,
        percentual: 0
      });
    }

    for (const registro of registros) {
      const data = this.paraData(registro.dataIrrigacao);

      if (Number.isNaN(data.getTime())) {
        continue;
      }

      const chave =
        `${data.getFullYear()}-` +
        `${String(data.getMonth() + 1).padStart(2, '0')}`;

      const barra = meses.find(
        m => m.chave === chave
      );

      if (barra) {
        barra.volumeAgua += Number(registro.volumeAgua ?? 0);
      }
    }

    const maximo = Math.max(
      0,
      ...meses.map(m => m.volumeAgua)
    );

    this.barrasConsumoIrrigacao = meses.map(m => ({
      ...m,
      percentual: maximo > 0
        ? (m.volumeAgua / maximo) * 100
        : 0
    }));
  }

}
