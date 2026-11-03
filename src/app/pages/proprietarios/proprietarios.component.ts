import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ProprietarioService } from '../../service/proprietario.service';
import { ProprietarioRequestDTO, ProprietarioResponseDTO } from '../../models/proprietario.model';
import { PopoverModule } from 'primeng/popover';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-proprietario',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    PasswordModule,
    ToastModule,
    PopoverModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './proprietarios.component.html',
  styleUrl: './proprietarios.component.css',
})
export class ProprietariosComponent implements OnInit {
  private fb = inject(FormBuilder);
  private proprietarioService = inject(ProprietarioService);
  private messageService = inject(MessageService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);

  proprietarios: ProprietarioResponseDTO[] = [];
  proprietarioForm!: FormGroup;

  exibirDialog = false;
  isEdicao = false;
  proprietarioIdEmEdicao: number | null = null;

  ngOnInit(): void {
    this.carregarProprietarios();
    this.inicializarFormulario();
  }

  inicializarFormulario(): void {
    this.proprietarioForm = this.fb.group({
      nome: ['', Validators.required],
      cpf: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      senha: ['']
    });
  }

  carregarProprietarios(): void {
    this.proprietarioService.listarTodos().subscribe({
      next: (dados) => {
        this.proprietarios = [...dados];
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar proprietários:', err);
        this.exibirMensagem('error', 'Erro', 'Falha ao carregar produtores.');
      }
    });
  }

  abrirNovo(): void {
    this.isEdicao = false;
    this.proprietarioIdEmEdicao = null;
    this.proprietarioForm.reset();
    this.proprietarioForm.get('senha')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.proprietarioForm.get('senha')?.updateValueAndValidity();
    this.exibirDialog = true;
  }

  editarProprietario(proprietario: ProprietarioResponseDTO): void {
    this.isEdicao = true;
    this.proprietarioIdEmEdicao = proprietario.id;
    this.proprietarioForm.reset({
      nome: proprietario.nome,
      cpf: proprietario.cpf,
      email: proprietario.email,
      senha: ''
    });
    this.proprietarioForm.get('senha')?.clearValidators();
    this.proprietarioForm.get('senha')?.updateValueAndValidity();
    this.exibirDialog = true;
  }

  salvar(): void {
    if (this.proprietarioForm.invalid) return;

    const payload: ProprietarioRequestDTO = this.proprietarioForm.value;

    if (this.isEdicao && this.proprietarioIdEmEdicao) {
      this.proprietarioService.atualizar(this.proprietarioIdEmEdicao, payload).subscribe({
        next: () => {
          this.exibirMensagem('success', 'Sucesso', 'Proprietário atualizado com sucesso.');
          this.exibirDialog = false;
          this.carregarProprietarios();
        },
        error: () => this.exibirMensagem('error', 'Erro', 'Erro ao atualizar proprietário.')
      });
    } else {
      this.proprietarioService.salvar(payload).subscribe({
        next: () => {
          this.exibirMensagem('success', 'Sucesso', 'Proprietário cadastrado com sucesso.');
          this.exibirDialog = false;
          this.carregarProprietarios();
        },
        error: () => this.exibirMensagem('error', 'Erro', 'Erro ao cadastrar proprietário.')
      });
    }
  }

  deletar(id: number): void {
    this.confirmationService.confirm({
      message: 'Deseja realmente remover esse proprietário?',
      accept: () => {
        this.proprietarioService.deletar(id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Proprietário excluído com sucesso!' });
            this.carregarProprietarios();
          },
          error: (erro) => {
            console.error('Erro ao deletar proprietário:', erro);
            this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível excluir o proprietário.' });
          }
        });
      }
    })
  }

  private exibirMensagem(severity: string, summary: string, detail: string): void {
    this.messageService.add({ severity, summary, detail });
  }
}
