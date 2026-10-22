import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

// PrimeNG Imports
import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';

import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ButtonModule,
    AvatarModule,
    TooltipModule
  ],
  templateUrl: './layout.component.html'
})
export class LayoutComponent implements OnInit {
  private authService = inject(AuthService);

  nomeCompleto: string = '';
  primeiroNome: string = '';
  inicialNome: string = '';

  menuItems = [
    { label: 'Visão Geral', icon: 'pi pi-home', route: 'dashboard' },
    { label: 'Funcionários', icon: 'pi pi-users', route: 'funcionarios' },
    { label: 'Proprietários', icon: 'pi pi-user', route: 'proprietarios' },
    { label: 'Sensores', icon: 'pi pi-wifi', route: 'sensores' },
    { label: 'Tipos de Solo', icon: 'pi pi-globe', route: 'tipo-solo' },
    { label: 'Propriedades', icon: 'pi pi-book', route: 'propriedades' }
  ];

  ngOnInit(): void {
    this.carregarDadosUsuario();
  }

  carregarDadosUsuario(): void {
    this.nomeCompleto = this.authService.getNomeUsuarioLogado();

    if (this.nomeCompleto) {
      // Pega a primeira palavra do nome
      this.primeiroNome = this.nomeCompleto.split(' ')[0];
      
      // Pega a primeira letra da palavra em maiúsculo
      this.inicialNome = this.primeiroNome.charAt(0).toUpperCase();
    } else {
      this.primeiroNome = 'Usuário';
      this.inicialNome = 'U';
    }
  }

  sair(): void {
    this.authService.logout();
  }
}