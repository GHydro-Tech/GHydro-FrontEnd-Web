
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CardModule } from 'primeng/card';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { Router } from '@angular/router';

import { PropriedadeService } from '../../service/propriedade.service';
import { RecomendacaoIrrigacaoService } from '../../service/recomendacao-irrigacao.service';
import { RecomendacaoIrrigacao } from '../../models/recomendacao-irrigacao.model';

interface OpcaoPropriedade {
  label: string;
  value: number;
}

@Component({
  selector: 'app-recomendacoes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    SelectModule,
    TagModule,
    ButtonModule,
    ProgressSpinnerModule
  ],
  templateUrl: './recomendacoes.html',
  styleUrl: './recomendacoes.css'
})
export class RecomendacoesComponent implements OnInit {

  private propriedadeService = inject(PropriedadeService);
  private recomendacaoService = inject(RecomendacaoIrrigacaoService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  propriedades: OpcaoPropriedade[] = [];
  propriedadeSelecionada: number | null = null;

  recomendacoes: RecomendacaoIrrigacao[] = [];

  carregandoPropriedades = false;
  carregandoRecomendacoes = false;
  erro = '';

  ngOnInit(): void {
    this.carregarPropriedades();
  }

  carregarPropriedades(): void {
    this.carregandoPropriedades = true;
    this.erro = '';

    this.propriedadeService.listarTodos().subscribe({
      next: (dados) => {
        this.propriedades = dados.map(propriedade => ({
          label: propriedade.nome,
          value: propriedade.id!
        })).filter(propriedade => propriedade.value != null);

        this.carregandoPropriedades = false;

        if (this.propriedades.length > 0) {
          this.propriedadeSelecionada = this.propriedades[0].value;
          this.carregarRecomendacoes();
        }

        this.cdr.detectChanges();
      },
      error: (erro) => {
        console.error('Erro ao carregar propriedades:', erro);
        this.erro = 'Não foi possível carregar as propriedades.';
        this.carregandoPropriedades = false;
        this.cdr.detectChanges();
      }
    });
  }

  carregarRecomendacoes(): void {
    if (this.propriedadeSelecionada == null) {
      this.recomendacoes = [];
      return;
    }

    this.carregandoRecomendacoes = true;
    this.erro = '';
    this.recomendacoes = [];

    this.recomendacaoService
      .listarPorPropriedade(this.propriedadeSelecionada)
      .subscribe({
        next: (dados) => {
          this.recomendacoes = dados;
          this.carregandoRecomendacoes = false;
          this.cdr.detectChanges();
        },
        error: (erro) => {
          console.error('Erro ao carregar recomendações:', erro);
          this.erro = 'Não foi possível carregar as recomendações.';
          this.carregandoRecomendacoes = false;
          this.cdr.detectChanges();
        }
      });
  }

  get totalSetores(): number {
    return this.recomendacoes.length;
  }

  get setoresAdequados(): number {
    return this.recomendacoes.filter(
      r => r.situacao === 'UMIDADE_ADEQUADA'
    ).length;
  }

  get setoresComAtencao(): number {
    return this.recomendacoes.filter(
      r => r.situacao === 'UMIDADE_BAIXA' ||
           r.situacao === 'UMIDADE_ELEVADA'
    ).length;
  }

  get setoresSemPlantio(): number {
    return this.recomendacoes.filter(
      r => r.situacao === 'SEM_PLANTIO'
    ).length;
  }

  getSituacaoLabel(situacao: string): string {
    const labels: Record<string, string> = {
      UMIDADE_BAIXA: 'Umidade baixa',
      UMIDADE_ADEQUADA: 'Umidade adequada',
      UMIDADE_ELEVADA: 'Umidade elevada',
      SEM_PLANTIO: 'Sem plantio',
      MULTIPLOS_PLANTIOS: 'Múltiplos plantios',
      SEM_LIMITES: 'Sem limites',
      SEM_SENSOR: 'Sem sensor',
      DADOS_INSUFICIENTES: 'Dados insuficientes'
    };

    return labels[situacao] ?? situacao;
  }



  getSituacaoSeverity(
    situacao: string
  ): 'success' | 'warn' | 'danger' | 'secondary' | 'info' {

    switch (situacao) {
      case 'UMIDADE_ADEQUADA':
        return 'success';

      case 'UMIDADE_BAIXA':
        return 'warn';

      case 'UMIDADE_ELEVADA':
        return 'info';

      case 'SEM_SENSOR':
        return 'danger';

      case 'DADOS_INSUFICIENTES':
      case 'SEM_LEITURA':
      case 'LEITURA_DESATUALIZADA':
        return 'secondary';

      case 'SEM_PLANTIO':
        return 'secondary';

      default:
        return 'secondary';
    }
  }



  verDetalhes(recomendacao: RecomendacaoIrrigacao): void {
    this.router.navigate(
      ['/admin/recomendacoes/setor', recomendacao.setorId],
      {
        queryParams: {
          propriedadeId: recomendacao.propriedadeId
        }
      }
    );
  }
}
