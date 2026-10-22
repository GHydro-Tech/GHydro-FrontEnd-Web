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


export const routes: Routes = [
  { path: 'login', component: LoginComponent },

  {
    path: 'admin',
    component: LayoutComponent,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'sensores', component: SensoresComponent },
      {path: 'funcionarios', component: FuncionarioComponent},
      {path: 'tipo-solo', component: TipoSoloComponent},
      {path: 'proprietarios', component: ProprietariosComponent},
      { path: 'propriedades', component: PropriedadesComponent },
      { path: 'propriedades/detalhes/:id', component: PropriedadeDetalhesComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'setores/:setorId/sensores', component: GerenciarSensores },
      {path: 'sensores/:id/detalhes',component: DetalhesSensor},

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ]
  },

  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];
