import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router'; // Necessário para navegar entre páginas
import { CardModule } from 'primeng/card'; // Adicionado para os quadros
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-propriedades',
  standalone: true,
  // Adicione o CardModule e remova o TableModule se for usar apenas os quadros
  imports: [CommonModule, CardModule, ButtonModule, TagModule, TooltipModule],
  templateUrl: './propriedades.component.html',
  styleUrls: ['./propriedades.component.css']
})
export class PropriedadesComponent {

  propriedades = [
    { id: 1, nome: 'Fazenda Santa Cruz', localizacao: 'Goiânia, GO', hectares: 150, status: 'Ideal' },
    { id: 2, nome: 'Sítio Pôr do Sol', localizacao: 'Rio Verde, GO', hectares: 80, status: 'Seco' },
    { id: 3, nome: 'Fazenda Esperança', localizacao: 'Jataí, GO', hectares: 320, status: 'Ideal' }
  ];

  constructor(private router: Router) {}

  abrirDetalhes(id: number) {
    // Roteamento para a página de detalhes usando o ID
    this.router.navigate(['/admin/propriedades/detalhes', id]);
  }

  // Define a cor da etiqueta consoante o estado da humidade/solo
  getSeverity(status: string): 'success' | 'secondary' | 'info' | 'warning' | 'danger' | 'contrast' {
    switch (status.toLowerCase()) {
      case 'ideal':
        return 'success'; // Verde
      case 'seco':
        return 'warning'; // Amarelo/Laranja
      default:
        return 'info';    // Azul
    }
  }
}
