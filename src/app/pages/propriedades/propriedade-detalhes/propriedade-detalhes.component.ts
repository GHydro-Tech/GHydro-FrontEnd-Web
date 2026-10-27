
import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

// PrimeNG
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TabsModule } from 'primeng/tabs';
import { ChipModule } from 'primeng/chip';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

// Componentes filhos
import { GerenciarSetoresComponent } from '../../setores/gerenciar-setores/gerenciar-setores.component';
import { GerenciarPlantiosComponent } from '../../plantios/gerenciar-plantios/gerenciar-plantios.component';

// Serviços
import { ClimaService } from '../../../service/clima.service';
import { PropriedadeService } from '../../../service/propriedade.service';
import { ConfiguracaoCustoService } from '../../../service/configuracao-custo.service';
import { EstacaoMeteorologicaService } from '../../../service/estacao-meteorologica.service';
import { ProprietarioService } from '../../../service/proprietario.service';

@Component({
  selector: 'app-propriedade-detalhes',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    TagModule,
    TabsModule,
    ChipModule,
    DialogModule,
    InputNumberModule,
    InputTextModule,
    SelectModule,
    ToastModule,
    GerenciarSetoresComponent,
    GerenciarPlantiosComponent
  ],

  providers: [
    MessageService
  ],

  templateUrl: './propriedade-detalhes.component.html',
  styleUrl: './propriedade-detalhes.component.css'
})
export class PropriedadeDetalhesComponent implements OnInit, OnDestroy {

  // ==========================================
  // DADOS DA PROPRIEDADE
  // ==========================================

  propriedadeId!: number;

  propriedade: any;
  custos: any;
  estacao: any;

  carregando: boolean = true;

  // ==========================================
  // CLIMA
  // ==========================================

  climaAtual: any = null;

  chanceChuva: number = 0;

  dataHoraAtual: string = '';

  temporizadorRelogio: any;
  temporizadorClima: any;

  // ==========================================
  // ABAS
  // ==========================================

  abaAtiva: string = '0';

  // ==========================================
  // MODAL DE PROPRIEDADE
  // ==========================================

  mostrarModalPropriedade: boolean = false;

  propriedadeEdit: any = {};

  proprietarios: any[] = [];

  // ==========================================
  // MODAL DE CUSTOS
  // ==========================================

  mostrarModalCustos: boolean = false;

  custosEdit: any = {};

  // ==========================================
  // MODAL DE ESTAÇÃO
  // ==========================================

  mostrarModalEstacao: boolean = false;

  estacaoEdit: any = {};

  // ==========================================
  // INJEÇÃO DE DEPENDÊNCIAS
  // ==========================================

  private proprietarioService = inject(ProprietarioService);

  private climaService = inject(ClimaService);

  private route = inject(ActivatedRoute);

  private router = inject(Router);

  private propriedadeService = inject(PropriedadeService);

  private configuracaoCustoService = inject(ConfiguracaoCustoService);

  private estacaoService = inject(EstacaoMeteorologicaService);

  private cdr = inject(ChangeDetectorRef);

  private messageService = inject(MessageService);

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

    // Verifica se foi solicitada uma aba específica
    const aba = this.route.snapshot.queryParamMap.get('aba');

    if (aba === 'setores') {

      this.abaAtiva = '1';

    } else if (aba === 'safras') {

      this.abaAtiva = '2';

    } else {

      this.abaAtiva = '0';

    }

    // Captura o ID da propriedade pela URL
    const idParam = this.route.snapshot.paramMap.get('id');

