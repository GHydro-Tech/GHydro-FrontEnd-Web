import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PopoverModule } from 'primeng/popover';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { Cultura } from '../../models/cultura.model';
import { CulturaService } from '../../service/cultura.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-cultura.component',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    ToastModule,
    PopoverModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './cultura.component.html',
  styleUrl: './cultura.component.css',
})
export class CulturaComponent implements OnInit {
  private fb = inject(FormBuilder);
  private culturaService = inject(CulturaService);
  private messageService = inject(MessageService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);


  culturas: Cultura[] = [];
  culturaForm!: FormGroup;
  exibirDialog: boolean = false;
  isEdicao: boolean = false;
  culturaIdEmEdicao?: number;

  ngOnInit(): void {
    this.inicializarFormulario();
    this.carregarCulturas();
  }

  inicializarFormulario(): void {
    this.culturaForm = this.fb.group({
      nomePopular: ['', Validators.required],
      nomeCientifico: ['', Validators.required],
      variedade: ['', Validators.required],
      umidadeMinima: ['', [Validators.required, Validators.min(0), Validators.max(100)]],
      umidadeMaxima: ['', [Validators.required, Validators.min(0), Validators.max(100)]]
    });
  }

  carregarCulturas(): void {
    this.culturaService.listarTodos().subscribe({
      next: (dados) => {
        this.culturas = dados;
        this.cdr.detectChanges();
      },
      error: (erro) => {
        console.error('Erro ao carregar culturas:', erro);
        this.messageService.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Não foi possível carregar a lista de culturas.'
        });
      }
    });
  }

  abrirNovo(): void {
    this.isEdicao = false;
    this.culturaIdEmEdicao = undefined;
    this.culturaForm.reset();
    this.exibirDialog = true;
  }

  editarCultura(cultura: Cultura): void {
    this.isEdicao = true;
    this.culturaIdEmEdicao = cultura.id;
    this.culturaForm.setValue({
      nomePopular: cultura.nomePopular,
      nomeCientifico: cultura.nomeCientifico,
      variedade: cultura.variedade,
      umidadeMinima: cultura.umidadeMinima,
      umidadeMaxima: cultura.umidadeMaxima
    });
    this.exibirDialog = true;
  }

  salvar(): void {
    if (this.culturaForm.invalid) return;

    const culturaData: Cultura = this.culturaForm.value;

    if (culturaData.umidadeMinima > culturaData.umidadeMaxima) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Atenção',
        detail: 'A umidade mínima não pode ser maior que a umidade máxima.'
      });
      return;
    }

    if (this.isEdicao && this.culturaIdEmEdicao !== undefined) {
      // Atualizar registro existente (PUT)
      this.culturaService.atualizar(this.culturaIdEmEdicao, culturaData).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Cultura atualizada com sucesso!' });
          this.exibirDialog = false;
          this.carregarCulturas();
        },
        error: (erro) => {
          console.error('Erro ao atualizar cultura:', erro);
          this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Erro ao atualizar a cultura.' });
        }
      });
    } else {
      // Criar novo registro (POST)
      this.culturaService.salvar(culturaData).subscribe({
        next: () => {
          this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Cultura cadastrada com sucesso!' });
          this.exibirDialog = false;
          this.carregarCulturas();
        },
        error: (erro) => {
          console.error('Erro ao salvar cultura:', erro);
          this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Erro ao salvar a cultura.' });
        }
      });
    }
  }

  deletar(id: number): void {
    this.confirmationService.confirm({
      message: 'Deseja realmente remover esta cultura?',
      accept: () => {
        this.culturaService.deletar(id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Cultura excluída com sucesso!' });
            this.carregarCulturas();
          },
          error: (erro) => {
            console.error('Erro ao deletar cultura:', erro);
            this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível excluir a cultura.' });
          }
        });
      }
    });
  }
}
