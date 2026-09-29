import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TabsModule } from 'primeng/tabs';
import { ChipModule } from 'primeng/chip';

// Componente Filha (Aba 2 - Setores)
import { GerenciarSetoresComponent } from '../gerenciar-setores/gerenciar-setores.component';

// Serviços (Caminhos ajustados com 3 níveis para voltar à raiz do app)
import { PropriedadeService } from '../../../service/propriedade.service';
import { ConfiguracaoCustoService } from '../../../service/configuracao-custo.service';
import { EstacaoMeteorologicaService } from '../../../service/estacao-meteorologica.service';

@Component({
  selector: 'app-propriedade-detalhes',
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    TagModule,
    TabsModule,
    ChipModule,
    GerenciarSetoresComponent
  ],
  templateUrl: './propriedade-detalhes.component.html',
  styleUrl: './propriedade-detalhes.component.css'
})
export class PropriedadeDetalhesComponent implements OnInit {

  propriedadeId!: number;
  propriedade: any;
  custos: any;
  estacao: any;
  carregando: boolean = true;

  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private propriedadeService = inject(PropriedadeService);
  private configuracaoCustoService = inject(ConfiguracaoCustoService);
  private estacaoService = inject(EstacaoMeteorologicaService);
  private cdr = inject(ChangeDetectorRef); // <-- Injeção adicionada aqui

  ngOnInit(): void {
    // Captura o ID da propriedade clicada que vem na URL
    const idParam = this.route.snapshot.paramMap.get('id');

    if (idParam) {
      this.propriedadeId = Number(idParam);
      this.carregarTudo();
    } else {
      console.error('Nenhum ID de propriedade fornecido na URL.');
      this.voltar();
    }
  }

  carregarTudo() {
      this.carregando = true;

      this.propriedadeService.buscarPorId(this.propriedadeId).subscribe({
        next: (dados: any) => {
          // O setTimeout garante que o Angular aplique os dados no ecrã imediatamente
          setTimeout(() => {
            this.propriedade = dados;
            this.carregando = false;
            this.cdr.detectChanges();
          }, 0);
        },
        error: (erro: any) => console.error('Erro ao buscar propriedade:', erro)
      });

      this.configuracaoCustoService.buscarPorPropriedade(this.propriedadeId).subscribe({
        next: (dados: any) => setTimeout(() => { this.custos = dados; this.cdr.detectChanges(); }, 0),
        error: () => setTimeout(() => { this.custos = null; this.cdr.detectChanges(); }, 0)
      });

      this.estacaoService.buscarPorPropriedade(this.propriedadeId).subscribe({
        next: (dados: any) => setTimeout(() => { this.estacao = dados; this.cdr.detectChanges(); }, 0),
        error: () => setTimeout(() => { this.estacao = null; this.cdr.detectChanges(); }, 0)
      });
    }

  voltar() {
    this.router.navigate(['/admin/propriedades']);
  }
}
