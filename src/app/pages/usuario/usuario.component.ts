import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

// PrimeNG
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { InputMaskModule } from 'primeng/inputmask';

// Models e Services
import { Usuario } from '../../models/usuario.model';
import { UserRole } from '../../models/enums/userRole.enum';
import { UsuarioService } from '../../service/usuario.service';

@Component({
  selector: 'app-usuario',
  standalone: true,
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
    InputMaskModule,
  ],
  providers: [MessageService],
  templateUrl: './usuario.component.html'
})
export class UsuarioComponent implements OnInit {
  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private messageService = inject(MessageService);
  private cdr = inject(ChangeDetectorRef);

  usuarios: Usuario[] = [];
  usuarioForm!: FormGroup;
  exibirDialog: boolean = false;
  isEdicao: boolean = false;
  usuarioEdicaoId?: number;
  userRole = UserRole;

  opcoesRoles = [
    { label: 'Administrador', value: UserRole.ADMIN },
    { label: 'Técnico', value: UserRole.TECNICO },
    { label: 'Produtor', value: UserRole.PRODUTOR }
  ];

  ngOnInit(): void {
    this.iniciarFormulario();
    this.carregarUsuarios();
  }

  private iniciarFormulario(): void {
    this.usuarioForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(6)]],
      role: [UserRole.TECNICO, Validators.required],
      proprietario: this.fb.group({
        nome: [''],
        cpf: ['']
      })
    });

    this.usuarioForm.get('role')?.valueChanges.subscribe((roleSelecionada: UserRole) => {
      this.atualizarValidacaoProprietario(roleSelecionada);
    });
  }

  private atualizarValidacaoProprietario(role: UserRole): void {
    const proprietarioGroup = this.usuarioForm.get('proprietario');
    const nomeControl = proprietarioGroup?.get('nome');
    const cpfControl = proprietarioGroup?.get('cpf');

    if (role === UserRole.PRODUTOR) {
      nomeControl?.setValidators([Validators.required]);
      cpfControl?.setValidators([Validators.required]);
    } else {
      nomeControl?.clearValidators();
      cpfControl?.clearValidators();
      proprietarioGroup?.reset();
    }

    nomeControl?.updateValueAndValidity();
    cpfControl?.updateValueAndValidity();
  }

  carregarUsuarios(): void {
    this.usuarioService.listarTodos().subscribe({
      next: (dados) => {
        this.usuarios = [...dados];
        this.cdr.detectChanges();
      },
      error: () => this.mostrarToast('error', 'Erro', 'Falha ao carregar lista de usuários.')
    });
  }

  abrirNovo(): void {
    this.isEdicao = false;
    this.usuarioEdicaoId = undefined;
    this.usuarioForm.reset({ role: UserRole.TECNICO });
    
    this.usuarioForm.get('senha')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.usuarioForm.get('senha')?.updateValueAndValidity();

    this.exibirDialog = true;
  }

  editarUsuario(usuario: Usuario): void {
    this.isEdicao = true;
    this.usuarioEdicaoId = usuario.id;

    this.usuarioForm.get('senha')?.clearValidators();
    this.usuarioForm.get('senha')?.updateValueAndValidity();

    this.usuarioForm.patchValue({
      email: usuario.email,
      senha: '',
      role: usuario.role,
      proprietario: {
        nome: usuario.proprietario?.nome || '',
        cpf: usuario.proprietario?.cpf || ''
      }
    });

    this.exibirDialog = true;
  }

  salvar(): void {
    if (this.usuarioForm.invalid) return;

    const formValue = this.usuarioForm.value;
    const payload: Usuario = {
      email: formValue.email,
      role: formValue.role,
      ...(formValue.senha ? { senha: formValue.senha } : {}),
      proprietario: formValue.role === UserRole.PRODUTOR ? formValue.proprietario : null
    };

    if (this.isEdicao && this.usuarioEdicaoId) {
      this.usuarioService.atualizar(this.usuarioEdicaoId, payload).subscribe({
        next: () => {
          this.mostrarToast('success', 'Sucesso', 'Usuário atualizado com sucesso.');
          this.exibirDialog = false;
          this.carregarUsuarios();
        },
        error: () => this.mostrarToast('error', 'Erro', 'Erro ao atualizar usuário.')
      });
    } else {
      this.usuarioService.salvar(payload).subscribe({
        next: () => {
          this.mostrarToast('success', 'Sucesso', 'Usuário criado com sucesso.');
          this.exibirDialog = false;
          this.carregarUsuarios();
        },
        error: () => this.mostrarToast('error', 'Erro', 'Erro ao salvar usuário.')
      });
    }
  }

  deletar(id?: number): void {
    if (!id) return;
    
    this.usuarioService.deletar(id).subscribe({
      next: () => {
        this.mostrarToast('success', 'Sucesso', 'Usuário removido.');
        this.carregarUsuarios();
      },
      error: () => this.mostrarToast('error', 'Erro', 'Erro ao remover usuário.')
    });
  }

  private mostrarToast(severity: string, summary: string, detail: string): void {
    this.messageService.add({ severity, summary, detail });
  }
}