
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';

import { SensorService } from '../../../service/sensor.service';
import { LeituraSensorService } from '../../../service/leitura-sensor.service';
import { LeituraSensor } from '../../../models/leitura-sensor.model';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TooltipModule } from 'primeng/tooltip';
import { Popover, PopoverModule } from 'primeng/popover';
import { DialogModule } from 'primeng/dialog';
import { CheckboxModule } from 'primeng/checkbox';
import { TextareaModule } from 'primeng/textarea';

interface Opcao {
  label: string;
  value: string;
}

interface SensorDados {
  id: number;
  tipos: string[];
  status: string;
  dataInstalacao: string | null;
  nivelBateria: number | null;
  bateriaAtual?: number | null;
  setor?: {
    id: number;
    nome?: string;
  };
}

interface ManutencaoDados {
  id: number;
  equipamentoId: number;
  tipoEquipamento: string;
  tipoManutencao: string;
  dataManutencao: string;
  descricaoProblema: string | null;
  solucaoAplicada: string | null;
  tecnicoResponsavel: string | null;
}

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
    PopoverModule,
    DialogModule,
    CheckboxModule,
    TextareaModule
  ],
  templateUrl: './gerenciar-sensores.html',
  styleUrl: './gerenciar-sensores.css'
})
export class GerenciarSensores implements OnInit, OnDestroy {

  private readonly API_SENSOR =
    'http://localhost:8080/sensor';

  private readonly API_MANUTENCAO =
    'http://localhost:8080/manutencao';

  // ==========================================
  // ATUALIZAÇÃO AUTOMÁTICA
  // ==========================================

  private atualizacaoAutomatica:
    ReturnType<typeof setInterval> | null = null;

  private requisicaoSensoresEmAndamento = false;

  private readonly INTERVALO_ATUALIZACAO = 60000;

  // ==========================================
  // DADOS DO SETOR
  // ==========================================

  setorId = 0;
  nomeSetor = '';
  propriedadeId = 0;
  urlOrigem: string | null = null;

  sensores: SensorDados[] = [];
  sensoresFiltrados: SensorDados[] = [];

  carregando = false;
  erroCarregamento = false;

  buscaId = '';
  filtroStatus = 'TODOS';

  opcoesStatus: Opcao[] = [
    { label: 'Todos', value: 'TODOS' }
  ];

  opcoesStatusCadastro: Opcao[] = [];
  tiposSensorDisponiveis: Opcao[] = [];

  carregandoTiposSensor = false;
  erroTiposSensor = false;

  carregandoStatusSensor = false;
  erroStatusSensor = false;

  // ==========================================
  // INDICADORES
  // ==========================================

  totalSensores = 0;
  sensoresAtivos = 0;
  sensoresInativos = 0;
  sensoresEmManutencao = 0;
  sensoresSemResposta = 0;
  sensoresBateriaBaixa = 0;

  limiteBateriaBaixa = 20;

  sensorSelecionado: SensorDados | null = null;

  // ==========================================
  // CADASTRO
  // ==========================================

  mostrarModalNovoSensor = false;
  salvandoSensor = false;
  erroCadastro = '';
  dataInstalacaoNovoSensor = '';

  novoSensorDados = {
    tipos: [] as string[],
    status: ''
  };

  // ==========================================
  // EDIÇÃO
  // ==========================================

  mostrarModalEditarSensor = false;
  salvandoEdicao = false;
  erroEdicao = '';

  sensorEmEdicao: SensorDados | null = null;

  edicaoSensorDados = {
    tipos: [] as string[],
    status: '',
    dataInstalacao: ''
  };

  // ==========================================
  // ATIVAR / DESATIVAR
  // ==========================================

  alterandoStatusId: number | null = null;

  erroAcao = '';
  mensagemSucesso = '';

  // ==========================================
  // MANUTENÇÃO
  // ==========================================

  mostrarModalManutencao = false;
  salvandoManutencao = false;
  erroManutencao = '';

  sensorManutencao: SensorDados | null = null;

  opcoesTipoManutencao: Opcao[] = [];

  carregandoTiposManutencao = false;
  erroTiposManutencao = false;

  manutencaoDados = {
    tipoManutencao: '',
    dataManutencao: '',
    descricaoProblema: '',
    solucaoAplicada: '',
    pecasUtilizadas: '',
    tecnicoResponsavel: ''
  };

