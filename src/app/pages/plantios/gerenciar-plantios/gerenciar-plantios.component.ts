
import {
  Component, Input, OnChanges, SimpleChanges,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, Observable, defer } from 'rxjs';
import { finalize } from 'rxjs/operators';

import { SetorService } from '../../../service/setor.service';
import { CulturaService } from '../../../service/cultura.service';
import { PlantioService } from '../../../service/plantio.service';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';

@Component({
  selector: 'app-gerenciar-plantios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    TableModule,
    TagModule,
    DialogModule,
    SelectModule,
    DatePickerModule
  ],
  templateUrl: './gerenciar-plantios.component.html',
  styleUrls: ['./gerenciar-plantios.component.css']
})
export class GerenciarPlantiosComponent implements OnChanges {

  @Input() propriedadeId!: number;

  carregando = true;
  setoresProntos: any[] = [];
  culturasDisponiveis: any[] = [];

  // Histórico
  modalHistoricoAberto = false;
  setorHistoricoSelecionado: any = null;
  linhasPorPagina = 5;
  primeiroRegistro = 0;

  // Novo plantio
  modalNovoPlantioAberto = false;
  setorParaPlantio: any = null;
  formNovoPlantio: any = {};
  salvandoPlantio = false;

  // Colheita
  modalColheitaAberta = false;
  plantioParaColher: any = null;
  formColheita: any = { dataReal: null };
  salvandoColheita = false;

  constructor(
    private setorService: SetorService,
    private culturaService: CulturaService,
    private plantioService: PlantioService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['propriedadeId'] && this.propriedadeId) {
      this.iniciarBuscaDeDados();
    }
  }

