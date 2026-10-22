
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of, catchError, finalize } from 'rxjs';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';

import { PropriedadeService } from '../../service/propriedade.service';
import { SetorService } from '../../service/setor.service';
import { PlantioService } from '../../service/plantio.service';
import { SensorService } from '../../service/sensor.service';
import { LeituraSensorService } from '../../service/leitura-sensor.service';

import { Propriedade } from '../../models/propriedade.model';
import { Setor } from '../../models/setor.model';
import { Plantio } from '../../models/plantio.model';
import { Sensor } from '../../models/sensor.model';
import { LeituraSensor } from '../../models/leitura-sensor.model';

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
    TableModule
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

  constructor(
    private propriedadeService: PropriedadeService,
    private setorService: SetorService,
    private plantioService: PlantioService,
    private sensorService: SensorService,
    private leituraSensorService: LeituraSensorService,
    private router: Router,
    private cdr: ChangeDetectorRef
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
    if (this.requisicaoEmAndamento) {
      return;
    }

    this.requisicaoEmAndamento = true;
    this.atualizando = true;

    if (!silencioso) {
      this.carregando = true;
    }

    this.erro = '';
    const falhas: string[] = [];

    // Cada consulta é tratada separadamente para que
    // uma API indisponível não esconda os outros dados.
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

        console.log('PROPRIEDADES:', dados.propriedades);
        console.log('SETORES:', dados.setores);
        console.log('PLANTIOS:', dados.plantios);
        console.log('SENSORES:', dados.sensores);
        console.log('FALHAS NAS CONSULTAS:', falhas);
        // Evita trocar dados antigos por listas vazias
        // quando uma consulta individual falha.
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

  // Primeiro tenta encontrar o setor diretamente no plantio
  const setorDireto =
    p.setor?.id ??
    p.setor_id ??
    p.setorId;

  if (setorDireto != null) {
    return Number(setorDireto);
  }

  // Caso o backend não envie o setor no plantio,
  // procura o plantio dentro da lista de cada setor.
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

    // Não substitui bateria desconhecida por zero.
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
      // Setores sem plantio em andamento:
      // indicador operacional, não status oficial de descanso.
      setoresDescanso: this.setoresFiltrados.filter(
        s => s.id != null && !idsSetoresComPlantio.has(s.id)
      ).length,
      setoresComPlantio: this.setoresFiltrados.filter(
      s => s.id != null && idsSetoresComPlantio.has(s.id)
      ).length,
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

    // Datas YYYY-MM-DD interpretadas no horário local.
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
      .sort((a, b) => b.alertas - a.alertas || a.nome.localeCompare(b.nome));
  }


private montarAtividades(): void {
  const atividades: AtividadeDashboard[] = [];

  const idsSensores = new Set(
    this.sensoresFiltrados
      .map(s => s.id)
      .filter((id): id is number => id != null)
  );

  // 1. LEITURAS DOS SENSORES
  for (const leitura of this.leituras) {
    const sensorId = Number(
      (leitura as any).sensorId ??
      (leitura as any).sensor?.id ??
      0
    );

    if (!idsSensores.has(sensorId)) {
      continue;
    }

    const data = this.paraData(leitura.timestamp);

    if (Number.isNaN(data.getTime())) {
      continue;
    }

    atividades.push({
      id: `leitura-${leitura.id ?? `${sensorId}-${leitura.timestamp}`}`,
      titulo: `Leitura recebida - Sensor #${sensorId}`,
      descricao: `${Math.round(leitura.valorTratado)}%`,
      data,
      icone: 'pi-chart-line'
    });
  }

  // 2. REGISTROS DE PLANTIOS E COLHEITAS
  for (const plantio of this.plantiosFiltrados) {
    const setor = this.setorPorId(
      this.idSetorPlantio(plantio)
    );

    const local = setor?.nome ?? 'Setor não identificado';

    const nomeCultura = this.nomeCulturaPlantio(plantio);

    // REGISTRO DE PLANTIO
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

    // REGISTRO DE COLHEITA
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

  // 3. ORDENA AS ATIVIDADES MAIS RECENTES
  this.atividades = atividades
    .sort((a, b) => b.data.getTime() - a.data.getTime())
    .slice(0, this.LIMITE_ATIVIDADES);
}


  selecionarPropriedade(id: number): void {
    this.filtroPropriedade = id;
    this.aplicarFiltro();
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

  trackById(_: number, item: { id: number | string }): number | string {
    return item.id;
  }
}
