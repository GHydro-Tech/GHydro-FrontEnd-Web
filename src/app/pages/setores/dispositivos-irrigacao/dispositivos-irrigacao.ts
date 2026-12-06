
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TextareaModule } from 'primeng/textarea';
import { TableModule } from 'primeng/table';

import {
  DispositivoIrrigacaoService,
  HistoricoStatusDispositivo
} from '../../../service/dispositivo-irrigacao.service';

import {
  DispositivoIrrigacao,
  TipoDispositivo
} from '../../../models/dispositivo-irrigacao.model';

@Component({
  selector: 'app-dispositivos-irrigacao',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    CardModule,
    DialogModule,
    SelectModule,
    InputTextModule,
    InputNumberModule,
    TagModule,
    ProgressSpinnerModule,
    TextareaModule,
    TableModule
  ],
  templateUrl: './dispositivos-irrigacao.html',
  styleUrl: './dispositivos-irrigacao.css'
})
export class DispositivosIrrigacao implements OnInit {

  setorId: number | null = null;
  nomeSetor = '';
  urlOrigem = '';

  dispositivos: DispositivoIrrigacao[] = [];

  carregando = false;
  salvando = false;
  processandoStatus = false;
  carregandoHistorico = false;

  modalCadastroAberto = false;
  modalStatusAberto = false;
  modalHistoricoAberto = false;

  dispositivoEditando: DispositivoIrrigacao | null = null;
  dispositivoSelecionado: DispositivoIrrigacao | null = null;

  motivoStatus = '';
  historico: HistoricoStatusDispositivo[] = [];
  erroHistorico = '';

  mensagemErro = '';
  mensagemSucesso = '';

  tiposDispositivo: {
    label: string;
    value: TipoDispositivo;
  }[] = [
    { label: 'Pivô', value: 'PIVO' },
    { label: 'Aspersor', value: 'ASPERSOR' },
    { label: 'Gotejamento', value: 'GOTEJAMENTO' },
    { label: 'Tubo perfurado', value: 'TUBO_PERFURADO' },
    { label: 'Microaspersor', value: 'MICROASPERSOR' }
  ];

  formulario = this.criarFormularioVazio();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dispositivoService: DispositivoIrrigacaoService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (Number.isInteger(id) && id > 0) {
      this.setorId = id;
    }

    const estado = history.state;

    this.nomeSetor = estado?.setorNome || '';
    this.urlOrigem = estado?.urlOrigem || '';

