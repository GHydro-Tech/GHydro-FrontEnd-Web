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
  novoSetor: any = {};

  // OPÇÕES PARA OS DROPDOWNS
  opcoesProprietario: any[] = [];
  opcoesMoeda: any[] = [];

  private router = inject(Router);
  private propriedadeService = inject(PropriedadeService);
  private proprietarioService = inject(ProprietarioService);
  private configuracaoCustoService = inject(ConfiguracaoCustoService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.carregando = true;
    console.log('--- INICIANDO BUSCA DE DADOS ---');

    // 1. Busca as Propriedades
    this.propriedadeService.listarTodos().subscribe({
      next: (dados: any) => {
        console.log('[RADAR 1] Propriedades recebidas do Java:', dados);

        if (Array.isArray(dados)) {
          this.propriedades = dados;
          console.log('[RADAR 2] Entrou no IF de Array. Total:', this.propriedades.length);
        } else if (dados && dados.content) {
          this.propriedades = dados.content;
          console.log('[RADAR 2] Entrou no IF de Paginação. Total:', this.propriedades.length);
        } else if (dados && dados.data) {
          this.propriedades = dados.data;
          console.log('[RADAR 2] Entrou no IF de Data. Total:', this.propriedades.length);
        } else {
          console.warn('[ALERTA] Formato desconhecido! Forçando array vazio.');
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

    // 3. Busca as Moedas no Backend
        this.propriedadeService.listarMoedas().subscribe({
          next: (moedas: string[]) => {
            // O PrimeNG gosta do formato { label: 'Visível', value: 'Valor Real' }
            // Se vier 'BRL', transformamos em { label: 'BRL', value: 'BRL' }
            this.opcoesMoeda = moedas.map(moeda => ({ label: moeda, value: moeda }));
            console.log('Moedas carregadas:', this.opcoesMoeda);
          },
          error: (erro) => console.error('Erro ao buscar moedas', erro)
        });
  }

  // --- MÉTODOS DOS BOTÕES E NAVEGAÇÃO ---
  abrirDetalhes(id: number | undefined) {
    if (id) {
      this.router.navigate(['/admin/propriedades/detalhes', id]);
    }
  }

  abrirModalNovaPropriedade() {
    this.etapaAtual = 1;
    this.novaPropriedade = {};
    this.novoCusto = {};
    this.novoSetor = {};
    this.mostrarModalNovaPropriedade = true;
  }

  salvarEtapa1_Propriedade() {
      if (!this.novaPropriedade.nome || !this.novaPropriedade.proprietario_id) {
        alert("Por favor, preencha o Nome e selecione um Proprietário.");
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
          this.novaPropriedade.id = respostaDoJava.id;

          // 1. Prepara o terreno perfeito para as caixas da Etapa 2 não quebrarem
          this.novoCusto = { moeda: null, energia: null, agua: null };

          // 2. Muda a etapa
          this.etapaAtual = 2;

          // 3. A MÁGICA: Obriga o Angular a atualizar a tela AGORA MESMO!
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

     // Nomes EXATAMENTE iguais ao ConfiguracaoCusto.java
     const payloadCustos = {
       propriedade: { id: this.novaPropriedade.id },
       moeda: this.novoCusto.moeda,
       custoKWh: this.novoCusto.energia || 0,   // O grande vilão: W maiúsculo!
       custoM3Agua: this.novoCusto.agua || 0    // M e A maiúsculos
     };

     console.log('Enviando custos pelo ConfiguracaoCustoService:', payloadCustos);

     this.configuracaoCustoService.salvar(payloadCustos as any).subscribe({
       next: (resposta: any) => {
         console.log('SUCESSO! Custos amarrados à fazenda:', resposta);
         this.etapaAtual = 3;
         this.cdr.detectChanges();
       },
       error: (erro: any) => {
         console.error('Erro ao salvar os custos no Java:', erro);
         alert('Falha ao salvar os custos. Verifique o console.');
       }
     });
   }

  salvarEtapa3_Setor() {
    this.mostrarModalNovaPropriedade = false;
  }

  voltarEtapa() {
    if (this.etapaAtual > 1) {
      this.etapaAtual--;
    }
  }
}
