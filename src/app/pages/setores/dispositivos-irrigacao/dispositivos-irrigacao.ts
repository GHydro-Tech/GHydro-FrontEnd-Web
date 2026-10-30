
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';

@Component({
  selector: 'app-dispositivos-irrigacao',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    CardModule
  ],
  templateUrl: './dispositivos-irrigacao.html',
  styleUrl: './dispositivos-irrigacao.css'
})
export class DispositivosIrrigacao implements OnInit {

  setorId: number | null = null;
  nomeSetor = '';
  urlOrigem = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (Number.isInteger(id) && id > 0) {
      this.setorId = id;
    }

    const estado = history.state;

    this.nomeSetor = estado?.setorNome || '';
    this.urlOrigem = estado?.urlOrigem || '';
  }

  voltar(): void {
    if (this.urlOrigem.startsWith('/admin/')) {
      this.router.navigateByUrl(this.urlOrigem);
    } else {
      this.router.navigate(['/admin']);
    }
  }

}
