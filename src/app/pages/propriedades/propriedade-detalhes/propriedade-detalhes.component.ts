import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TabsModule } from 'primeng/tabs';
import { ChipModule } from 'primeng/chip';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';

// Componente Filha (Aba 2 - Setores)
import { GerenciarSetoresComponent } from '../../setores/gerenciar-setores/gerenciar-setores.component';
import { ClimaService } from '../../../service/clima.service';

// Serviços (Caminhos ajustados com 3 níveis para voltar à raiz do app)
import { PropriedadeService } from '../../../service/propriedade.service';
import { ConfiguracaoCustoService } from '../../../service/configuracao-custo.service';
import { EstacaoMeteorologicaService } from '../../../service/estacao-meteorologica.service';
import { ProprietarioService } from '../../../service/proprietario.service';
import { GerenciarPlantiosComponent } from '../../plantios/gerenciar-plantios/gerenciar-plantios.component';




@Component({
  selector: 'app-propriedade-detalhes',
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    TagModule,
    TabsModule,
    ChipModule,
    GerenciarSetoresComponent,
    FormsModule,
    DialogModule,
    InputNumberModule,
    InputTextModule,
    SelectModule,
    GerenciarPlantiosComponent

  ],
  templateUrl: './propriedade-detalhes.component.html',
  styleUrl: './propriedade-detalhes.component.css'
})
export class PropriedadeDetalhesComponent implements OnInit, OnDestroy {


  propriedadeId!: number;
  propriedade: any;
  custos: any;
  estacao: any;
  carregando: boolean = true;
  climaAtual: any = null; // Vai guardar os dados da API de clima
  chanceChuva: number = 0; // Nova variável
  dataHoraAtual: string = ''; // Nova variável
  // NOVO: Temporizadores
  temporizadorRelogio: any;
  temporizadorClima: any;

  abaAtiva: string = '0';


  // ==========================================================
  // VARIÁVEIS DOS MODAIS DE EDIÇÃO
  // ==========================================================
  mostrarModalCustos: boolean = false;
  custosEdit: any = {};
  mostrarModalEstacao: boolean = false;
  estacaoEdit: any = {};

  // ==========================================================
  // VARIÁVEIS
  // ==========================================================
  mostrarModalPropriedade: boolean = false;
  propriedadeEdit: any = {};
  proprietarios: any[] = [];

  private proprietarioService = inject(ProprietarioService);
  private climaService = inject(ClimaService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private propriedadeService = inject(PropriedadeService);
  private configuracaoCustoService = inject(ConfiguracaoCustoService);
  private estacaoService = inject(EstacaoMeteorologicaService);
  private cdr = inject(ChangeDetectorRef); // <-- Injeção adicionada aqui


  ngOnDestroy() {
      if (this.temporizadorRelogio) clearInterval(this.temporizadorRelogio);
      if (this.temporizadorClima) clearInterval(this.temporizadorClima);
    }

  // 2. Atualiza apenas o texto da hora na tela
    atualizarRelogio() {
      const agora = new Date();
      const dia = agora.toLocaleDateString('pt-BR', { weekday: 'long' });
      const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      this.dataHoraAtual = `${dia}, ${hora}`;
      this.cdr.detectChanges();
    }

  // 3. Faz a requisição na API da Open-Meteo
    buscarClimaNaApi() {
      this.climaService.obterClimaAtual(Number(this.estacao.latitude), Number(this.estacao.longitude)).subscribe({
        next: (clima: any) => {
          this.climaAtual = clima.current;
          if (clima.daily && clima.daily.precipitation_probability_max) {
            this.chanceChuva = clima.daily.precipitation_probability_max[0];
          }
          this.atualizarRelogio(); // Sincroniza a hora assim que os dados chegam
        },
        error: (erroClima) => console.error('Erro ao buscar clima:', erroClima)
      });
    }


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

  // Captura o ID da propriedade clicada que vem na URL
  const idParam = this.route.snapshot.paramMap.get('id');

  if (idParam) {
    this.propriedadeId = Number(idParam);
    this.carregarTudo();
  } else {
    console.error('Nenhum ID de propriedade fornecido na URL.');
    this.voltar();
  }
  }


