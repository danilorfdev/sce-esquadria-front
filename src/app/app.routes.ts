import { Routes } from '@angular/router';
import { authGuard } from './core/auth';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Entrar · SCE Esquadrias',
    loadComponent: () => import('./pages/login').then((m) => m.Login),
  },
  {
    path: 'cadastro',
    title: 'Criar conta · SCE Esquadrias',
    loadComponent: () => import('./pages/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'esqueci-senha',
    title: 'Esqueci minha senha · SCE Esquadrias',
    loadComponent: () => import('./pages/esqueci-senha').then((m) => m.EsqueciSenha),
  },
  {
    path: 'redefinir-senha',
    title: 'Nova senha · SCE Esquadrias',
    loadComponent: () => import('./pages/redefinir-senha').then((m) => m.RedefinirSenha),
  },
  {
    // Tudo aqui dentro exige login. Telas novas entram em children.
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Início · SCE Esquadrias',
        loadComponent: () => import('./pages/inicio').then((m) => m.Inicio),
      },
      {
        path: 'clientes',
        pathMatch: 'full',
        title: 'Clientes · SCE Esquadrias',
        loadComponent: () => import('./pages/clientes').then((m) => m.Clientes),
      },
      {
        path: 'clientes/:id/editar',
        title: 'Editar cliente · SCE Esquadrias',
        loadComponent: () => import('./pages/cliente-form').then((m) => m.ClienteForm),
      },
      {
        path: 'clientes/novo',
        title: 'Novo cliente · SCE Esquadrias',
        loadComponent: () => import('./pages/cliente-form').then((m) => m.ClienteForm),
      },
      {
        path: 'cadastros/materiais',
        pathMatch: 'full',
        title: 'Materiais · SCE Esquadrias',
        loadComponent: () => import('./pages/materiais').then((m) => m.Materiais),
      },
      {
        // /novo/03 ja abre o formulario em vidro/chapa.
        path: 'cadastros/materiais/novo/:grupo',
        title: 'Novo material · SCE Esquadrias',
        loadComponent: () => import('./pages/material-form').then((m) => m.MaterialForm),
      },
      {
        path: 'cadastros/materiais/novo',
        title: 'Novo material · SCE Esquadrias',
        loadComponent: () => import('./pages/material-form').then((m) => m.MaterialForm),
      },
      {
        path: 'cadastros/materiais/:id/editar',
        title: 'Editar material · SCE Esquadrias',
        loadComponent: () => import('./pages/material-form').then((m) => m.MaterialForm),
      },
      {
        path: 'cadastros/esquadrias',
        pathMatch: 'full',
        title: 'Esquadrias · SCE Esquadrias',
        loadComponent: () => import('./pages/esquadrias').then((m) => m.Esquadrias),
      },
      {
        path: 'cadastros/esquadrias/novo',
        title: 'Nova esquadria · SCE Esquadrias',
        loadComponent: () => import('./pages/esquadria-form').then((m) => m.EsquadriaForm),
      },
      {
        path: 'cadastros/esquadrias/:id/editar',
        title: 'Editar esquadria · SCE Esquadrias',
        loadComponent: () => import('./pages/esquadria-form').then((m) => m.EsquadriaForm),
      },
      {
        path: 'obras',
        pathMatch: 'full',
        title: 'Obras · SCE Esquadrias',
        loadComponent: () => import('./pages/obras').then((m) => m.Obras),
      },
      {
        path: 'obras/nova',
        title: 'Nova obra · SCE Esquadrias',
        loadComponent: () => import('./pages/obra-form').then((m) => m.ObraForm),
      },
      {
        path: 'obras/:id/relatorios',
        pathMatch: 'full',
        title: 'Relatórios da obra · SCE Esquadrias',
        loadComponent: () => import('./pages/relatorios/relatorios').then((m) => m.Relatorios),
      },
      {
        path: 'obras/:id/relatorios/:tipo',
        title: 'Relatório · SCE Esquadrias',
        loadComponent: () => import('./pages/relatorios/relatorio').then((m) => m.Relatorio),
      },
      {
        path: 'obras/:id/calculo',
        title: 'Cálculo da obra · SCE Esquadrias',
        loadComponent: () => import('./pages/obra-calculo').then((m) => m.ObraCalculo),
      },
      {
        path: 'obras/:id',
        title: 'Obra · SCE Esquadrias',
        loadComponent: () => import('./pages/obra-form').then((m) => m.ObraForm),
      },
      {
        path: 'sistema/parametros',
        title: 'Parâmetros · SCE Esquadrias',
        loadComponent: () => import('./pages/parametros').then((m) => m.ParametrosPage),
      },
      {
        path: 'cadastros/cores',
        title: 'Cores · SCE Esquadrias',
        loadComponent: () => import('./pages/cores').then((m) => m.Cores),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
