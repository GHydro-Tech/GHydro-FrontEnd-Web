import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { FuncionarioRequestDTO, FuncionarioResponseDTO } from '../../models/funcionario.model';
import { UserRole } from '../../models/enums/userRole.enum';
import { FuncionarioService } from '../../service/funcionario.service';
import { PopoverModule } from 'primeng/popover';  
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-funcionario.component',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    PasswordModule,
    SelectModule,
    ToastModule,
    PopoverModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './funcionario.component.html',
  styleUrl: './funcionario.component.css',
})
export class FuncionarioComponent implements OnInit {
  private fb = inject(FormBuilder);
  private funcionarioService = inject(FuncionarioService);
  private messageService = inject(MessageService);
  private cdr = inject(ChangeDetectorRef);
  private confirmationService = inject(ConfirmationService);

  funcionarios: FuncionarioResponseDTO[] = [];
  funcionarioForm!: FormGroup;

  exibirDialog = false;
  isEdicao = false;
  funcionarioIdEmEdicao: number | null = null;
  userRole = UserRole;

  opcoesRoles = [
    { label: 'Administrador', value: UserRole.ADMIN },
    { label: 'Técnico', value: UserRole.TECNICO }
  ];

  ngOnInit(): void {
    this.carregarFuncionarios();
    this.inicializarFormulario();
  }

  inicializarFormulario(): void {
    this.funcionarioForm = this.fb.group({
      nomeFuncionario: ['', Validators.required],
      cpfFuncionario: ['', Validators.required],
      telefoneFuncionario: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      senha: [''],
      role: [UserRole.TECNICO, Validators.required]
    });
  }

  carregarFuncionarios(): void {
    this.funcionarioService.listarTodos().subscribe({
      next: (dados) => {
        this.funcionarios = [...dados];
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar funcionários:', err);
        this.exibirMensagem('error', 'Erro', 'Falha ao carregar funcionários.');
      }
    });
  }

  abrirNovo(): void {
    this.isEdicao = false;
    this.funcionarioIdEmEdicao = null;
    this.funcionarioForm.reset({ role: UserRole.TECNICO });
    this.funcionarioForm.get('senha')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.funcionarioForm.get('senha')?.updateValueAndValidity();
    this.exibirDialog = true;
  }

  editarFuncionario(funcionario: FuncionarioResponseDTO): void {
    this.isEdicao = true;
    this.funcionarioIdEmEdicao = funcionario.id;
    this.funcionarioForm.reset({
      nomeFuncionario: funcionario.nomeFuncionario,
      cpfFuncionario: funcionario.cpfFuncionario,
      telefoneFuncionario: funcionario.telefoneFuncionario,
      email: funcionario.email,
      role: funcionario.role,
      senha: ''
    });
    // Na edição a senha é opcional
    this.funcionarioForm.get('senha')?.clearValidators();
    this.funcionarioForm.get('senha')?.updateValueAndValidity();
    this.exibirDialog = true;
  }

  salvar(): void {
    if (this.funcionarioForm.invalid) return;

    const payload: FuncionarioRequestDTO = this.funcionarioForm.value;

    if (this.isEdicao && this.funcionarioIdEmEdicao) {
      this.funcionarioService.atualizar(this.funcionarioIdEmEdicao, payload).subscribe({
        next: () => {
          this.exibirMensagem('success', 'Sucesso', 'Funcionário atualizado com sucesso.');
          this.exibirDialog = false;
          this.carregarFuncionarios();
        },
        error: () => this.exibirMensagem('error', 'Erro', 'Erro ao atualizar funcionário.')
      });
    } else {
      this.funcionarioService.salvar(payload).subscribe({
        next: () => {
          this.exibirMensagem('success', 'Sucesso', 'Funcionário cadastrado com sucesso.');
          this.exibirDialog = false;
          this.carregarFuncionarios();
        },
        error: () => this.exibirMensagem('error', 'Erro', 'Erro ao cadastrar funcionário.')
      });
    }
  }

  deletar(id: number): void {
    this.confirmationService.confirm({
      message: 'Deseja realmente remover esse funcionário?',
      accept: () => {
        this.funcionarioService.deletar(id).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Funcionário excluída com sucesso!' });
            this.carregarFuncionarios();
          },
          error: (erro) => {
            console.error('Erro ao deletar funcionário:', erro);
            this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Não foi possível excluir o funcionário.' });
          }
        });
      }
    })
  }

  private exibirMensagem(severity: string, summary: string, detail: string): void {
    this.messageService.add({ severity, summary, detail });
  }
}
