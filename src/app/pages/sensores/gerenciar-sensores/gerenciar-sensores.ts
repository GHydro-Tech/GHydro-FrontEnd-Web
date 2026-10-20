
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { SensorService } from '../../../service/sensor.service';

// PrimeNG
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { Popover, PopoverModule } from 'primeng/popover';

@Component({
  selector: 'app-gerenciar-sensores',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    TagModule,
    InputTextModule,
    SelectModule,
    TableModule,
    TooltipModule,
    PopoverModule
  ],
  templateUrl: './gerenciar-sensores.html',
  styleUrl: './gerenciar-sensores.css'
})
export class GerenciarSensores implements OnInit {

  setorId: number = 0;
  propriedadeId: number = 0;

  sensores: any[] = [];
  sensoresFiltrados: any[] = [];

  urlOrigem: string | null = null;

  carregando: boolean = false;
  erroCarregamento: boolean = false;

  buscaId: string = '';
  filtroStatus: string = 'TODOS';

  opcoesStatus = [
    { label: 'Todos', value: 'TODOS' },
    { label: 'Ativos', value: 'ATIVO' },
    { label: 'Inativos', value: 'INATIVO' }
  ];

  totalSensores: number = 0;
  sensoresAtivos: number = 0;
  sensoresInativos: number = 0;
  sensoresBateriaBaixa: number = 0;

  // Limite provisório para alerta de bateria
  limiteBateriaBaixa: number = 20;

  // Sensor selecionado no menu de ações
  sensorSelecionado: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private sensorService: SensorService,
    private cdr: ChangeDetectorRef
  ) {
    const origem = history.state?.urlOrigem;

    if (
      typeof origem === 'string' &&
      origem.startsWith('/admin/propriedades/detalhes/')
    ) {
      this.urlOrigem = origem;
    }
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {

      const id = Number(params.get('setorId'));

      const propriedadeId = Number(
        this.route.snapshot.queryParamMap.get('propriedadeId')
      );

      if (!Number.isInteger(id) || id <= 0) {
        this.erroCarregamento = true;
        return;
      }

      this.setorId = id;
      this.propriedadeId = propriedadeId;

      this.carregarSensores();
    });
  }

  // =====================================
  // CARREGAMENTO DOS SENSORES
  // =====================================

  carregarSensores(): void {
    if (this.setorId <= 0) {
      this.erroCarregamento = true;
      return;
    }

    this.carregando = true;
    this.erroCarregamento = false;
    this.sensorSelecionado = null;

    this.sensorService.listarPorSetor(this.setorId).subscribe({
      next: (dados) => {
        this.sensores = dados ?? [];

        this.calcularIndicadores();
        this.aplicarFiltros();

        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (erro) => {
        console.error(
          'Erro ao carregar sensores do setor:',
          erro
        );

        this.sensores = [];
        this.sensoresFiltrados = [];

        this.calcularIndicadores();

        this.erroCarregamento = true;
        this.carregando = false;

        this.cdr.detectChanges();
      }
    });
  }

  // =====================================
  // INDICADORES
  // =====================================

  calcularIndicadores(): void {
    this.totalSensores = this.sensores.length;

    this.sensoresAtivos = this.sensores.filter(
      sensor => sensor.status === 'ATIVO'
    ).length;

    this.sensoresInativos = this.sensores.filter(
      sensor => sensor.status === 'INATIVO'
    ).length;

    this.sensoresBateriaBaixa = this.sensores.filter(
      sensor =>
        sensor.nivelBateria != null &&
        sensor.nivelBateria < this.limiteBateriaBaixa
    ).length;
  }

  // =====================================
  // FILTROS
  // =====================================

  aplicarFiltros(): void {
    const busca = this.buscaId.trim();

    this.sensoresFiltrados = this.sensores.filter(sensor => {

      const correspondeId =
        !busca || String(sensor.id).includes(busca);

      const correspondeStatus =
        this.filtroStatus === 'TODOS' ||
        sensor.status === this.filtroStatus;

      return correspondeId && correspondeStatus;
    });
  }

  bateriaBaixa(sensor: any): boolean {
    return (
      sensor.nivelBateria != null &&
      sensor.nivelBateria < this.limiteBateriaBaixa
    );
  }

  // =====================================
  // FORMATAÇÃO
  // =====================================

  formatarData(data: string | null): string {
    if (!data) return 'Não informada';

    const partes = data.split('T');

    if (partes.length < 2) return data;

    const [ano, mes, dia] = partes[0].split('-');

    return `${dia}/${mes}/${ano} ${partes[1].substring(0, 5)}`;
  }

  // =====================================
  // MENU DE AÇÕES
  // =====================================

  abrirAcoesSensor(
    event: Event,
    sensor: any,
    popover: Popover
  ): void {
    this.sensorSelecionado = sensor;
    popover.toggle(event);
  }

  editarSensor(sensor: any): void {
    if (!sensor) return;

    // Integraremos ao formulário de edição
    console.log('Editar sensor:', sensor);
  }

  abrirManutencoes(sensor: any): void {
    if (!sensor) return;

    // Integraremos ao histórico de manutenções
    console.log('Manutenções do sensor:', sensor.id);
  }

  excluirSensor(sensor: any): void {
    if (!sensor) return;

    // Integraremos ao método de exclusão do service
    console.log('Excluir sensor:', sensor.id);
  }

  // =====================================
  // NAVEGAÇÃO
  // =====================================

  voltar(): void {
    if (this.urlOrigem) {
      const url = this.urlOrigem.split('?')[0];

      this.router.navigateByUrl(
        `${url}?aba=setores`
      );
      return;
    }

    if (this.propriedadeId > 0) {
      this.router.navigate(
        [
          '/admin/propriedades/detalhes',
          this.propriedadeId
        ],
        {
          queryParams: { aba: 'setores' }
        }
      );
      return;
    }

    console.error(
      'Não foi possível identificar a propriedade de origem.'
    );
  }

  // =====================================
  // CADASTRO E VISUALIZAÇÃO
  // =====================================

  novoSensor(): void {
    // Integraremos ao formulário de cadastro
    console.log(
      'Novo sensor para o setor:',
      this.setorId
    );
  }

  visualizarSensor(sensor: any): void {
    console.log('Visualizar sensor:', sensor);
  }
}