    if (idParam) {

      this.propriedadeId = Number(idParam);

      this.carregarTudo();

    } else {

      console.error('Nenhum ID de propriedade fornecido na URL.');

      this.mostrarErro('Não foi possível identificar a propriedade.');

      this.voltar();
    }
  }

  // ==========================================
  // FINALIZAÇÃO DO COMPONENTE
  // ==========================================

  ngOnDestroy(): void {

    this.limparTemporizadores();
  }

  private limparTemporizadores(): void {

    if (this.temporizadorRelogio) {

      clearInterval(this.temporizadorRelogio);

      this.temporizadorRelogio = null;
    }

    if (this.temporizadorClima) {

      clearInterval(this.temporizadorClima);

      this.temporizadorClima = null;
    }
  }

  // ==========================================
  // RELÓGIO
  // ==========================================

  atualizarRelogio(): void {

    const agora = new Date();

    const dia = agora.toLocaleDateString('pt-BR', {
      weekday: 'long'
    });

    const hora = agora.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    this.dataHoraAtual = `${dia}, ${hora}`;

    this.cdr.detectChanges();
  }

  // ==========================================
  // CONSULTA DE CLIMA
  // ==========================================

  buscarClimaNaApi(): void {

    if (!this.estacao?.latitude || !this.estacao?.longitude) {
      return;
    }

    this.climaService.obterClimaAtual(
      Number(this.estacao.latitude),
      Number(this.estacao.longitude)
    ).subscribe({

      next: (clima: any) => {

        this.climaAtual = clima.current;

        if (
          clima.daily &&
          clima.daily.precipitation_probability_max
        ) {

          this.chanceChuva =
            clima.daily.precipitation_probability_max[0];
        }

        this.atualizarRelogio();
      },

      error: (erroClima: any) => {

        console.error('Erro ao buscar clima:', erroClima);

        // Mantemos somente o log para evitar notificações
        // repetitivas durante a atualização automática.
      }
    });
  }

  // ==========================================
  // CARREGAMENTO DE TODOS OS DADOS
  // ==========================================

  carregarTudo(): void {

    this.carregando = true;

    // Evita criar temporizadores duplicados
    this.limparTemporizadores();

    // ------------------------------------------
    // PROPRIEDADE
    // ------------------------------------------

    this.propriedadeService
      .buscarPorId(this.propriedadeId)
      .subscribe({

        next: (dados: any) => {

          setTimeout(() => {

            this.propriedade = dados;

            this.carregando = false;

            this.cdr.detectChanges();

          }, 0);
        },

        error: (erro: any) => {

          console.error('Erro ao buscar propriedade:', erro);

          this.carregando = false;

          this.mostrarErro(
            'Não foi possível carregar os dados da propriedade.'
          );
        }
      });

    // ------------------------------------------
    // CUSTOS OPERACIONAIS
    // ------------------------------------------

    this.configuracaoCustoService
      .buscarPorPropriedade(this.propriedadeId)
      .subscribe({

        next: (dados: any) => {

          setTimeout(() => {

            this.custos = dados;

            this.cdr.detectChanges();

          }, 0);
        },

        error: (erro: any) => {

          console.error('Erro ao buscar custos:', erro);

          setTimeout(() => {

            this.custos = null;

            this.cdr.detectChanges();

          }, 0);
        }
      });

    // ------------------------------------------
    // ESTAÇÃO METEOROLÓGICA
    // ------------------------------------------

    this.estacaoService
      .buscarPorPropriedade(this.propriedadeId)
      .subscribe({

        next: (dados: any) => {

          setTimeout(() => {

            this.estacao = dados;

            this.cdr.detectChanges();

            if (
              this.estacao &&
              this.estacao.latitude &&
              this.estacao.longitude
            ) {

              // Primeira consulta
              this.buscarClimaNaApi();

              // Atualiza relógio a cada minuto
              this.temporizadorRelogio = setInterval(() => {

                this.atualizarRelogio();

              }, 60000);

              // Atualiza clima a cada 15 minutos
              this.temporizadorClima = setInterval(() => {

                this.buscarClimaNaApi();

              }, 900000);
            }

          }, 0);
        },

        error: (erro: any) => {

          console.error('Erro ao buscar estação:', erro);

          setTimeout(() => {

            this.estacao = null;

            this.cdr.detectChanges();

          }, 0);
        }
      });

    // ------------------------------------------
    // PROPRIETÁRIOS
    // ------------------------------------------

    this.proprietarioService
      .listarTodos()
      .subscribe({

        next: (dados: any[]) => {

          setTimeout(() => {

            this.proprietarios = dados;

            this.cdr.detectChanges();

          }, 0);
        },

        error: (erro: any) => {

          console.error(
            'Erro ao buscar lista de proprietários:',
            erro
          );
        }
      });
  }

  // ==========================================
  // MODAL DE CUSTOS
  // ==========================================

  abrirModalCustos(): void {

    this.custosEdit = { ...this.custos };

    this.mostrarModalCustos = true;
  }

  // ==========================================
  // SALVAR CUSTOS
  // ==========================================

  salvarCustos(): void {

    if (!this.custos?.id) {

      this.mostrarErro(
        'Nenhuma configuração de custos foi encontrada para edição.'
      );

      return;
    }

    this.configuracaoCustoService
      .atualizar(this.custos.id, this.custosEdit)
      .subscribe({

        next: () => {

          this.mostrarModalCustos = false;

          this.mostrarSucesso(
            'Custos operacionais atualizados com sucesso!'
          );

          this.carregarTudo();
        },

        error: (erro: any) => {

          console.error('Erro ao atualizar custos:', erro);

          this.mostrarErro(
            'Não foi possível atualizar os custos operacionais.'
          );
        }
      });
  }

  // ==========================================
  // MODAL DE ESTAÇÃO
  // ==========================================

  abrirModalEstacao(): void {

    this.estacaoEdit = { ...this.estacao };

    this.mostrarModalEstacao = true;
  }

  // ==========================================
  // SALVAR ESTAÇÃO
  // ==========================================

  salvarEstacao(): void {

    if (!this.estacao?.id) {

      this.mostrarErro(
        'Nenhuma estação meteorológica foi encontrada para edição.'
      );

      return;
    }

    this.estacaoService
      .atualizar(this.estacao.id, this.estacaoEdit)
      .subscribe({

        next: () => {

          this.mostrarModalEstacao = false;

          this.mostrarSucesso(
            'Coordenadas da estação meteorológica atualizadas com sucesso!'
          );

          // Recarrega os dados e atualiza o clima
          this.carregarTudo();
        },

        error: (erro: any) => {

          console.error('Erro ao atualizar estação:', erro);

          this.mostrarErro(
            'Não foi possível atualizar a estação meteorológica.'
          );
        }
      });
  }

  // ==========================================
  // MODAL DE PROPRIEDADE
  // ==========================================

  abrirModalPropriedade(): void {

    this.propriedadeEdit = { ...this.propriedade };

    this.mostrarModalPropriedade = true;
  }

  // ==========================================
  // SALVAR PROPRIEDADE
  // ==========================================

  salvarPropriedade(): void {

    // Validação básica
    if (!this.propriedadeEdit.nome?.trim()) {

      this.mostrarErro(
        'Informe o nome da propriedade antes de salvar.'
      );

      return;
    }

    // Mantém o payload utilizado no seu backend
    const payloadLimpo = {

      id: this.propriedadeEdit.id,

      nome: this.propriedadeEdit.nome,

      localizacao: this.propriedadeEdit.localizacao,

      proprietario: this.propriedadeEdit.proprietario
        ? {
            id: this.propriedadeEdit.proprietario.id
          }
        : null
    };

    this.propriedadeService
      .atualizar(this.propriedade.id, payloadLimpo)
      .subscribe({

        next: () => {

          this.mostrarModalPropriedade = false;

          this.mostrarSucesso(
            'Dados da propriedade atualizados com sucesso!'
          );

          this.carregarTudo();
        },

        error: (erro: any) => {

          console.error(
            'Erro ao atualizar propriedade:',
            erro
          );

          this.mostrarErro(
            'Não foi possível atualizar os dados da propriedade.'
          );
        }
      });
  }

  // ==========================================
  // VOLTAR
  // ==========================================

  voltar(): void {

    this.router.navigate(['/admin/propriedades']);
  }
}
