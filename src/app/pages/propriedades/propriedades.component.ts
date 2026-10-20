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

// Serviços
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
    CheckboxModule
  ],
  templateUrl: './propriedades.component.html',
  styleUrls: ['./propriedades.component.css']
})
export class PropriedadesComponent implements OnInit {
  propriedades: Propriedade[] = [];

  propriedadesDesativadas: Propriedade[] = [];

  abaSelecionada: 'ativas' | 'desativadas' = 'ativas';

  processandoPropriedadeId: number | null = null;

  carregando: boolean = true;

  // --- VARIÁVEIS DO WIZARD ---
  mostrarModalNovaPropriedade: boolean = false;
  etapaAtual: number = 1;
  novaPropriedade: any = {};
  novoCusto: any = {};

  // OPÇÕES PARA OS DROPDOWNS
  opcoesProprietario: any[] = [];
  opcoesMoeda: any[] = [];

  // Variáveis da Etapa 3 (Clima)
  possuiEstacaoFisica: boolean = false;
  novaEstacao: any = { nome: '', latitude: null, longitude: null, api_Key: '', api_source: '' };

  private router = inject(Router);
  private propriedadeService = inject(PropriedadeService);
  private proprietarioService = inject(ProprietarioService);
  private configuracaoCustoService = inject(ConfiguracaoCustoService);
  private cdr = inject(ChangeDetectorRef);
  private estacaoService = inject(EstacaoMeteorologicaService);

  ngOnInit(): void {
    this.carregando = true;
    console.log('--- INICIANDO BUSCA DE DADOS ---');
    this.carregarDadosIniciais();
    this.carregarPropriedadesDesativadas();
  }

  carregarDadosIniciais() {
      // 1. Busca as Propriedades
      this.propriedadeService.listarTodos().subscribe({
        next: (dados: any) => {
          console.log('[RADAR 1] Propriedades recebidas do Java:', dados);
          if (Array.isArray(dados)) {
            this.propriedades = dados;
          } else if (dados && dados.content) {
            this.propriedades = dados.content;
          } else if (dados && dados.data) {
            this.propriedades = dados.data;
          } else {
            this.propriedades = [];
          }
          this.carregando = false;
          this.cdr.detectChanges();
        },
        error: (erro: any) => {
          this.carregando = false;
          console.error('[ERRO] Falha ao buscar propriedades:', erro);
        }
      });

      // 2. Busca os Proprietários
      this.proprietarioService.listarTodos().subscribe({
        next: (dados: any) => {
          console.log('[RADAR 3] Proprietários recebidos do Java:', dados);
          if (Array.isArray(dados)) {
            this.opcoesProprietario = dados;
          } else if (dados && dados.content) {
            this.opcoesProprietario = dados.content;
          }
        },
        error: (erro: any) => console.error('[ERRO] Falha ao buscar proprietários', erro)
      });

      // 3. Busca as Moedas
      this.propriedadeService.listarMoedas().subscribe({
        next: (moedas: string[]) => {
          this.opcoesMoeda = moedas.map(moeda => ({ label: moeda, value: moeda }));
          console.log('Moedas carregadas:', this.opcoesMoeda);
        },
        error: (erro) => console.error('Erro ao buscar moedas', erro)
      });
  }

  abrirDetalhes(id: number | undefined) {
    if (id) {
      this.router.navigate(['/admin/propriedades/detalhes', id]);
    }
  }

  abrirModalNovaPropriedade() {
    this.etapaAtual = 1;
    this.novaPropriedade = {};
    this.novoCusto = { moeda: null, energia: null, agua: null };
    this.mostrarModalNovaPropriedade = true;
  }

  salvarEtapa1_Propriedade() {
      if (!this.novaPropriedade.nome || !this.novaPropriedade.proprietario_id) {
        alert("Por favor, preencha o Nome e selecione um Proprietário.");
        return;
      }

      // BLINDAGEM: Se o utilizador apenas voltou para ver a tela, não duplica no banco!
      if (this.novaPropriedade.id) {
        console.log('Propriedade já gravada. Avançando para a Etapa 2...');
        this.etapaAtual = 2;
        this.cdr.detectChanges();
        return;
      }

      const payloadParaSalvar = {
        nome: this.novaPropriedade.nome,
        localizacao: this.novaPropriedade.localizacao,
        proprietario: { id: this.novaPropriedade.proprietario_id }
      };

      this.propriedadeService.salvarPropriedade(payloadParaSalvar).subscribe({
        next: (respostaDoJava: any) => {
          console.log('SUCESSO! Fazenda gravada:', respostaDoJava);

          // GUARDA O ID PARA NÃO DUPLICAR DEPOIS
          this.novaPropriedade.id = respostaDoJava.id;

          // Prepara a variável da Etapa 2
          this.novoCusto = { moeda: null, energia: null, agua: null };

          // Avança de tela
          this.etapaAtual = 2;
          this.cdr.detectChanges();
        },
        error: (erro: any) => {
          console.error('Erro ao salvar no Java:', erro);
          alert('Falha ao salvar a propriedade.');
        }
      });
    }

