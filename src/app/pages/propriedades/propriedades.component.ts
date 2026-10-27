
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import { ConfiguracaoCustoService } from '../../service/configuracao-custo.service';
import { EstacaoMeteorologicaService } from '../../service/estacao-meteorologica.service';
import { PropriedadeService } from '../../service/propriedade.service';
import { ProprietarioService } from '../../service/proprietario.service';
import { Propriedade } from '../../models/propriedade.model';

@Component({
  selector: 'app-propriedades',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    TagModule,
    TooltipModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    CheckboxModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './propriedades.component.html',
  styleUrls: ['./propriedades.component.css']
})
export class PropriedadesComponent implements OnInit {

  propriedades: Propriedade[] = [];
  propriedadesDesativadas: Propriedade[] = [];

  abaSelecionada: 'ativas' | 'desativadas' = 'ativas';

  processandoPropriedadeId: number | null = null;
  carregando = true;

  mostrarModalNovaPropriedade = false;
  etapaAtual = 1;

  novaPropriedade: any = {};
  novoCusto: any = {};

  opcoesProprietario: any[] = [];
  opcoesMoeda: any[] = [];

  possuiEstacaoFisica = false;

  novaEstacao: any = {
    nome: '',
    latitude: null,
    longitude: null,
    api_Key: '',
    api_source: ''
  };

  private router = inject(Router);
  private propriedadeService = inject(PropriedadeService);
  private proprietarioService = inject(ProprietarioService);
  private configuracaoCustoService = inject(ConfiguracaoCustoService);
  private estacaoService = inject(EstacaoMeteorologicaService);
  private messageService = inject(MessageService);
  private confirmationService = inject(ConfirmationService);
  private cdr = inject(ChangeDetectorRef);

  // ==========================================
  // NOTIFICAÇÕES
  // ==========================================

