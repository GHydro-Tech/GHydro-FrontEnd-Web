import { Component, Input, OnInit, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SetorService } from '../../../service/setor.service';
import { PlantioService } from '../../../service/plantio.service';
import { CulturaService } from '../../../service/cultura.service';
import { TipoSoloService } from '../../../service/tipo-solo.service';
import { Router } from '@angular/router';
import { SensorService } from '../../../service/sensor.service';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';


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
  modoEdicao: boolean = false;



  constructor(
  private setorService: SetorService,
  private plantioService: PlantioService,
  private cdr: ChangeDetectorRef,
  private culturaService: CulturaService,
  private tipoSoloService: TipoSoloService,
  private router: Router,
  private sensorService: SensorService,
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
      this.modoEdicao = false;
      this.novoSetor = { nome: '', poligono: '', tipoSolo: null, cultura: null, dataPlantio: null, dataColheita: null };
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


carregarSetores(): void {
  if (!this.propriedadeId) return;

  this.setorService.listarTodos().subscribe({
    next: (dados: any[]) => {

      // Filtra os setores pertencentes à propriedade
      const setoresFiltrados = dados.filter(setor => {
        const idFazenda =
          setor.propriedade?.id || setor.propriedadeId;

        return idFazenda == this.propriedadeId;
      });

      // Inicializa os cards
      this.setores = setoresFiltrados.map(setor => ({
        ...setor,

        tipoSoloDescricao:
          setor.tipoSolo?.descricao || 'Solo não definido',

        culturaAtual:
          setor.plantios && setor.plantios.length > 0
            ? setor.plantios[0].cultura?.nomePopular
            : 'Nenhuma cultura',

        totalSensores: 0,
        sensoresAtivos: 0,
        sensoresInativos: 0,
        sensoresManutencao: 0,

        carregandoSensores: true,
        erroSensores: false
      }));

      this.cdr.detectChanges();

      if (this.setores.length === 0) return;

      // Busca os sensores de todos os setores
      const requisicoes = this.setores.map(setor =>
        this.sensorService.listarPorSetor(setor.id).pipe(

          map(sensores => ({
            setorId: setor.id,
            sensores,
            erro: false
          })),

          catchError(erro => {
            console.error(
              `Erro ao carregar sensores do setor ${setor.id}`,
              erro
            );

            return of({
              setorId: setor.id,
              sensores: [],
              erro: true
            });
          })
        )
      );

      forkJoin(requisicoes).subscribe({
        next: resultados => {

          this.setores = this.setores.map(setor => {

            const resultado = resultados.find(
              r => r.setorId === setor.id
            );

            if (!resultado) return setor;

            const sensores = resultado.sensores;

            return {
              ...setor,

              totalSensores: sensores.length,

              sensoresAtivos: sensores.filter(
                sensor => sensor.status === 'ATIVO'
              ).length,

              sensoresInativos: sensores.filter(
                sensor => sensor.status === 'INATIVO'
              ).length,

              sensoresManutencao: sensores.filter(
                sensor => sensor.status === 'MANUTENCAO'
              ).length,

              carregandoSensores: false,
              erroSensores: resultado.erro
            };
          });

          this.cdr.detectChanges();
        }
      });
    },

    error: err => {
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


salvarSetor(): void {
  const payloadSetor = {
    id: this.novoSetor.id,
    nome: this.novoSetor.nome,
    propriedade: { id: this.propriedadeId },
    tipoSolo: this.novoSetor.tipoSolo
      ? { id: this.novoSetor.tipoSolo.id }
      : null,
    poligonoGeografico:
      this.novoSetor.poligono || this.novoSetor.poligonoGeografico
  };

  const requisicao = this.modoEdicao
    ? this.setorService.atualizar(this.novoSetor.id, payloadSetor)
    : this.setorService.salvar(payloadSetor);

  requisicao.subscribe({
    next: (setorSalvo: any) => {

      // EDIÇÃO
      if (this.modoEdicao) {
        this.mostrarModalSetor = false;
        this.carregarSetores();
        alert('Setor atualizado com sucesso!');
        return;
      }

      // CADASTRO COM CULTURA
      if (this.novoSetor.cultura?.id) {

        const dataPlantioFormatada = this.novoSetor.dataPlantio
          ? this.novoSetor.dataPlantio.toISOString().split('T')[0]
          : null;

        const dataColheitaFormatada = this.novoSetor.dataColheita
          ? this.novoSetor.dataColheita.toISOString().split('T')[0]
          : null;

        const payloadPlantio: any = {
          cultura_id: this.novoSetor.cultura.id,
          setor_id: setorSalvo.id,
          cultura: { id: this.novoSetor.cultura.id },
          setor: { id: setorSalvo.id },
          dataPlantio: dataPlantioFormatada,
          dataColheitaEstimada: dataColheitaFormatada,
          statusPlantio: 'EM_ANDAMENTO'
        };

        this.plantioService.salvar(payloadPlantio).subscribe({
          next: () => {
            this.mostrarModalSetor = false;
            this.carregarSetores();
            alert('Setor e cultura registrados com sucesso!');
          },

          error: (errPlantio: any) => {
            console.error('Erro ao salvar plantio', errPlantio);
            this.mostrarModalSetor = false;
            this.carregarSetores();
            alert('Setor criado, mas ocorreu um erro ao registrar a cultura.');
          }
        });

      } else {

        // CADASTRO SEM CULTURA
        this.mostrarModalSetor = false;
        this.carregarSetores();
        alert('Setor criado com sucesso (área em descanso)!');

      }
    },

    error: (errSetor: any) => {
      console.error('Erro ao salvar setor', errSetor);
      alert('Erro ao salvar o setor. Verifique o console.');
    }
  });
}


  abrirModalEdicaoSetor(setor: any) {
      this.modoEdicao = true;
      this.novoSetor = {
        id: setor.id, // O ID é a chave para o Java saber que é um UPDATE (PUT)
        nome: setor.nome,
        poligono: setor.poligonoGeografico,
        tipoSolo: this.solosDisponiveis.find(s => s.id === setor.tipoSolo?.id)
      };
      this.mostrarModalSetor = true;
    }

  excluirSetor(setor: any) {
      // 1. Pede confirmação na tela
      const confirmacao = confirm(`Tem certeza que deseja excluir o setor "${setor.nome}"?`);

      // 2. Se o usuário clicar em "OK", dispara a exclusão
      if (confirmacao) {
        this.setorService.deletar(setor.id).subscribe({
          next: () => {
            alert('Setor excluído com sucesso!');
            this.carregarSetores(); // Atualiza a tela automaticamente removendo o card
          },
          error: (err: any) => {
            console.error('Erro ao excluir setor:', err);
            // Aviso amigável caso o banco bloqueie a exclusão por ter plantios/sensores vinculados
            alert('Não foi possível excluir o setor. Verifique se existem plantios ou sensores vinculados a ele.');
          }
        });
      }
    }




acessarDetalhesSetor(setor: any): void {
  if (!setor?.id) {
    console.error('Setor sem ID válido');
    return;
  }

  // Guarda a URL atual da propriedade
  const urlOrigem = this.router.url;

  this.router.navigate(
    ['/admin/setores', setor.id, 'sensores'],
    {
      state: {
        urlOrigem: urlOrigem
      }
    }
  );
}



}
