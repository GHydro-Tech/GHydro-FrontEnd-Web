import { Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';
import { LoginComponent } from './pages/login/login.component.js';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { SensoresComponent } from './pages/sensores/sensores.component';
import { PropriedadesComponent } from './pages/propriedades/propriedades.component';
import { PropriedadeDetalhesComponent } from './pages/propriedades/propriedade-detalhes/propriedade-detalhes.component';
import { ProprietariosComponent } from './pages/proprietarios/proprietarios.component';
import { UsuarioComponent } from './pages/usuario/usuario.component.js';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },

  {
    path: 'admin',
    component: LayoutComponent,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'sensores', component: SensoresComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'propriedades', component: PropriedadesComponent },
      {path: 'proprietarios', component: ProprietariosComponent},
      {path: 'usuario', component: UsuarioComponent},
      { path: 'propriedades', component: PropriedadesComponent },
      { path: 'propriedades/detalhes/:id', component: PropriedadeDetalhesComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];