    if (this.setorId !== null) {
      this.carregarDispositivos();
    }
  }

  criarFormularioVazio() {
    return {
      nome: '',
      tipoDispositivo: null as TipoDispositivo | null,
      eficienciaIrrigacao: null as number | null,
      vazaoNominal: null as number | null,
      potenciaMotor: null as number | null
    };
  }

  // LISTAGEM
  carregarDispositivos(): void {
    if (this.setorId === null) return;

    this.carregando = true;
    this.mensagemErro = '';

    this.dispositivoService.listarPorSetor(this.setorId)
      .subscribe({
        next: (dados: DispositivoIrrigacao[]) => {
          this.dispositivos = dados;
          this.carregando = false;
          this.cdr.detectChanges();
        },
        error: (erro: HttpErrorResponse) => {
          console.error('Erro ao listar dispositivos:', erro);
          this.mensagemErro = 'Não foi possível carregar os dispositivos.';
          this.carregando = false;
          this.cdr.detectChanges();
        }
      });
  }

  // CADASTRO
  abrirCadastro(): void {
    this.dispositivoEditando = null;
    this.formulario = this.criarFormularioVazio();
    this.mensagemErro = '';
    this.mensagemSucesso = '';
    this.modalCadastroAberto = true;
  }

  // EDIÇÃO
  abrirEdicao(dispositivo: DispositivoIrrigacao): void {
    this.dispositivoEditando = dispositivo;

    this.formulario = {
      nome: dispositivo.nome,
      tipoDispositivo: dispositivo.tipoDispositivo,
      eficienciaIrrigacao: dispositivo.eficienciaIrrigacao,
      vazaoNominal: dispositivo.vazaoNominal,
      potenciaMotor: dispositivo.potenciaMotor
    };

    this.mensagemErro = '';
    this.mensagemSucesso = '';
    this.modalCadastroAberto = true;
  }

  // SALVAR CADASTRO OU EDIÇÃO
  salvarDispositivo(): void {
    if (this.setorId === null || this.salvando) return;

    const f = this.formulario;

    if (
      !f.nome.trim() ||
      !f.tipoDispositivo ||
      f.eficienciaIrrigacao === null ||
      f.vazaoNominal === null ||
      f.potenciaMotor === null
    ) {
      this.mensagemErro = 'Preencha todos os campos obrigatórios.';
      return;
    }

    if (
      !Number.isFinite(f.eficienciaIrrigacao) ||
      !Number.isFinite(f.vazaoNominal) ||
      !Number.isFinite(f.potenciaMotor) ||
      f.eficienciaIrrigacao <= 0 ||
      f.eficienciaIrrigacao > 100 ||
      f.vazaoNominal <= 0 ||
      f.potenciaMotor <= 0
    ) {
      this.mensagemErro = 'Informe valores válidos para eficiência, vazão e potência.';
      return;
    }

    const dados: Partial<DispositivoIrrigacao> = {
      nome: f.nome.trim(),
      tipoDispositivo: f.tipoDispositivo,
      eficienciaIrrigacao: f.eficienciaIrrigacao,
      vazaoNominal: f.vazaoNominal,
      potenciaMotor: f.potenciaMotor,
      setor: { id: this.setorId }
    };

    this.salvando = true;
    this.mensagemErro = '';

    const editando = this.dispositivoEditando;

    const requisicao = editando?.id != null
      ? this.dispositivoService.atualizar(editando.id, dados)
      : this.dispositivoService.salvar(dados);

    requisicao.subscribe({
      next: () => {
        this.salvando = false;
        this.modalCadastroAberto = false;

        this.mensagemSucesso = editando
          ? 'Dispositivo atualizado com sucesso!'
          : 'Dispositivo cadastrado com sucesso!';

        this.dispositivoEditando = null;
        this.formulario = this.criarFormularioVazio();

        this.carregarDispositivos();
        this.cdr.detectChanges();
      },
      error: (erro: HttpErrorResponse) => {
        console.error('Erro ao salvar dispositivo:', erro);
        this.mensagemErro = this.obterMensagemErro(
          erro,
          'Não foi possível salvar o dispositivo. Verifique se já existe outro equipamento ativo no setor.'
        );
        this.salvando = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ATIVAR / DESATIVAR
  abrirAlteracaoStatus(dispositivo: DispositivoIrrigacao): void {
    this.dispositivoSelecionado = dispositivo;
    this.motivoStatus = '';
    this.mensagemErro = '';
    this.mensagemSucesso = '';
    this.modalStatusAberto = true;
  }

  confirmarAlteracaoStatus(): void {
    const dispositivo = this.dispositivoSelecionado;

    if (!dispositivo?.id || this.processandoStatus) return;

    const motivo = this.motivoStatus.trim();

    if (!motivo) {
      this.mensagemErro = 'Informe o motivo da alteração de status.';
      return;
    }

    this.processandoStatus = true;
    this.mensagemErro = '';

    const requisicao = dispositivo.ativo
      ? this.dispositivoService.desativar(dispositivo.id, motivo)
      : this.dispositivoService.reativar(dispositivo.id, motivo);

    requisicao.subscribe({
      next: () => {
        this.processandoStatus = false;
        this.modalStatusAberto = false;

        this.mensagemSucesso = dispositivo.ativo
          ? 'Dispositivo desativado com sucesso!'
          : 'Dispositivo reativado com sucesso!';

        this.dispositivoSelecionado = null;
        this.motivoStatus = '';

        this.carregarDispositivos();
        this.cdr.detectChanges();
      },
      error: (erro: HttpErrorResponse) => {
        console.error('Erro ao alterar status:', erro);
        this.mensagemErro = this.obterMensagemErro(
          erro,
          'Não foi possível alterar o status. Verifique se já existe outro dispositivo ativo no setor.'
        );
        this.processandoStatus = false;
        this.cdr.detectChanges();
      }
    });
  }

  // HISTÓRICO
  abrirHistorico(dispositivo: DispositivoIrrigacao): void {
    if (!dispositivo.id) return;

    this.dispositivoSelecionado = dispositivo;
    this.historico = [];
    this.erroHistorico = '';
    this.carregandoHistorico = true;
    this.modalHistoricoAberto = true;

    this.dispositivoService.listarHistorico(dispositivo.id)
      .subscribe({
        next: (dados: HistoricoStatusDispositivo[]) => {
          this.historico = dados;
          this.carregandoHistorico = false;
          this.cdr.detectChanges();
        },
        error: (erro: HttpErrorResponse) => {
          console.error('Erro ao carregar histórico:', erro);
          this.erroHistorico = 'Não foi possível carregar o histórico.';
          this.carregandoHistorico = false;
          this.cdr.detectChanges();
        }
      });
  }

  obterMensagemErro(erro: HttpErrorResponse, mensagemPadrao: string): string {
    const mensagem = typeof erro.error === 'string'
      ? erro.error
      : erro.error?.message;

    return typeof mensagem === 'string' &&
      mensagem.trim() &&
      !mensagem.trim().startsWith('<')
        ? mensagem
        : mensagemPadrao;
  }

  obterNomeTipo(tipo: TipoDispositivo): string {
    return this.tiposDispositivo.find(
      item => item.value === tipo
    )?.label || tipo;
  }

  get dispositivoAtivo(): DispositivoIrrigacao | undefined {
    return this.dispositivos.find(d => d.ativo);
  }

  voltar(): void {
    if (this.urlOrigem.startsWith('/admin/')) {
      this.router.navigateByUrl(this.urlOrigem);
    } else {
      this.router.navigate(['/admin']);
    }
  }
}
