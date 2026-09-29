import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-gerenciar-setores',
  imports: [],
  templateUrl: './gerenciar-setores.component.html',
  styleUrl: './gerenciar-setores.component.css',
})
export class GerenciarSetoresComponent {
  @Input() propriedadeId!: number;
}
