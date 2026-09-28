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
import { ConfiguracaoCustoService } from '../../service/configuracao-custo.service';
import { SetorService } from '../../service/setor.service';
import { HttpClient } from '@angular/common/http';
import { EstacaoMeteorologicaService } from '../../service/estacao-meteorologica.service';
import { CheckboxModule } from 'primeng/checkbox';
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
  carregando: boolean = true;

  // --- VARIÁVEIS DO WIZARD ---
  mostrarModalNovaPropriedade: boolean = false;
  etapaAtual: number = 1;
  novaPropriedade: any = {};
  novoCusto: any = {};

  // OPÇÕES PARA OS DROPDOWNS E VARIÁVEIS DA ETAPA 3
  opcoesProprietario: any[] = [];
  opcoesMoeda: any[] = [];
  opcoesTipoSolo: any[] = [];

  // Declaração única e corrigida!
  novoSetor: any = { nome: '', poligonoGeografico: '', tipoSolo_id: null };
  setoresAdicionados: any[] = [];

  // Variáveis da Etapa 4
  possuiEstacaoFisica: boolean = false;
  novaEstacao: any = { nome: '', latitude: null, longitude: null, api_Key: '', api_source: '' };

  private router = inject(Router);
  private propriedadeService = inject(PropriedadeService);
  private proprietarioService = inject(ProprietarioService);
  private configuracaoCustoService = inject(ConfiguracaoCustoService);
  private cdr = inject(ChangeDetectorRef);
  private setorService = inject(SetorService);
  private http = inject(HttpClient);
  private estacaoService = inject(EstacaoMeteorologicaService);



  ngOnInit(): void {
    this.carregando = true;
    console.log('--- INICIANDO BUSCA DE DADOS ---');
    this.carregarDadosIniciais();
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

      // 4. Busca os Tipos de Solo no Java para a Etapa 3
            this.http.get<any>('http://localhost:8080/tipoSolo').subscribe({
              next: (resposta) => {
                // Garante que pegamos o array, quer ele venha direto ou dentro de um "content" (paginado)
                const tipos = Array.isArray(resposta) ? resposta : (resposta.content || []);

                // A MÁGICA AQUI: Trocámos ts.nome por ts.descricao!
                this.opcoesTipoSolo = tipos.map((ts: any) => ({
                  label: ts.descricao,
                  value: ts.id
                }));

                console.log('Tipos de solo carregados:', this.opcoesTipoSolo);
              },
              error: (err) => console.error('Erro ao carregar Tipos de Solo', err)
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
    this.novoSetor = { nome: '', poligonoGeografico: '', tipoSolo_id: null };
    this.setoresAdicionados = []; // Limpa a lista caso o modal seja reaberto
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

  // Novo método para gravar cada setor no banco de dados e adicioná-lo à lista
  adicionarSetor() {
      if (!this.novoSetor.nome || !this.novoSetor.tipoSolo_id) {
        alert("Por favor, preencha o Nome e o Tipo de Solo.");
        return;
      }

      const payloadSetor = {
        nome: this.novoSetor.nome,
        poligonoGeografico: this.novoSetor.poligonoGeografico,
        propriedade: { id: this.novaPropriedade.id },
        tipoSolo: { id: this.novoSetor.tipoSolo_id }
      };

      this.setorService.salvar(payloadSetor).subscribe({
        next: (setorSalvo: any) => {
          console.log('Setor gravado com sucesso:', setorSalvo);

          // A SOLUÇÃO: Usamos o spread operator (...) para criar um NOVO array
          // contendo tudo o que já existia + o setor recém-criado.
          // Isto obriga o Angular a atualizar o HTML instantaneamente!
          this.setoresAdicionados = [...this.setoresAdicionados, setorSalvo];

          // Limpa os campos para a próxima inserção
          this.novoSetor = { nome: '', poligonoGeografico: '', tipoSolo_id: null };

          // Força a atualização visual por segurança
          this.cdr.detectChanges();
        },
        error: (erro: any) => {
          console.error('Erro ao salvar Setor:', erro);
          alert('Falha ao salvar o setor.');
        }
      });
    }

  salvarEtapa3_Setor() {
      // Agora não fecha mais o modal, apenas avança para a Etapa 4 (Clima)
      this.etapaAtual = 4;
      this.cdr.detectChanges(); // Força o Angular a atualizar a tela na hora
    }

  salvarEtapa4_Estacao() {
      // Montando o objeto "por debaixo dos panos"
      const payloadEstacao = {
        propriedade: { id: this.novaPropriedade.id },
        tipo: this.possuiEstacaoFisica ? 'FISICA' : 'VIRTUAL',

        // MÁGICA AQUI: Nomes definidos automaticamente sem o utilizador saber
        nome: this.possuiEstacaoFisica ? 'Estação Física Local' : 'Estação Virtual (Open-Meteo)',

        latitude: this.novaEstacao.latitude,
        longitude: this.novaEstacao.longitude,

        api_Key: this.possuiEstacaoFisica ? this.novaEstacao.api_Key : null,

        // MÁGICA AQUI: Fonte definida automaticamente
        api_source: this.possuiEstacaoFisica ? 'Sensores Locais GHydro' : 'Open-Meteo'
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
}