  private mostrarSucesso(mensagem: string): void {
    this.messageService.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: mensagem,
      life: 3000
    });

    this.cdr.detectChanges();
  }

  private mostrarErro(mensagem: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Erro',
      detail: mensagem,
      life: 5000
    });

    this.cdr.detectChanges();
  }

  // ==========================================
  // INICIALIZAÇÃO
  // ==========================================

  ngOnInit(): void {
    this.carregando = true;
    this.carregarDadosIniciais();
    this.carregarPropriedadesDesativadas();
  }

  // ==========================================
  // CARREGAMENTO DOS DADOS
  // ==========================================

  carregarDadosIniciais(): void {

    this.propriedadeService.listarTodos().subscribe({
      next: (dados: any) => {
        if (Array.isArray(dados)) {
          this.propriedades = dados;
        } else if (dados?.content) {
          this.propriedades = dados.content;
        } else if (dados?.data) {
          this.propriedades = dados.data;
        } else {
          this.propriedades = [];
        }

        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (erro: any) => {
        this.carregando = false;
        console.error('Erro ao carregar propriedades:', erro);
        this.mostrarErro('Não foi possível carregar as propriedades.');
      }
    });

    this.proprietarioService.listarTodos().subscribe({
      next: (dados: any) => {
        if (Array.isArray(dados)) {
          this.opcoesProprietario = dados;
        } else if (dados?.content) {
          this.opcoesProprietario = dados.content;
        } else {
          this.opcoesProprietario = [];
        }

        this.cdr.detectChanges();
      },
      error: (erro: any) => {
        console.error('Erro ao carregar proprietários:', erro);
        this.mostrarErro('Não foi possível carregar os proprietários.');
      }
    });

    this.propriedadeService.listarMoedas().subscribe({
      next: (moedas: string[]) => {
        this.opcoesMoeda = moedas.map(moeda => ({
          label: moeda,
          value: moeda
        }));

        this.cdr.detectChanges();
      },
      error: (erro: any) => {
        console.error('Erro ao carregar moedas:', erro);
        this.mostrarErro('Não foi possível carregar as moedas disponíveis.');
      }
    });
  }

  // ==========================================
  // NAVEGAÇÃO
  // ==========================================

  abrirDetalhes(id: number | undefined): void {
    if (id != null) {
      this.router.navigate(['/admin/propriedades/detalhes', id]);
    }
  }

  // ==========================================
  // CADASTRO DE NOVA PROPRIEDADE
  // ==========================================

  abrirModalNovaPropriedade(): void {
    this.etapaAtual = 1;
    this.novaPropriedade = {};

    this.novoCusto = {
      moeda: null,
      energia: null,
      agua: null
    };

    this.possuiEstacaoFisica = false;

    this.novaEstacao = {
      nome: '',
      latitude: null,
      longitude: null,
      api_Key: '',
      api_source: ''
    };

    this.mostrarModalNovaPropriedade = true;
  }

  // ETAPA 1 - PROPRIEDADE
  salvarEtapa1_Propriedade(): void {

    if (
      !this.novaPropriedade.nome?.trim() ||
      !this.novaPropriedade.proprietario_id
    ) {
      this.mostrarErro(
        'Preencha o nome da fazenda e selecione um proprietário.'
      );
      return;
    }

    if (this.novaPropriedade.id) {
      this.etapaAtual = 2;
      this.cdr.detectChanges();
      return;
    }

    const payloadParaSalvar = {
      nome: this.novaPropriedade.nome,
      localizacao: this.novaPropriedade.localizacao,
      proprietario: {
        id: this.novaPropriedade.proprietario_id
      }
    };

    this.propriedadeService
      .salvarPropriedade(payloadParaSalvar)
      .subscribe({
        next: (respostaDoJava: any) => {
          this.novaPropriedade.id = respostaDoJava.id;

          this.novoCusto = {
            moeda: null,
            energia: null,
            agua: null
          };

          this.etapaAtual = 2;

          this.mostrarSucesso(
            'Propriedade cadastrada! Continue configurando os custos.'
          );
        },
        error: (erro: any) => {
          console.error('Erro ao salvar propriedade:', erro);
          this.mostrarErro('Não foi possível cadastrar a propriedade.');
        }
      });
  }

  // ETAPA 2 - CUSTOS
  salvarEtapa2_Custos(): void {

    if (!this.novoCusto.moeda) {
      this.mostrarErro('Selecione a moeda padrão antes de avançar.');
      return;
    }

    if (this.novoCusto.id) {
      this.etapaAtual = 3;
      this.cdr.detectChanges();
      return;
    }

    const payloadCustos = {
      propriedade: {
        id: this.novaPropriedade.id
      },
      moeda: this.novoCusto.moeda,
      custoKWh: this.novoCusto.energia || 0,
      custoM3Agua: this.novoCusto.agua || 0
    };

    this.configuracaoCustoService
      .salvar(payloadCustos as any)
      .subscribe({
        next: (resposta: any) => {
          this.novoCusto.id = resposta.id;
          this.etapaAtual = 3;

          this.mostrarSucesso('Custos configurados com sucesso!');
        },
        error: (erro: any) => {
          console.error('Erro ao salvar custos:', erro);
          this.mostrarErro(
            'Não foi possível salvar os custos da propriedade.'
          );
        }
      });
  }

  // ETAPA 3 - ESTAÇÃO METEOROLÓGICA
  salvarEtapa3_Estacao(): void {

    const payloadEstacao = {
      propriedades: [
        {
          id: this.novaPropriedade.id
        }
      ],
      tipo: this.possuiEstacaoFisica ? 'FISICA' : 'VIRTUAL',
      nome: this.possuiEstacaoFisica
        ? 'Estação Física Local'
        : 'Estação Virtual (Open-Meteo)',
      latitude: String(this.novaEstacao.latitude),
      longitude: String(this.novaEstacao.longitude),
      apiKey: this.possuiEstacaoFisica
        ? this.novaEstacao.api_Key
        : null,
      apiSource: this.possuiEstacaoFisica
        ? 'Sensores Locais GHydro'
        : 'Open-Meteo'
    };

    this.estacaoService.salvar(payloadEstacao as any).subscribe({
      next: () => {
        this.mostrarModalNovaPropriedade = false;
        this.etapaAtual = 1;
        this.carregando = true;

        this.mostrarSucesso(
          'Cadastro da propriedade finalizado com sucesso!'
        );

        this.carregarDadosIniciais();
      },
      error: (erro) => {
        console.error('Erro ao salvar estação:', erro);
        this.mostrarErro(
          'Não foi possível configurar a estação meteorológica.'
        );
      }
    });
  }

  voltarEtapa(): void {
    if (this.etapaAtual > 1) {
      this.etapaAtual--;
    }
  }

  // ==========================================
  // PROPRIEDADES DESATIVADAS
  // ==========================================

  carregarPropriedadesDesativadas(): void {
    this.propriedadeService.listarDesativadas().subscribe({
      next: (dados) => {
        this.propriedadesDesativadas = dados;
        this.cdr.detectChanges();
      },
      error: (erro) => {
        console.error(
          'Erro ao carregar propriedades desativadas:',
          erro
        );

        this.propriedadesDesativadas = [];

        this.mostrarErro(
          'Não foi possível carregar as propriedades desativadas.'
        );
      }
    });
  }

  selecionarAba(aba: 'ativas' | 'desativadas'): void {
    this.abaSelecionada = aba;

    if (aba === 'desativadas') {
      this.carregarPropriedadesDesativadas();
    }
  }

  // ==========================================
  // DESATIVAR PROPRIEDADE
  // ==========================================

  desativarPropriedade(id: number, nome: string): void {

    this.confirmationService.confirm({
      header: 'Desativar propriedade',
      message:
        `Deseja realmente desativar a propriedade "${nome}"? ` +
        'Os setores, sensores e plantios ficarão indisponíveis, ' +
        'mas nenhum dado será apagado.',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sim, desativar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text p-button-secondary',

      accept: () => {
        this.processandoPropriedadeId = id;

        this.propriedadeService.desativar(id).subscribe({
          next: () => {
            this.processandoPropriedadeId = null;

            this.propriedades = this.propriedades.filter(
              p => p.id !== id
            );

            this.carregarPropriedadesDesativadas();

            this.mostrarSucesso(
              `Propriedade "${nome}" desativada com sucesso!`
            );
          },
          error: (erro) => {
            this.processandoPropriedadeId = null;

            console.error(
              'Erro ao desativar propriedade:',
              erro
            );

            this.mostrarErro(
              `Não foi possível desativar a propriedade "${nome}".`
            );
          }
        });
      }
    });
  }

  // ==========================================
  // REATIVAR PROPRIEDADE
  // ==========================================

  reativarPropriedade(id: number, nome: string): void {

    this.confirmationService.confirm({
      header: 'Reativar propriedade',
      message: `Deseja realmente reativar a propriedade "${nome}"?`,
      icon: 'pi pi-question-circle',
      acceptLabel: 'Sim, reativar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-success',
      rejectButtonStyleClass: 'p-button-text p-button-secondary',

      accept: () => {
        this.processandoPropriedadeId = id;

        this.propriedadeService.reativar(id).subscribe({
          next: () => {
            this.processandoPropriedadeId = null;

            this.propriedadesDesativadas =
              this.propriedadesDesativadas.filter(
                p => p.id !== id
              );

            this.mostrarSucesso(
              `Propriedade "${nome}" reativada com sucesso!`
            );

            this.propriedadeService.listarTodos().subscribe({
              next: (dados: any) => {
                this.propriedades = Array.isArray(dados)
                  ? dados
                  : dados?.content ?? dados?.data ?? [];

                this.abaSelecionada = 'ativas';
                this.cdr.detectChanges();
              },
              error: (erro) => {
                console.error('Erro ao atualizar lista:', erro);

                this.mostrarErro(
                  'Propriedade reativada, mas não foi possível atualizar a lista.'
                );
              }
            });
          },
          error: (erro) => {
            this.processandoPropriedadeId = null;

            console.error(
              'Erro ao reativar propriedade:',
              erro
            );

            this.mostrarErro(
              `Não foi possível reativar a propriedade "${nome}".`
            );
          }
        });
      }
    });
  }
}