  salvarEtapa2_Custos() {
      if (!this.novoCusto.moeda) {
        alert("Por favor, selecione a Moeda Padrão antes de avançar.");
        return;
      }

      // A MÁGICA DA NAVEGAÇÃO: Se já salvámos antes (já temos um ID), apenas avançamos!
      if (this.novoCusto.id) {
        console.log('Custos já gravados no banco. Apenas avançando de etapa...');
        this.etapaAtual = 3;
        this.cdr.detectChanges();
        return;
      }

      const payloadCustos = {
        propriedade: { id: this.novaPropriedade.id },
        moeda: this.novoCusto.moeda,
        custoKWh: this.novoCusto.energia || 0,
        custoM3Agua: this.novoCusto.agua || 0
      };

      this.configuracaoCustoService.salvar(payloadCustos as any).subscribe({
        next: (resposta: any) => {
          console.log('SUCESSO! Custos amarrados à fazenda:', resposta);

          // GUARDA O ID PARA NÃO DUPLICAR SE O USUÁRIO VOLTAR!
          this.novoCusto.id = resposta.id;

          this.etapaAtual = 3;
          this.cdr.detectChanges();
        },
        error: (erro: any) => {
          console.error('Erro ao salvar os custos no Java:', erro);
          alert('Falha ao salvar os custos. Verifique o console.');
        }
      });
    }

  // Renomeado para refletir que agora é o Passo 3
  salvarEtapa3_Estacao() {
      // Montando o objeto "por debaixo dos panos"
      const payloadEstacao = {
        // Voltamos a enviar dentro da lista de propriedades!
                propriedades: [{ id: this.novaPropriedade.id }],

                tipo: this.possuiEstacaoFisica ? 'FISICA' : 'VIRTUAL',
                nome: this.possuiEstacaoFisica ? 'Estação Física Local' : 'Estação Virtual (Open-Meteo)',
                latitude: String(this.novaEstacao.latitude),
                longitude: String(this.novaEstacao.longitude),
                apiKey: this.possuiEstacaoFisica ? this.novaEstacao.api_Key : null,
                apiSource: this.possuiEstacaoFisica ? 'Sensores Locais GHydro' : 'Open-Meteo'
      };

      this.estacaoService.salvar(payloadEstacao as any).subscribe({
        next: (resposta) => {
          console.log('Estação vinculada com sucesso:', resposta);
          alert('Cadastro da Propriedade finalizado com sucesso!');

          this.mostrarModalNovaPropriedade = false;
          this.etapaAtual = 1;
          this.carregando = true;
          this.carregarDadosIniciais();
        },
        error: (erro) => {
          console.error('Erro ao salvar Estação:', erro);
          alert('Falha ao salvar os dados climáticos.');
        }
      });
    }

  voltarEtapa() {
    if (this.etapaAtual > 1) {
      this.etapaAtual--;
    }
  }


carregarPropriedadesDesativadas() {
  this.propriedadeService.listarDesativadas().subscribe({
    next: (dados) => {
      this.propriedadesDesativadas = dados;
      this.cdr.detectChanges();
    },
    error: (erro) => {
      console.error('Erro ao carregar propriedades desativadas:', erro);
      this.propriedadesDesativadas = [];
      this.cdr.detectChanges();
    }
  });
}

selecionarAba(aba: 'ativas' | 'desativadas') {
  this.abaSelecionada = aba;

  if (aba === 'desativadas') {
    this.carregarPropriedadesDesativadas();
  }
}

desativarPropriedade(id: number, nome: string) {
  const confirmou = confirm(
    `Deseja desativar a propriedade "${nome}"?\n\n` +
    'Os setores, sensores e plantios ficarão indisponíveis, ' +
    'mas nenhum dado será apagado.'
  );

  if (!confirmou) return;

  this.processandoPropriedadeId = id;

  this.propriedadeService.desativar(id).subscribe({
    next: () => {
      this.processandoPropriedadeId = null;
      this.propriedades = this.propriedades.filter(p => p.id !== id);
      this.carregarPropriedadesDesativadas();
      this.cdr.detectChanges();
    },
    error: (erro) => {
      this.processandoPropriedadeId = null;
      console.error('Erro ao desativar propriedade:', erro);
      alert('Não foi possível desativar a propriedade.');
      this.cdr.detectChanges();
    }
  });
}

reativarPropriedade(id: number, nome: string) {
  const confirmou = confirm(
    `Deseja reativar a propriedade "${nome}"?`
  );

  if (!confirmou) return;

  this.processandoPropriedadeId = id;

  this.propriedadeService.reativar(id).subscribe({
    next: () => {
      this.processandoPropriedadeId = null;
      this.propriedadesDesativadas =
        this.propriedadesDesativadas.filter(p => p.id !== id);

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
          this.cdr.detectChanges();
        }
      });
    },
    error: (erro) => {
      this.processandoPropriedadeId = null;
      console.error('Erro ao reativar propriedade:', erro);
      alert('Não foi possível reativar a propriedade.');
      this.cdr.detectChanges();
    }
  });
}

}
