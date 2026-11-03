import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TipoSoloService } from '../../service/tipo-solo.service';
import { TipoSolo } from '../../models/tipo-solo.model';

// Módulos Exclusivos do PrimeNG
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PopoverModule } from 'primeng/popover';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-tipo-solo.',
  standalone: true,
  imports: [ReactiveFormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputNumberModule,
    InputTextModule,
    ToastModule,
    PopoverModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './tipo-solo.component.html',
  styleUrl: './tipo-solo.component.css',
})
export class TipoSoloComponent implements OnInit {
  private tipoSoloService = inject(TipoSoloService);
  private fb = inject(FormBuilder);
  private messageService = inject(MessageService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);

  tiposSolo: TipoSolo[] = [];
  exibirDialog = false;
  tipoSoloSelecionadoId: number | null = null;

  tipoSoloForm = this.fb.nonNullable.group({
    descricao: ['', [Validators.required, Validators.maxLength(100)]],
    capacidadeCampo: [null as number | null, [Validators.required, Validators.min(0)]],
    pontoMurcha: [null as number | null, [Validators.required, Validators.min(0)]]
  });

  ngOnInit() {
    this.carregarTiposSolo();
  }

  carregarTiposSolo() {
    this.tipoSoloService.listarTodos().subscribe({
      next: (dados) => {
        this.tiposSolo = dados;
        this.cdr.detectChanges();
      },
      error: () => {
        this.mostrarMensagem('error', 'Erro', 'Não foi possível carregar os tipos de solo.');
        this.cdr.detectChanges();
      }
    });
  }

  abrirNovo() {
    this.tipoSoloSelecionadoId = null;
    this.tipoSoloForm.reset();
    this.exibirDialog = true;
  }

  editarTipoSolo(tipoSolo: TipoSolo) {
    this.tipoSoloSelecionadoId = tipoSolo.id || null;
    this.tipoSoloForm.patchValue({
      descricao: tipoSolo.descricao,
      capacidadeCampo: tipoSolo.capacidadeCampo,
      pontoMurcha: tipoSolo.pontoMurcha
    });
    this.exibirDialog = true;
  }

  salvar() {
    if (this.tipoSoloForm.invalid) return;

    const formValues = this.tipoSoloForm.getRawValue();
    const payload: TipoSolo = {
      descricao: formValues.descricao,
      capacidadeCampo: formValues.capacidadeCampo!,
      pontoMurcha: formValues.pontoMurcha!
    };

    const requisicao = this.tipoSoloSelecionadoId
      ? this.tipoSoloService.atualizar(this.tipoSoloSelecionadoId, payload)
      : this.tipoSoloService.salvar(payload);

    requisicao.subscribe({
      next: () => {
        this.exibirDialog = false;
        this.carregarTiposSolo();
        this.mostrarMensagem('success', 'Sucesso', 'Tipo de solo salvo com sucesso!');
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.mostrarMensagem('error', 'Erro', err.error?.message || 'Falha ao salvar tipo de solo.');
        this.cdr.markForCheck();
      }
    });
  }

  deletar(id: number) {
    this.confirmationService.confirm({
      message: 'Deseja realmente remover este tipo de solo?',
      accept: () => {
        this.tipoSoloService.deletar(id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Tipo de solo excluído com sucesso!' });
            this.carregarTiposSolo();
          },
          error: (erro) => {
            console.error('Erro ao deletar tipo de solo:', erro);
            this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível excluir o tipo de solo.' });
          }
        });
      }
    })
  }

  private mostrarMensagem(severity: string, summary: string, detail: string) {
    this.messageService.add({ severity, summary, detail, life: 3000 });
  }
}