  carregarTudo() {
      this.carregando = true;

      this.propriedadeService.buscarPorId(this.propriedadeId).subscribe({
        next: (dados: any) => {
          // O setTimeout garante que o Angular aplique os dados no ecrã imediatamente
          setTimeout(() => {
            this.propriedade = dados;
            this.carregando = false;
            this.cdr.detectChanges();
          }, 0);
        },
        error: (erro: any) => console.error('Erro ao buscar propriedade:', erro)
      });

      this.configuracaoCustoService.buscarPorPropriedade(this.propriedadeId).subscribe({
        next: (dados: any) => setTimeout(() => { this.custos = dados; this.cdr.detectChanges(); }, 0),
        error: () => setTimeout(() => { this.custos = null; this.cdr.detectChanges(); }, 0)
      });

      this.estacaoService.buscarPorPropriedade(this.propriedadeId).subscribe({
          next: (dados: any) => setTimeout(() => {
            this.estacao = dados;
            this.cdr.detectChanges();

            // NOVO: Se a estação tem latitude e longitude, ativa o tempo real!
            if (this.estacao && this.estacao.latitude && this.estacao.longitude) {

              // 1. Busca imediatamente a primeira vez
              this.buscarClimaNaApi();

              // 2. Aciona o relógio para rodar a cada 1 minuto (60.000 milissegundos)
              this.temporizadorRelogio = setInterval(() => {
                this.atualizarRelogio();
              }, 60000);

              // 3. Aciona a API do clima para rodar a cada 15 minutos (900.000 milissegundos)
              this.temporizadorClima = setInterval(() => {
                this.buscarClimaNaApi();
              }, 900000);
            }

          }, 0),
          error: () => setTimeout(() => { this.estacao = null; this.cdr.detectChanges(); }, 0)
        });
      // BUSCAR LISTA DE PROPRIETÁRIOS PARA O DROPDOWN
          this.proprietarioService.listarTodos().subscribe({ // Atenção: altere 'listarTodos' se o seu método no service tiver outro nome (ex: listar, buscarTodos)
            next: (dados: any[]) => setTimeout(() => {
              this.proprietarios = dados;
              this.cdr.detectChanges();
            }, 0),
            error: (erro: any) => console.error('Erro ao buscar lista de proprietários:', erro)
          });
      }

    // ==========================================================
    // MÉTODOS PARA CUSTOS
    // ==========================================================
    abrirModalCustos() {
      this.custosEdit = { ...this.custos }; // Faz uma cópia para não alterar a tela antes de salvar
      this.mostrarModalCustos = true;
    }

    salvarCustos() {
      // Usando a sua assinatura: atualizar(id, objeto)
      this.configuracaoCustoService.atualizar(this.custos.id, this.custosEdit).subscribe({
        next: () => {
          this.mostrarModalCustos = false;
          this.carregarTudo(); // Recarrega os dados e atualiza a tela
        },
        error: (erro) => console.error('Erro ao atualizar custos', erro)
      });
    }

    // ==========================================================
    // MÉTODOS PARA ESTAÇÃO
    // ==========================================================
    abrirModalEstacao() {
      this.estacaoEdit = { ...this.estacao }; // Faz uma cópia
      this.mostrarModalEstacao = true;
    }

    salvarEstacao() {
      // Usando a sua assinatura: atualizar(id, objeto)
      this.estacaoService.atualizar(this.estacao.id, this.estacaoEdit).subscribe({
        next: () => {
          this.mostrarModalEstacao = false;
          this.carregarTudo(); // Recarrega a tela e já puxa o clima da nova coordenada!
        },
        error: (erro) => console.error('Erro ao atualizar estação', erro)
      });
    }

  // ==========================================================
  // MÉTODOS DA PROPRIEDADE
  // ==========================================================
  abrirModalPropriedade() {
      this.propriedadeEdit = { ...this.propriedade }; // Faz a cópia segura
      this.mostrarModalPropriedade = true;
    }

    salvarPropriedade() {
        // 1. Criamos um objeto "limpo" igual ao que você testou no Postman
        const payloadLimpo = {
          id: this.propriedadeEdit.id,
          nome: this.propriedadeEdit.nome,
          localizacao: this.propriedadeEdit.localizacao,
          // Passamos apenas o ID do proprietário para o Java não se confundir
          proprietario: this.propriedadeEdit.proprietario ? { id: this.propriedadeEdit.proprietario.id } : null
        };

        // 2. Enviamos o payloadLimpo no lugar do objeto completo
        this.propriedadeService.atualizar(this.propriedade.id, payloadLimpo).subscribe({
          next: () => {
            this.mostrarModalPropriedade = false;
            this.carregarTudo();
          },
          error: (erro) => {
            console.error('Erro ao atualizar propriedade:', erro);
          }
        });
      }

  voltar() {
    this.router.navigate(['/admin/propriedades']);
  }
}