  // ==========================================
  // HISTÓRICO
  // ==========================================

  mostrarModalHistorico = false;

  sensorHistorico: SensorDados | null = null;

  manutencoes: ManutencaoDados[] = [];

  carregandoHistorico = false;
  erroHistorico = '';

  // ==========================================
  // CONSTRUTOR
  // ==========================================

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private sensorService: SensorService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private leituraSensorService: LeituraSensorService
  ) {

    const origem = history.state?.urlOrigem;

    if (
      typeof origem === 'string' &&
      origem.startsWith('/admin/propriedades/detalhes/')
    ) {
      this.urlOrigem = origem;
    }

    if (typeof history.state?.nomeSetor === 'string') {
      this.nomeSetor = history.state.nomeSetor;
    }
  }

  // ==========================================
  // INICIALIZAÇÃO
  // ==========================================

  ngOnInit(): void {

    this.carregarTiposSensor();
    this.carregarStatusSensor();
    this.carregarTiposManutencao();

    this.route.paramMap.subscribe(params => {

      const id = Number(params.get('setorId'));

      this.propriedadeId = Number(
        this.route.snapshot.queryParamMap.get('propriedadeId')
      );

      if (!Number.isInteger(id) || id <= 0) {
        this.erroCarregamento = true;
        return;
      }

      this.setorId = id;

      if (typeof history.state?.nomeSetor === 'string') {
        this.nomeSetor = history.state.nomeSetor;
      }

      this.carregarSensores();
    });

    // Consulta o backend a cada 60 segundos.
    this.atualizacaoAutomatica = setInterval(() => {

      if (this.podeAtualizarAutomaticamente()) {
        this.carregarSensores(true);
      }

    }, this.INTERVALO_ATUALIZACAO);
  }

  ngOnDestroy(): void {

    if (this.atualizacaoAutomatica !== null) {
      clearInterval(this.atualizacaoAutomatica);
      this.atualizacaoAutomatica = null;
    }
  }

  // ==========================================
  // CONTROLE DA ATUALIZAÇÃO AUTOMÁTICA
  // ==========================================

  private podeAtualizarAutomaticamente(): boolean {

    return (
      this.setorId > 0 &&
      !this.requisicaoSensoresEmAndamento &&
      !this.mostrarModalNovoSensor &&
      !this.mostrarModalEditarSensor &&
      !this.mostrarModalManutencao &&
      !this.mostrarModalHistorico &&
      !this.salvandoSensor &&
      !this.salvandoEdicao &&
      !this.salvandoManutencao &&
      this.alterandoStatusId === null
    );
  }

  // ==========================================
  // LISTAR SENSORES
  // ==========================================

  carregarSensores(silencioso = false): void {

    if (this.setorId <= 0) {
      this.erroCarregamento = true;
      return;
    }

    if (this.requisicaoSensoresEmAndamento) {
      return;
    }

    this.requisicaoSensoresEmAndamento = true;

    if (!silencioso) {
      this.carregando = true;
      this.erroCarregamento = false;
      this.sensorSelecionado = null;
    }

    const setorSolicitado = this.setorId;

    this.sensorService.listarPorSetor(setorSolicitado).subscribe({

      next: dados => {

        this.requisicaoSensoresEmAndamento = false;

        if (setorSolicitado !== this.setorId) {
          return;
        }

        // Preserva os valores das baterias já carregadas.
        const bateriasAnteriores = new Map(
          this.sensores.map(sensor => [
            sensor.id,
            sensor.bateriaAtual
          ])
        );

        this.sensores = (
          (dados ?? []) as SensorDados[]
        ).map(sensor => ({
          ...sensor,
          bateriaAtual:
            bateriasAnteriores.get(sensor.id) ?? null
        }));

        const nome = this.sensores.find(
          sensor => sensor.setor?.nome
        )?.setor?.nome;

        if (nome) {
          this.nomeSetor = nome;
        }

        this.calcularIndicadores();
        this.aplicarFiltros();

        this.carregando = false;
        this.erroCarregamento = false;

        this.cdr.detectChanges();

        // Atualiza as baterias com as últimas leituras.
        this.carregarBateriasSensores();
      },

      error: erro => {

        this.requisicaoSensoresEmAndamento = false;

        console.error(
          'Erro ao carregar sensores:',
          erro
        );

        if (!silencioso) {

          this.sensores = [];
          this.sensoresFiltrados = [];

          this.calcularIndicadores();

          this.erroCarregamento = true;
          this.carregando = false;
        }

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // BATERIA BASEADA NAS ÚLTIMAS LEITURAS
  // ==========================================

  carregarBateriasSensores(): void {

    if (!this.sensores || this.sensores.length === 0) {
      return;
    }

    const setorSolicitado = this.setorId;

    this.sensores.forEach(sensor => {

      this.leituraSensorService
        .listarPorSensor(sensor.id)
        .subscribe({

          next: (leituras: LeituraSensor[]) => {

            if (setorSolicitado !== this.setorId) {
              return;
            }

            const bateriaAtual =
              this.obterBateriaMaisRecente(leituras);

            this.sensores = this.sensores.map(s =>
              s.id === sensor.id
                ? { ...s, bateriaAtual }
                : s
            );

            this.calcularIndicadores();
            this.aplicarFiltros();

            this.cdr.detectChanges();
          },

          error: erro => {

            console.error(
              `Erro ao carregar bateria do sensor ${sensor.id}:`,
              erro
            );
          }
        });
    });
  }

  private obterBateriaMaisRecente(
    leituras: LeituraSensor[]
  ): number | null {

    if (!leituras || leituras.length === 0) {
      return null;
    }

    const ultimaLeitura = [...leituras].sort(
      (a, b) =>
        new Date(b.timestamp).getTime() -
        new Date(a.timestamp).getTime()
    )[0];

    return ultimaLeitura.bateriaPorcentagem ?? null;
  }

  // ==========================================
  // CARREGAR TIPOS DE SENSOR
  // ==========================================

  carregarTiposSensor(): void {

    this.carregandoTiposSensor = true;
    this.erroTiposSensor = false;

    this.sensorService.listarTiposSensor().subscribe({

      next: tipos => {

        this.tiposSensorDisponiveis = tipos.map(tipo => ({
          label: this.formatarTipoSensor(tipo),
          value: tipo
        }));

        this.carregandoTiposSensor = false;
        this.cdr.detectChanges();
      },

      error: erro => {

        console.error('Erro ao carregar tipos:', erro);

        this.tiposSensorDisponiveis = [];
        this.erroTiposSensor = true;
        this.carregandoTiposSensor = false;

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // CARREGAR STATUS
  // ==========================================

  carregarStatusSensor(): void {

    this.carregandoStatusSensor = true;
    this.erroStatusSensor = false;

    this.sensorService.listarStatusSensor().subscribe({

      next: status => {

        const opcoes = status.map(valor => ({
          label: this.formatarStatusSensor(valor),
          value: valor
        }));

        // SEM_RESPOSTA é controlado pelo backend.
        // Não aparece como opção manual de cadastro.
        this.opcoesStatusCadastro = opcoes.filter(
          opcao => opcao.value !== 'SEM_RESPOSTA'
        );

        // Todos os status aparecem no filtro.
        this.opcoesStatus = [
          { label: 'Todos', value: 'TODOS' },
          ...opcoes
        ];

        this.carregandoStatusSensor = false;
        this.cdr.detectChanges();
      },

      error: erro => {

        console.error('Erro ao carregar status:', erro);

        this.opcoesStatus = [
          { label: 'Todos', value: 'TODOS' },
          { label: 'Ativo', value: 'ATIVO' },
          { label: 'Inativo', value: 'INATIVO' },
          { label: 'Em manutenção', value: 'MANUTENCAO' },
          { label: 'Sem resposta', value: 'SEM_RESPOSTA' }
        ];

        this.erroStatusSensor = true;
        this.carregandoStatusSensor = false;

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // TIPOS DE MANUTENÇÃO
  // ==========================================

  carregarTiposManutencao(): void {

    this.carregandoTiposManutencao = true;
    this.erroTiposManutencao = false;

    this.http.get<string[]>(
      `${this.API_MANUTENCAO}/tipos`
    ).subscribe({

      next: tipos => {

        this.opcoesTipoManutencao = tipos.map(tipo => ({
          label: this.formatarTipoManutencao(tipo),
          value: tipo
        }));

        this.carregandoTiposManutencao = false;
        this.cdr.detectChanges();
      },

      error: erro => {

        console.error(
          'Erro ao carregar tipos de manutenção:',
          erro
        );

        this.opcoesTipoManutencao = [];
        this.erroTiposManutencao = true;
        this.carregandoTiposManutencao = false;

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // FORMATAÇÕES
  // ==========================================

  formatarTipoSensor(tipo: string): string {

    const nomes: Record<string, string> = {
      TEMPERATURA: 'Temperatura',
      UMIDADE: 'Umidade',
      VAZAO: 'Vazão',
      PRESSAO: 'Pressão',
      TENSAO: 'Tensão'
    };

    return nomes[tipo] ?? tipo.replace(/_/g, ' ');
  }

  formatarStatusSensor(status: string): string {

    const nomes: Record<string, string> = {
      ATIVO: 'Ativo',
      INATIVO: 'Inativo',
      MANUTENCAO: 'Em manutenção',
      SEM_RESPOSTA: 'Sem resposta'
    };

    return nomes[status] ?? status.replace(/_/g, ' ');
  }

  formatarTipoManutencao(tipo: string): string {

    const nomes: Record<string, string> = {
      PREVENTIVA: 'Preventiva',
      CORRETIVA: 'Corretiva',
      TROCA_BATERIA: 'Troca de bateria',
      CALIBRACAO: 'Calibração',
      SUBSTITUICAO_EQUIPAMENTO:
        'Substituição de equipamento'
    };

    return nomes[tipo] ?? tipo.replace(/_/g, ' ');
  }

  // ==========================================
  // INDICADORES
  // ==========================================

  calcularIndicadores(): void {

    this.totalSensores = this.sensores.length;

    this.sensoresAtivos = this.sensores.filter(
      s => s.status === 'ATIVO'
    ).length;

    this.sensoresInativos = this.sensores.filter(
      s => s.status === 'INATIVO'
    ).length;

    this.sensoresEmManutencao = this.sensores.filter(
      s => s.status === 'MANUTENCAO'
    ).length;

    this.sensoresSemResposta = this.sensores.filter(
      s => s.status === 'SEM_RESPOSTA'
    ).length;

    this.sensoresBateriaBaixa = this.sensores.filter(
      s =>
        s.bateriaAtual != null &&
        s.bateriaAtual <= this.limiteBateriaBaixa
    ).length;
  }

  // ==========================================
  // FILTROS
  // ==========================================

  aplicarFiltros(): void {

    const busca = this.buscaId.trim();

    this.sensoresFiltrados = this.sensores.filter(s =>
      (!busca || String(s.id).includes(busca)) &&
      (
        this.filtroStatus === 'TODOS' ||
        s.status === this.filtroStatus
      )
    );
  }

  // ==========================================
  // REGRA DE BATERIA BAIXA
  // ==========================================

  bateriaBaixa(sensor: SensorDados): boolean {

    return (
      sensor.bateriaAtual != null &&
      sensor.bateriaAtual <= this.limiteBateriaBaixa
    );
  }

  // ==========================================
  // FORMATAÇÃO DE DATA
  // ==========================================

  formatarData(data: string | null): string {

    if (!data) {
      return 'Não informada';
    }

    const [parteData, parteHora] = data.split('T');
    const [ano, mes, dia] = parteData.split('-');

    if (!ano || !mes || !dia) {
      return data;
    }

    const dataFormatada = `${dia}/${mes}/${ano}`;

    if (
      !parteHora ||
      parteHora.startsWith('00:00:00')
    ) {
      return dataFormatada;
    }

    return (
      `${dataFormatada} ${parteHora.substring(0, 5)}`
    );
  }

  private dataParaInput(data: string | null): string {

    return data ? data.substring(0, 10) : '';
  }

  private dataLocalDateTime(data: string): string {

    return `${data}T00:00:00`;
  }

  private dataValida(data: string): boolean {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      return false;
    }

    const [ano, mes, dia] = data.split('-').map(Number);

    const valor = new Date(ano, mes - 1, dia);

    return (
      valor.getFullYear() === ano &&
      valor.getMonth() === mes - 1 &&
      valor.getDate() === dia
    );
  }

  private tiposValidos(tipos: string[]): boolean {

    const permitidos = this.tiposSensorDisponiveis.map(
      tipo => tipo.value
    );

    return (
      tipos.length > 0 &&
      tipos.every(tipo => permitidos.includes(tipo))
    );
  }

  private statusValido(status: string): boolean {

    return this.opcoesStatusCadastro.some(
      opcao => opcao.value === status
    );
  }

  // ==========================================
  // MENU DE AÇÕES
  // ==========================================

  abrirAcoesSensor(
    event: Event,
    sensor: SensorDados,
    popover: Popover
  ): void {

    this.sensorSelecionado = sensor;
    popover.toggle(event);
  }

  // ==========================================
  // CADASTRAR SENSOR
  // ==========================================

  novoSensor(): void {

    this.novoSensorDados = {

      tipos: this.tiposSensorDisponiveis.some(
        tipo => tipo.value === 'UMIDADE'
      )
        ? ['UMIDADE']
        : [],

      status: this.statusValido('ATIVO')
        ? 'ATIVO'
        : ''
    };

    this.dataInstalacaoNovoSensor = '';
    this.erroCadastro = '';
    this.mostrarModalNovoSensor = true;
  }

  fecharModalNovoSensor(): void {

    if (this.salvandoSensor) {
      return;
    }

    this.mostrarModalNovoSensor = false;
    this.erroCadastro = '';
  }

  salvarNovoSensor(): void {

    if (this.salvandoSensor) {
      return;
    }

    if (this.setorId <= 0) {
      this.erroCadastro = 'Setor inválido.';
      return;
    }

    if (!this.tiposValidos(this.novoSensorDados.tipos)) {
      this.erroCadastro =
        'Selecione tipos de sensor válidos.';
      return;
    }

    if (!this.statusValido(this.novoSensorDados.status)) {
      this.erroCadastro =
        'Selecione um status válido.';
      return;
    }

    if (!this.dataValida(this.dataInstalacaoNovoSensor)) {
      this.erroCadastro =
        'Informe uma data de instalação válida.';
      return;
    }

    this.salvandoSensor = true;
    this.erroCadastro = '';

    const payload = {

      tipos: [...new Set(this.novoSensorDados.tipos)],

      status: this.novoSensorDados.status,

      dataInstalacao: this.dataLocalDateTime(
        this.dataInstalacaoNovoSensor
      ),

      nivelBateria: null,

      setor: {
        id: this.setorId
      }
    };

    this.sensorService.criar(payload as any).subscribe({

      next: () => {

        this.salvandoSensor = false;
        this.mostrarModalNovoSensor = false;

        this.mensagemSucesso =
          'Sensor cadastrado com sucesso.';

        this.carregarSensores();
      },

      error: erro => {

        console.error(
          'Erro ao cadastrar sensor:',
          erro
        );

        this.erroCadastro = this.mensagemErroHttp(erro);
        this.salvandoSensor = false;

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // EDITAR SENSOR
  // ==========================================

  editarSensor(sensor: SensorDados | null): void {

    if (!sensor) {
      return;
    }

    this.sensorEmEdicao = sensor;
    this.erroEdicao = '';

    this.edicaoSensorDados = {

      tipos: [...(sensor.tipos ?? [])],

      // Não apresenta SEM_RESPOSTA como opção manual.
      status: sensor.status === 'SEM_RESPOSTA'
        ? ''
        : sensor.status,

      dataInstalacao: this.dataParaInput(
        sensor.dataInstalacao
      )
    };

    this.mostrarModalEditarSensor = true;
  }

  fecharModalEditarSensor(): void {

    if (this.salvandoEdicao) {
      return;
    }

    this.mostrarModalEditarSensor = false;
    this.sensorEmEdicao = null;
  }

  salvarEdicaoSensor(): void {

    if (
      this.salvandoEdicao ||
      !this.sensorEmEdicao
    ) {
      return;
    }

    if (!this.tiposValidos(this.edicaoSensorDados.tipos)) {
      this.erroEdicao =
        'Selecione tipos de sensor válidos.';
      return;
    }

    if (!this.statusValido(this.edicaoSensorDados.status)) {
      this.erroEdicao =
        'Selecione um status válido.';
      return;
    }

    if (!this.dataValida(
      this.edicaoSensorDados.dataInstalacao
    )) {
      this.erroEdicao = 'Informe uma data válida.';
      return;
    }

    const sensor = this.sensorEmEdicao;

    const payload = {

      ...sensor,

      tipos: [
        ...new Set(this.edicaoSensorDados.tipos)
      ],

      status: this.edicaoSensorDados.status,

      dataInstalacao: this.dataLocalDateTime(
        this.edicaoSensorDados.dataInstalacao
      ),

      setor: {
        id: this.setorId
      }
    };

    this.salvandoEdicao = true;
    this.erroEdicao = '';

    this.http.put<SensorDados>(
      `${this.API_SENSOR}/${sensor.id}`,
      payload
    ).subscribe({

      next: () => {

        this.salvandoEdicao = false;
        this.mostrarModalEditarSensor = false;
        this.sensorEmEdicao = null;

        this.mensagemSucesso =
          'Sensor atualizado com sucesso.';

        this.carregarSensores();
      },

      error: erro => {

        console.error('Erro ao editar sensor:', erro);

        this.erroEdicao = this.mensagemErroHttp(erro);
        this.salvandoEdicao = false;

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // ATIVAR / DESATIVAR
  // ==========================================

  alterarStatusSensor(sensor: SensorDados | null): void {

    if (
      !sensor ||
      this.alterandoStatusId !== null
    ) {
      return;
    }

    const novoStatus =
      sensor.status === 'ATIVO'
        ? 'INATIVO'
        : 'ATIVO';

    if (!this.statusValido(novoStatus)) {

      this.erroAcao =
        'O status não está disponível no backend.';

      return;
    }

    const acao =
      novoStatus === 'ATIVO'
        ? 'ativar'
        : 'desativar';

    const confirmou = window.confirm(
      `Deseja realmente ${acao} o sensor #${sensor.id}?`
    );

    if (!confirmou) {
      return;
    }

    this.alterandoStatusId = sensor.id;
    this.erroAcao = '';
    this.mensagemSucesso = '';

    this.sensorService.alterarStatus(
      sensor.id,
      novoStatus
    ).subscribe({

      next: () => {

        this.alterandoStatusId = null;

        this.mensagemSucesso =
          novoStatus === 'ATIVO'
            ? 'Sensor ativado com sucesso.'
            : 'Sensor desativado com sucesso.';

        this.carregarSensores();
      },

      error: erro => {

        console.error(
          'Erro ao alterar status:',
          erro
        );

        this.erroAcao = this.mensagemErroHttp(erro);
        this.alterandoStatusId = null;

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // ABRIR MANUTENÇÃO
  // ==========================================

  abrirManutencoes(sensor: SensorDados | null): void {

    if (!sensor) {
      return;
    }

    this.sensorManutencao = sensor;
    this.erroManutencao = '';

    this.manutencaoDados = {
      tipoManutencao: '',
      dataManutencao: '',
      descricaoProblema: '',
      solucaoAplicada: '',
      pecasUtilizadas: '',
      tecnicoResponsavel: ''
    };

    this.mostrarModalManutencao = true;
  }

  fecharModalManutencao(): void {

    if (this.salvandoManutencao) {
      return;
    }

    this.mostrarModalManutencao = false;
    this.sensorManutencao = null;
  }

  // ==========================================
  // SALVAR MANUTENÇÃO
  // ==========================================

  salvarManutencao(): void {

    if (
      this.salvandoManutencao ||
      !this.sensorManutencao
    ) {
      return;
    }

    const dados = this.manutencaoDados;

    if (!this.opcoesTipoManutencao.some(
      tipo => tipo.value === dados.tipoManutencao
    )) {

      this.erroManutencao =
        'Selecione o tipo de manutenção.';

      return;
    }

    if (!this.dataValida(dados.dataManutencao)) {

      this.erroManutencao =
        'Informe uma data válida.';

      return;
    }

    if (!dados.descricaoProblema.trim()) {

      this.erroManutencao =
        'Descreva o problema ou motivo.';

      return;
    }

    if (!dados.solucaoAplicada.trim()) {

      this.erroManutencao =
        'Informe a solução aplicada.';

      return;
    }

    if (!dados.tecnicoResponsavel.trim()) {

      this.erroManutencao =
        'Informe o técnico responsável.';

      return;
    }

    let solucao = dados.solucaoAplicada.trim();

    if (dados.pecasUtilizadas.trim()) {

      solucao +=
        `\n\nPeças utilizadas: ${dados.pecasUtilizadas.trim()}`;
    }

    const payload = {

      equipamentoId: this.sensorManutencao.id,

      tipoEquipamento: 'SENSOR',

      tipoManutencao: dados.tipoManutencao,

      dataManutencao: dados.dataManutencao,

      descricaoProblema:
        dados.descricaoProblema.trim(),

      solucaoAplicada: solucao,

      tecnicoResponsavel:
        dados.tecnicoResponsavel.trim()
    };

    this.salvandoManutencao = true;
    this.erroManutencao = '';

    this.http.post<ManutencaoDados>(
      this.API_MANUTENCAO,
      payload
    ).subscribe({

      next: () => {

        this.salvandoManutencao = false;
        this.mostrarModalManutencao = false;
        this.sensorManutencao = null;

        this.mensagemSucesso =
          'Manutenção registrada com sucesso.';

        this.carregarSensores();
      },

      error: erro => {

        console.error(
          'Erro ao registrar manutenção:',
          erro
        );

        this.erroManutencao =
          this.mensagemErroHttp(erro);

        this.salvandoManutencao = false;

        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // HISTÓRICO DE MANUTENÇÕES
  // ==========================================

  abrirHistoricoManutencoes(
    sensor: SensorDados | null
  ): void {

    if (!sensor) {
      return;
    }

    this.sensorHistorico = sensor;
    this.manutencoes = [];
    this.erroHistorico = '';
    this.mostrarModalHistorico = true;

    this.carregarHistoricoManutencoes();
  }

  carregarHistoricoManutencoes(): void {

    if (!this.sensorHistorico) {
      return;
    }

    const sensorId = this.sensorHistorico.id;

    this.carregandoHistorico = true;
    this.erroHistorico = '';

    const params = new HttpParams()
      .set('tipoEquipamento', 'SENSOR');

    this.http.get<ManutencaoDados[]>(
      `${this.API_MANUTENCAO}/equipamento/${sensorId}`,
      { params }
    ).subscribe({

      next: dados => {

        this.manutencoes = [
          ...(dados ?? [])
        ].sort((a, b) => {

          const comparacaoData =
            b.dataManutencao.localeCompare(
              a.dataManutencao
            );

          return comparacaoData !== 0
            ? comparacaoData
            : b.id - a.id;
        });

        this.carregandoHistorico = false;

        this.cdr.detectChanges();
      },

      error: erro => {

        console.error(
          'Erro ao carregar histórico:',
          erro
        );

        this.manutencoes = [];

        this.erroHistorico =
          this.mensagemErroHttp(erro);

        this.carregandoHistorico = false;

        this.cdr.detectChanges();
      }
    });
  }

  fecharHistoricoManutencoes(): void {

    this.mostrarModalHistorico = false;
    this.sensorHistorico = null;
    this.manutencoes = [];
  }

  // ==========================================
  // TRATAMENTO DE ERROS
  // ==========================================

  private mensagemErroHttp(erro: any): string {

    if (erro.status === 401) {
      return 'Sessão inválida. Faça login novamente.';
    }

    if (erro.status === 403) {
      return 'Você não tem permissão para realizar esta operação.';
    }

    if (erro.status === 404) {
      return 'Endpoint não encontrado no backend.';
    }

    if (erro.status === 400) {
      return 'O backend rejeitou os dados enviados.';
    }

    if (erro.status === 0) {
      return 'Não foi possível conectar ao backend.';
    }

    return 'Não foi possível concluir a operação.';
  }

  limparMensagens(): void {

    this.erroAcao = '';
    this.mensagemSucesso = '';
  }

  // ==========================================
  // VOLTAR
  // ==========================================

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
          queryParams: {
            aba: 'setores'
          }
        }
      );

      return;
    }

    console.error(
      'Propriedade de origem não identificada.'
    );
  }

  // ==========================================
  // VISUALIZAR DETALHES DO SENSOR
  // ==========================================

  visualizarSensor(sensor: SensorDados): void {

    if (!sensor?.id) {

      console.error('Sensor sem ID válido');
      return;
    }

    this.router.navigate(
      [
        '/admin/sensores',
        sensor.id,
        'detalhes'
      ],
      {
        state: {
          urlOrigem: this.router.url
        }
      }
    );
  }
}
