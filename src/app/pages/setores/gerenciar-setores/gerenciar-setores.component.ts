import { Component, Input, OnInit, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SetorService } from '../../../service/setor.service';
import { PlantioService } from '../../../service/plantio.service';
import { CulturaService } from '../../../service/cultura.service';
import { TipoSoloService } from '../../../service/tipo-solo.service';


// Imports do PrimeNG
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';

@Component({
  selector: 'app-gerenciar-setores',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    ButtonModule,
    TagModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    DatePickerModule
  ],
  templateUrl: './gerenciar-setores.component.html',
  styleUrls: ['./gerenciar-setores.component.css']
})
export class GerenciarSetoresComponent implements OnInit, OnChanges {

  @Input() propriedadeId!: number;

  mostrarModalSetor: boolean = false;
  novoSetor: any = {};
  setores: any[] = [];
  culturasDisponiveis: any[] = [];
  solosDisponiveis: any[] = [];


  constructor(
    private setorService: SetorService,
    private plantioService: PlantioService,
    private cdr: ChangeDetectorRef,
    private culturaService: CulturaService,
    private tipoSoloService: TipoSoloService
    ) { }

  ngOnInit(): void {
    this.carregarSetores();
    this.carregarCulturas();
    this.carregarSolos();
    }

  // NOVO MÉTODO: Escuta quando o ID chega do componente Pai
    ngOnChanges(changes: SimpleChanges): void {
      // Se a propriedadeId mudou e agora tem um valor válido...
      if (changes['propriedadeId'] && changes['propriedadeId'].currentValue) {
        console.log('Opa! O ID da propriedade chegou:', this.propriedadeId);
        this.carregarSetores(); // Faz a busca agora que temos o ID correto!
      }
    }

  abrirModalNovoSetor() {
    this.novoSetor = {};
    this.mostrarModalSetor = true;
  }

  carregarCulturas() {
      this.culturaService.listarTodos().subscribe({
        next: (dados: any[]) => {
          this.culturasDisponiveis = dados;
          // O Angular deteta a mudança e preenche o p-select automaticamente!
        },
        error: (err: any) => {
          console.error('Erro ao buscar culturas do banco', err);
        }
      });
    }

  carregarSetores() {
      if (!this.propriedadeId) return; // Trava de segurança silenciosa

      this.setorService.listarTodos().subscribe({
        next: (dados: any[]) => {

          // Filtra silenciosamente (sem imprimir no console)
          const setoresFiltrados = dados.filter(s => {
            const idFazenda = s.propriedade?.id || s.propriedadeId;
            return idFazenda == this.propriedadeId;
          });

          // Monta os cards
          this.setores = setoresFiltrados.map(setor => ({
            ...setor,
            tipoSoloDescricao: setor.tipoSolo?.descricao || 'Solo não definido',
            culturaAtual: setor.plantios && setor.plantios.length > 0
                          ? setor.plantios[0].cultura?.nomePopular
                          : 'Nenhuma cultura',
            totalSensores: 0,
            sensoresOffline: 0
          }));

          // A MÁGICA ACONTECE AQUI: Obriga o Angular a desenhar os cards na tela!
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          console.error('Erro ao buscar setores', err);
        }
      });
    }

    // 4. O método que busca os solos no banco
      carregarSolos() {
        this.tipoSoloService.listarTodos().subscribe({
          next: (dados: any[]) => {
            this.solosDisponiveis = dados;
          },
          error: (err: any) => {
            console.error('Erro ao buscar tipos de solo do banco', err);
          }
        });
      }

  salvarSetor() {
      // 1. Monta o objeto do Setor
      const payloadSetor = {
        nome: this.novoSetor.nome,
        propriedade: { id: this.propriedadeId },
        tipoSolo: { id: this.novoSetor.tipoSolo.id },
        poligonoGeografico: this.novoSetor.poligono
      };

      // 2. Salva o Setor
      this.setorService.salvar(payloadSetor).subscribe({
        next: (setorSalvo: any) => {

          // Formata a data (de Objeto JavaScript para 'YYYY-MM-DD')
          const dataFormatada = this.novoSetor.dataPlantio.toISOString().split('T')[0];

          // Monta o objeto do Plantio
          // (Coloquei "as any" para evitar conflito com a tipagem estrita do seu Model por enquanto)
          const payloadPlantio: any = {
            cultura: { id: this.novoSetor.cultura.id },
            setor: { id: setorSalvo.id },
            dataPlantio: dataFormatada,
            statusPlantio: 'EM_ANDAMENTO'
          };

          // 3. Salva o Plantio usando o seu PlantioService
          this.plantioService.salvar(payloadPlantio).subscribe({
            next: () => {
              alert('Setor e Cultura registados com sucesso!');
              this.mostrarModalSetor = false;
              this.carregarSetores();
            },
            error: (errPlantio: any) => {
              console.error('Erro ao salvar plantio', errPlantio);
              alert('Setor criado, mas ocorreu um erro ao registar a cultura inicial.');
            }
          });

        },
        error: (errSetor: any) => {
          console.error('Erro ao salvar setor', errSetor);
          alert('Erro ao criar o Setor. Verifique o console.');
        }
      });
    }

  acessarDetalhesSetor(setor: any) {
    console.log('A ir para a tela de detalhes do setor:', setor);
  }
}
