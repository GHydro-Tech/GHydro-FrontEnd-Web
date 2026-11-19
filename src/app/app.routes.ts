import { Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { SensoresComponent } from './pages/sensores/sensores.component';
import { PropriedadesComponent } from './pages/propriedades/propriedades.component';
import { PropriedadeDetalhesComponent } from './pages/propriedades/propriedade-detalhes/propriedade-detalhes.component';
import { ProprietariosComponent } from './pages/proprietarios/proprietarios.component';
import { FuncionarioComponent } from './pages/funcionarios/funcionario.component';
import { TipoSoloComponent } from './pages/tipo-solo/tipo-solo.component';
import { GerenciarSensores } from './pages/sensores/gerenciar-sensores/gerenciar-sensores';
import { DetalhesSensor } from './pages/sensores/detalhes-sensor/detalhes-sensor';
import { CulturaComponent } from './pages/cultura/cultura.component';
import { DispositivosIrrigacao } from './pages/setores/dispositivos-irrigacao/dispositivos-irrigacao';
import { RecomendacoesComponent } from './pages/recomendacoes/recomendacoes';
import { RecomendacaoDetalhes } from './pages/recomendacoes/recomendacao-detalhes/recomendacao-detalhes';


export const routes: Routes = [
  { path: 'login', component: LoginComponent },

  {
    path: 'admin',
    component: LayoutComponent,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'funcionarios', component: FuncionarioComponent},
      { path: 'proprietarios', component: ProprietariosComponent},
      { path: 'sensores', component: SensoresComponent },
      { path: 'culturas', component: CulturaComponent },
      { path: 'tipo-solo', component: TipoSoloComponent},
      { path: 'propriedades', component: PropriedadesComponent },
      { path: 'propriedades/detalhes/:id', component: PropriedadeDetalhesComponent },
      { path: 'setores/:setorId/sensores', component: GerenciarSensores },
      { path: 'sensores/:id/detalhes',component: DetalhesSensor},
      { path: 'setores/:id/dispositivos', component: DispositivosIrrigacao},
      { path: 'recomendacoes',component: RecomendacoesComponent},
      { path: 'recomendacoes/setor/:id', component: RecomendacaoDetalhes},

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ]
  },

  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];