alterarPagina(evento: any): void {
  this.primeiroRegistro = evento.first ?? 0;
  this.linhasPorPagina = evento.rows ?? 5;

  this.cdr.detectChanges();
}

  // ==========================================
  // BUSCA OTIMIZADA
  // ==========================================

  iniciarBuscaDeDados(): void {
    const inicioTotal = performance.now();
    this.carregando = true;

    const medirTempo = <T>(
      nome: string,
      observable: Observable<T>
    ): Observable<T> => {
      return defer(() => {
        const inicio = performance.now();

        return observable.pipe(
          finalize(() => {
            console.log(
              `[TEMPO ${nome}]: ${
                (performance.now() - inicio).toFixed(0)
              } ms`
            );
          })
        );
      });
    };

    forkJoin({
      setores: medirTempo(
        'SETORES',
        this.setorService.listarPorPropriedade(
          this.propriedadeId
        )
      ),
      plantios: medirTempo(
        'PLANTIOS',
        this.plantioService.listarTodos()
      ),
      culturas: medirTempo(
        'CULTURAS',
        this.culturaService.listarTodos()
      )
    }).subscribe({
      next: resultado => {
        this.culturasDisponiveis = resultado.culturas;

        this.setoresProntos = resultado.setores.map(setor => {

          const plantiosDesteSetor = resultado.plantios.filter(
            (p: any) => {
              const idSetor =
                p.setor?.id ??
                p.setorId ??
                p.setor_id;

              const naLista = (
                (setor as any).plantios || []
              ).some((sp: any) => sp.id === p.id);

              return idSetor == setor.id || naLista;
            }
          );

          const obterStatus = (p: any): string =>
            String(
              p.statusPlantio ??
              p.status_plantio ??
              p.status ??
              ''
            ).toUpperCase();

          const historico = [...plantiosDesteSetor]
            .filter((p: any) =>
              [
                'CONCLUIDO',
                'EM_ANDAMENTO',
                'PLANEJADO'
              ].includes(obterStatus(p))
            )
            .sort((a: any, b: any) => {
              return Number(b.id ?? 0) - Number(a.id ?? 0);
            });

          const plantioAtivo = historico.find(
            (p: any) =>
              obterStatus(p) === 'EM_ANDAMENTO' ||
              obterStatus(p) === 'PLANEJADO'
          );

          return {
            id: setor.id,
            nome: setor.nome,
            plantioAtivo,
            historico
          };
        });

        // Mantém a referência do histórico atualizada
        if (this.setorHistoricoSelecionado) {
          this.setorHistoricoSelecionado =
            this.setoresProntos.find(
              s => s.id === this.setorHistoricoSelecionado.id
            ) ?? null;
        }

        this.carregando = false;
        this.cdr.detectChanges();

        console.log(
          'Dados processados:',
          this.setoresProntos
        );

        console.log(
          'Tempo total:',
          (performance.now() - inicioTotal).toFixed(0),
          'ms'
        );
      },

      error: erro => {
        console.error('Erro ao buscar dados:', erro);
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ==========================================
  // CONTROLE DOS MODAIS
  // ==========================================

  abrirHistorico(setor: any): void {
    this.modalNovoPlantioAberto = false;
    this.modalColheitaAberta = false;

    this.setorHistoricoSelecionado = setor;
    this.primeiroRegistro = 0;
    this.modalHistoricoAberto = true;

    this.cdr.detectChanges();
  }

  abrirNovoPlantio(setor: any): void {
    this.modalHistoricoAberto = false;
    this.modalColheitaAberta = false;

    this.setorParaPlantio = setor;

    this.formNovoPlantio = {
      cultura: null,
      dataPlantio: null,
      dataColheitaEstimada: null
    };

    this.modalNovoPlantioAberto = true;
    this.cdr.detectChanges();
  }

  abrirColheita(plantio: any, setorId: number): void {
    this.modalHistoricoAberto = false;
    this.modalNovoPlantioAberto = false;

    this.plantioParaColher = {
      ...plantio,
      setorIdOrigem: setorId
    };

    this.formColheita = {
      dataReal: new Date()
    };

    this.modalColheitaAberta = true;
    this.cdr.detectChanges();
  }

  // Evita erro de data causado por fuso horário
  private formatarDataLocal(data: Date): string {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
  }

  // ==========================================
  // SALVAR NOVO PLANTIO
  // ==========================================

  confirmarNovoPlantio(): void {
    if (this.salvandoPlantio) return;

    if (
      !this.formNovoPlantio.cultura ||
      !this.formNovoPlantio.dataPlantio ||
      !this.formNovoPlantio.dataColheitaEstimada
    ) {
      console.warn('Preencha todos os campos.');
      return;
    }

    const payload = {
      cultura: {
        id: this.formNovoPlantio.cultura.id
      },
      setor: {
        id: this.setorParaPlantio.id
      },
      dataPlantio: this.formatarDataLocal(
        this.formNovoPlantio.dataPlantio
      ),
      dataColheitaEstimada: this.formatarDataLocal(
        this.formNovoPlantio.dataColheitaEstimada
      ),
      statusPlantio: 'EM_ANDAMENTO'
    };

    this.salvandoPlantio = true;

    this.plantioService.salvar(payload as any)
      .pipe(
        finalize(() => {
          this.salvandoPlantio = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: resposta => {
          console.log('Plantio salvo:', resposta);

          // Fecha o modal
          this.modalNovoPlantioAberto = false;

          // Limpa o formulário
          this.formNovoPlantio = {};

          // Atualiza a tela sem F5
          this.iniciarBuscaDeDados();
          this.cdr.detectChanges();
        },
        error: erro => {
          console.error('Erro ao salvar plantio:', erro);
        }
      });
  }

  // ==========================================
  // REGISTRAR COLHEITA
  // ==========================================

  confirmarColheita(): void {
    if (this.salvandoColheita) return;

    if (
      !this.formColheita.dataReal ||
      !this.plantioParaColher
    ) {
      console.warn('Informe a data da colheita.');
      return;
    }

    const payload = {
      ...this.plantioParaColher,

      cultura: {
        id: this.plantioParaColher.cultura.id
      },

      setor: {
        id: this.plantioParaColher.setorIdOrigem
      },

      dataColheitaReal: this.formatarDataLocal(
        this.formColheita.dataReal
      ),

      statusPlantio: 'CONCLUIDO'
    };

    // Campo usado apenas no frontend
    delete (payload as any).setorIdOrigem;

    this.salvandoColheita = true;

    this.plantioService.atualizar(
      this.plantioParaColher.id,
      payload
    )
      .pipe(
        finalize(() => {
          this.salvandoColheita = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: resposta => {
          console.log('Colheita registrada:', resposta);

          // Fecha o modal correto
          this.modalColheitaAberta = false;

          // Limpa os dados
          this.plantioParaColher = null;
          this.formColheita = { dataReal: null };

          // Atualiza a lista sem F5
          this.iniciarBuscaDeDados();
          this.cdr.detectChanges();
        },

        error: erro => {
          console.error(
            'Erro ao registrar colheita:',
            erro
          );
        }
      });
  }
}
