
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { Popover } from 'primeng/popover';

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
    TooltipModule,
    Popover
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent implements OnInit {

  private authService = inject(AuthService);

  nomeCompleto: string = '';
  primeiroNome: string = '';
  inicialNome: string = '';
  roleUsuario: string = '';


  menuItems = [
    {
      label: 'Funcionários',
      icon: 'pi pi-users',
      route: 'funcionarios'
    },
    {
      label: 'Proprietários',
      icon: 'pi pi-id-card',
      route: 'proprietarios'
    },
    {
      label: 'Sensores',
      icon: 'pi pi-wifi',
      route: 'sensores'
    },
    {
      label: 'Culturas',
      icon: 'pi pi-sun',
      route: 'culturas'
    },
    {
      label: 'Tipos de Solo',
      icon: 'pi pi-box',
      route: 'tipo-solo'
    },
    {
      label: 'Propriedades',
      icon: 'pi pi-map-marker',
      route: 'propriedades'
    }
  ];


  ngOnInit(): void {
    this.carregarDadosUsuario();
  }

  carregarDadosUsuario(): void {

    this.nomeCompleto =
      this.authService.getNomeUsuarioLogado();

    this.roleUsuario =
      this.authService.getRoleFormatada();

    if (this.nomeCompleto &&
        this.nomeCompleto !== 'Usuário') {

      this.primeiroNome =
        this.nomeCompleto.trim().split(' ')[0];

      this.inicialNome =
        this.primeiroNome.charAt(0).toUpperCase();

    } else {
      this.primeiroNome = 'Usuário';
      this.inicialNome = 'U';
    }
  }

  sair(): void {
    this.authService.logout();
  }
}
