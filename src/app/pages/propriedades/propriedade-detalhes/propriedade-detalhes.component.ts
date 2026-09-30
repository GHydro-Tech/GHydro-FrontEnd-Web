import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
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
import { ClimaService } from '../../../service/clima.service';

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
export class PropriedadeDetalhesComponent implements OnInit, OnDestroy {

  propriedadeId!: number;
  propriedade: any;
  custos: any;
  estacao: any;
  carregando: boolean = true;
  climaAtual: any = null; // Vai guardar os dados da API de clima
  chanceChuva: number = 0; // Nova variável
  dataHoraAtual: string = ''; // Nova variável
  // NOVO: Temporizadores
  temporizadorRelogio: any;
  temporizadorClima: any;

  // ... (outros serviços que já estão aí)
  private climaService = inject(ClimaService);

  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private propriedadeService = inject(PropriedadeService);
  private configuracaoCustoService = inject(ConfiguracaoCustoService);
  private estacaoService = inject(EstacaoMeteorologicaService);
  private cdr = inject(ChangeDetectorRef); // <-- Injeção adicionada aqui


  ngOnDestroy() {
      if (this.temporizadorRelogio) clearInterval(this.temporizadorRelogio);
      if (this.temporizadorClima) clearInterval(this.temporizadorClima);
    }

  // 2. Atualiza apenas o texto da hora na tela
    atualizarRelogio() {
      const agora = new Date();
      const dia = agora.toLocaleDateString('pt-BR', { weekday: 'long' });
      const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      this.dataHoraAtual = `${dia}, ${hora}`;
      this.cdr.detectChanges();
    }

  // 3. Faz a requisição na API da Open-Meteo
    buscarClimaNaApi() {
      this.climaService.obterClimaAtual(Number(this.estacao.latitude), Number(this.estacao.longitude)).subscribe({
        next: (clima: any) => {
          this.climaAtual = clima.current;
          if (clima.daily && clima.daily.precipitation_probability_max) {
            this.chanceChuva = clima.daily.precipitation_probability_max[0];
          }
          this.atualizarRelogio(); // Sincroniza a hora assim que os dados chegam
        },
        error: (erroClima) => console.error('Erro ao buscar clima:', erroClima)
      });
    }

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
          next: (dados: any) => setTimeout(() => {
            this.estacao = dados;
            this.cdr.detectChanges();

            // NOVO: Se a estação tem latitude e longitude, ativa o tempo real!
            if (this.estacao && this.estacao.latitude && this.estacao.longitude) {

              // 1. Busca imediatamente a primeira vez
              this.buscarClimaNaApi();

              // 2. Aciona o relógio para rodar a cada 1 minuto (60.000 milissegundos)
              this.temporizadorRelogio = setInterval(() => {
                this.atualizarRelogio();
              }, 60000);

              // 3. Aciona a API do clima para rodar a cada 15 minutos (900.000 milissegundos)
              this.temporizadorClima = setInterval(() => {
                this.buscarClimaNaApi();
              }, 900000);
            }

          }, 0),
          error: () => setTimeout(() => { this.estacao = null; this.cdr.detectChanges(); }, 0)
        });
    }

  voltar() {
    this.router.navigate(['/admin/propriedades']);
  }
}
