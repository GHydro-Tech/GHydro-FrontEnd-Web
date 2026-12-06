
import {
  Component,
  Input,
  OnInit,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { SetorService } from '../../../service/setor.service';
import { PlantioService } from '../../../service/plantio.service';
import { CulturaService } from '../../../service/cultura.service';
import { TipoSoloService } from '../../../service/tipo-solo.service';
import { SensorService } from '../../../service/sensor.service';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { TooltipModule } from 'primeng/tooltip';
import { PopoverModule } from 'primeng/popover';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

import {
  MessageService,
  ConfirmationService
} from 'primeng/api';

@Component({
  selector: 'app-gerenciar-setores',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    TagModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    DatePickerModule,
    TooltipModule,
    PopoverModule,
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [
    MessageService,
    ConfirmationService
  ],
  templateUrl: './gerenciar-setores.component.html',
  styleUrls: ['./gerenciar-setores.component.css']
})
export class GerenciarSetoresComponent implements OnInit, OnChanges {

  @Input() propriedadeId!: number;

  mostrarModalSetor = false;
  novoSetor: any = {};
  setores: any[] = [];
  culturasDisponiveis: any[] = [];
  solosDisponiveis: any[] = [];
  modoEdicao = false;

  carregandoSetores = false;
  salvandoSetor = false;
  excluindoSetorId: number | null = null;

  constructor(
    private setorService: SetorService,
    private plantioService: PlantioService,
    private cdr: ChangeDetectorRef,
    private culturaService: CulturaService,
    private tipoSoloService: TipoSoloService,
    private router: Router,
    private sensorService: SensorService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) {}

  // ==========================================
  // INICIALIZAÇÃO
  // ==========================================

  ngOnInit(): void {
    this.carregarCulturas();
    this.carregarSolos();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['propriedadeId'] &&
      changes['propriedadeId'].currentValue
    ) {
      this.carregarSetores();
    }
  }

  // ==========================================
  // NOTIFICAÇÕES TOAST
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

  private mostrarAviso(mensagem: string): void {
    this.messageService.add({
      severity: 'warn',
      summary: 'Atenção',
      detail: mensagem,
      life: 5000
    });
    this.cdr.detectChanges();
  }

  // ==========================================
  // NOVO SETOR - LÓGICA ORIGINAL
  // ==========================================

  abrirModalNovoSetor(): void {
    this.modoEdicao = false;

    this.novoSetor = {
      nome: '',
      poligono: '',
      tipoSolo: null,
      cultura: null,
      dataPlantio: null,
      dataColheita: null
    };

    this.mostrarModalSetor = true;
  }

  // ==========================================
  // CARREGAR CULTURAS
  // ==========================================

  carregarCulturas(): void {
    this.culturaService.listarTodos().subscribe({
      next: (dados: any[]) => {
        this.culturasDisponiveis = dados;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Erro ao buscar culturas do banco', err);
        this.mostrarErro('Não foi possível carregar as culturas.');
      }
    });
  }

  // ==========================================
  // CARREGAR SETORES - LÓGICA ORIGINAL
  // ==========================================

  carregarSetores(): void {
    if (!this.propriedadeId) return;

    this.carregandoSetores = true;

    this.setorService.listarTodos().subscribe({
      next: (dados: any[]) => {

        const setoresFiltrados = dados.filter(setor => {
          const idFazenda =
            setor.propriedade?.id || setor.propriedadeId;

          return idFazenda == this.propriedadeId;
        });

        this.setores = setoresFiltrados.map(setor => ({
          ...setor,

          tipoSoloDescricao:
            setor.tipoSolo?.descricao || 'Solo não definido',

          culturaAtual:
            setor.plantios && setor.plantios.length > 0
              ? setor.plantios[0].cultura?.nomePopular
              : 'Nenhuma cultura',

          totalSensores: 0,
          sensoresAtivos: 0,
          sensoresInativos: 0,
          sensoresManutencao: 0,

          carregandoSensores: true,
          erroSensores: false
        }));

        this.carregandoSetores = false;
        this.cdr.detectChanges();

        if (this.setores.length === 0) return;

        const requisicoes = this.setores.map(setor =>
          this.sensorService.listarPorSetor(setor.id).pipe(
            map(sensores => ({
              setorId: setor.id,
              sensores,
              erro: false
            })),
            catchError(erro => {
              console.error(
                `Erro ao carregar sensores do setor ${setor.id}`,
                erro
              );

              return of({
                setorId: setor.id,
                sensores: [],
                erro: true
              });
            })
          )
        );

        forkJoin(requisicoes).subscribe({
          next: resultados => {

            this.setores = this.setores.map(setor => {
              const resultado = resultados.find(
                r => r.setorId === setor.id
              );

              if (!resultado) return setor;

              const sensores = resultado.sensores;

              return {
                ...setor,

                totalSensores: sensores.length,

                sensoresAtivos: sensores.filter(
                  sensor => sensor.status === 'ATIVO'
                ).length,

                sensoresInativos: sensores.filter(
                  sensor => sensor.status === 'INATIVO'
                ).length,

                sensoresManutencao: sensores.filter(
                  sensor => sensor.status === 'MANUTENCAO'
                ).length,

                carregandoSensores: false,
                erroSensores: resultado.erro
              };
            });

            this.cdr.detectChanges();
          }
        });
      },

      error: (err: any) => {
        console.error('Erro ao buscar setores', err);
        this.carregandoSetores = false;
        this.mostrarErro('Não foi possível carregar os setores.');
      }
    });
  }

  // ==========================================
  // CARREGAR SOLOS
  // ==========================================

  carregarSolos(): void {
    this.tipoSoloService.listarTodos().subscribe({
      next: (dados: any[]) => {
        this.solosDisponiveis = dados;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Erro ao buscar tipos de solo do banco', err);
        this.mostrarErro('Não foi possível carregar os tipos de solo.');
      }
    });
  }

  // ==========================================
  // SALVAR SETOR - LÓGICA ORIGINAL RESTAURADA
  // ==========================================

  salvarSetor(): void {
    if (this.salvandoSetor) return;

    this.salvandoSetor = true;

    // Mantém exatamente o formato de dados original.
    // A anotação any evita o conflito com o tipo
    // Record<string, any> do modelo TypeScript.
    // Não transforma o texto em um objeto.
    const payloadSetor: any = {
      id: this.novoSetor.id,
      nome: this.novoSetor.nome,
      propriedade: { id: this.propriedadeId },
      tipoSolo: this.novoSetor.tipoSolo
        ? { id: this.novoSetor.tipoSolo.id }
        : null,
      poligonoGeografico:
        this.novoSetor.poligono ||
        this.novoSetor.poligonoGeografico
    };

    const requisicao = this.modoEdicao
      ? this.setorService.atualizar(
          this.novoSetor.id,
          payloadSetor
        )
      : this.setorService.salvar(payloadSetor);

    requisicao.subscribe({
      next: (setorSalvo: any) => {

        // EDIÇÃO
        if (this.modoEdicao) {
          this.salvandoSetor = false;
          this.mostrarModalSetor = false;
          this.carregarSetores();

          this.mostrarSucesso('Setor atualizado com sucesso!');
          return;
        }

        // CADASTRO COM CULTURA
        if (this.novoSetor.cultura?.id) {

          const dataPlantioFormatada = this.novoSetor.dataPlantio
            ? this.novoSetor.dataPlantio.toISOString().split('T')[0]
            : null;

          const dataColheitaFormatada = this.novoSetor.dataColheita
            ? this.novoSetor.dataColheita.toISOString().split('T')[0]
            : null;

          const payloadPlantio: any = {
            cultura_id: this.novoSetor.cultura.id,
            setor_id: setorSalvo.id,
            cultura: { id: this.novoSetor.cultura.id },
            setor: { id: setorSalvo.id },
            dataPlantio: dataPlantioFormatada,
            dataColheitaEstimada: dataColheitaFormatada,
            statusPlantio: 'EM_ANDAMENTO'
          };

          this.plantioService.salvar(payloadPlantio).subscribe({
            next: () => {
              this.salvandoSetor = false;
              this.mostrarModalSetor = false;
              this.carregarSetores();

              this.mostrarSucesso(
                'Setor e cultura registrados com sucesso!'
              );
            },

            error: (errPlantio: any) => {
              console.error('Erro ao salvar plantio', errPlantio);

              this.salvandoSetor = false;
              this.mostrarModalSetor = false;
              this.carregarSetores();

              this.mostrarAviso(
                'Setor criado, mas ocorreu um erro ao registrar a cultura.'
              );
            }
          });

        } else {

          // CADASTRO SEM CULTURA
          this.salvandoSetor = false;
          this.mostrarModalSetor = false;
          this.carregarSetores();

          this.mostrarSucesso(
            'Setor criado com sucesso (área em descanso)!'
          );
        }
      },

      error: (errSetor: any) => {
        console.error('Erro ao salvar setor', errSetor);

        this.salvandoSetor = false;

        this.mostrarErro(
          'Erro ao salvar o setor. Verifique o console.'
        );
      }
    });
  }

  // ==========================================
  // EDITAR SETOR - LÓGICA ORIGINAL
  // ==========================================

  abrirModalEdicaoSetor(setor: any): void {
    this.modoEdicao = true;

    this.novoSetor = {
      id: setor.id,
      nome: setor.nome,
      poligono: setor.poligonoGeografico,
      tipoSolo: this.solosDisponiveis.find(
        s => s.id === setor.tipoSolo?.id
      )
    };

    this.mostrarModalSetor = true;
  }

  // ==========================================
  // EXCLUIR SETOR - CONFIRMDIALOG
  // ==========================================

  excluirSetor(setor: any): void {
    if (!setor?.id) {
      this.mostrarErro('Não foi possível identificar o setor.');
      return;
    }

    this.confirmationService.confirm({
      header: 'Excluir Setor',
      message: `Tem certeza que deseja excluir o setor "${setor.nome}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sim, excluir',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text p-button-secondary',

      accept: () => {
        if (this.excluindoSetorId !== null) return;

        this.excluindoSetorId = setor.id;

        this.setorService.deletar(setor.id).subscribe({
          next: () => {
            this.excluindoSetorId = null;
            this.carregarSetores();

            this.mostrarSucesso(
              'Setor excluído com sucesso!'
            );
          },

          error: (err: any) => {
            console.error('Erro ao excluir setor:', err);
            this.excluindoSetorId = null;

            this.mostrarErro(
              'Não foi possível excluir o setor. Verifique se existem plantios ou sensores vinculados a ele.'
            );
          }
        });
      }
    });
  }

  // ==========================================
  // DISPOSITIVOS DE IRRIGAÇÃO
  // ==========================================

  acessarDispositivosIrrigacao(setor: any): void {
    if (!setor?.id) {
      this.mostrarErro('Não foi possível identificar o setor.');
      return;
    }

    const urlOrigem = this.router.url;

    this.router.navigate(
      ['/admin/setores', setor.id, 'dispositivos'],
      {
        state: {
          setorNome: setor.nome,
          propriedadeId: this.propriedadeId,
          urlOrigem
        }
      }
    ).then(navegou => {
      if (!navegou) {
        this.mostrarAviso(
          'A tela de dispositivos ainda não está disponível.'
        );
      }
    }).catch(erro => {
      console.error('Erro ao acessar dispositivos:', erro);

      this.mostrarErro(
        'Não foi possível abrir os dispositivos de irrigação.'
      );
    });
  }

  // ==========================================
  // GERENCIAR SENSORES - LÓGICA ORIGINAL
  // ==========================================

  acessarDetalhesSetor(setor: any): void {
    if (!setor?.id) {
      console.error('Setor sem ID válido');
      return;
    }

    const urlOrigem = this.router.url;

    this.router.navigate(
      ['/admin/setores', setor.id, 'sensores'],
      {
        state: {
          urlOrigem
        }
      }
    );
  }
}
