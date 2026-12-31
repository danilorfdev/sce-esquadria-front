import { Routes } from '@angular/router';
import { alteracoesGuard } from './core/alteracoes';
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
    // Tudo aqui dentro exige login. Telas novas entram em children, com
    // data.trilha (barra do topo) e, se editam registro, canDeactivate: [alteracoesGuard].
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
        path: 'dashboard',
        title: 'Dashboard · SCE Esquadrias',
        data: { trilha: [{ rotulo: 'Dashboard' }] },
        loadComponent: () => import('./pages/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'clientes',
        pathMatch: 'full',
        title: 'Clientes · SCE Esquadrias',
        data: { trilha: [{ rotulo: 'Clientes', rota: '/clientes' }] },
        loadComponent: () => import('./pages/clientes').then((m) => m.Clientes),
      },
      {
        path: 'clientes/:id/editar',
        title: 'Editar cliente · SCE Esquadrias',
        data: {
          papel: 'cliente',
          trilha: [
            { rotulo: 'Clientes', rota: '/clientes' },
            { rotulo: 'Editar', nome: 'pessoa' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/pessoa-form').then((m) => m.PessoaForm),
      },
      {
        path: 'clientes/novo',
        title: 'Novo cliente · SCE Esquadrias',
        data: {
          papel: 'cliente',
          trilha: [{ rotulo: 'Clientes', rota: '/clientes' }, { rotulo: 'Novo cliente' }],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/pessoa-form').then((m) => m.PessoaForm),
      },
      {
        path: 'fornecedores',
        pathMatch: 'full',
        title: 'Fornecedores · SCE Esquadrias',
        data: { trilha: [{ rotulo: 'Fornecedores', rota: '/fornecedores' }] },
        loadComponent: () => import('./pages/fornecedores').then((m) => m.Fornecedores),
      },
      {
        path: 'fornecedores/:id/editar',
        title: 'Editar fornecedor · SCE Esquadrias',
        data: {
          papel: 'fornecedor',
          trilha: [
            { rotulo: 'Fornecedores', rota: '/fornecedores' },
            { rotulo: 'Editar', nome: 'pessoa' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/pessoa-form').then((m) => m.PessoaForm),
      },
      {
        path: 'fornecedores/novo',
        title: 'Novo fornecedor · SCE Esquadrias',
        data: {
          papel: 'fornecedor',
          trilha: [
            { rotulo: 'Fornecedores', rota: '/fornecedores' },
            { rotulo: 'Novo fornecedor' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/pessoa-form').then((m) => m.PessoaForm),
      },
      {
        path: 'cadastros/materiais',
        pathMatch: 'full',
        title: 'Materiais · SCE Esquadrias',
        data: {
          trilha: [{ rotulo: 'Cadastros' }, { rotulo: 'Materiais', rota: '/cadastros/materiais' }],
        },
        loadComponent: () => import('./pages/materiais').then((m) => m.Materiais),
      },
      {
        // /novo/03 ja abre o formulario em vidro/chapa.
        path: 'cadastros/materiais/novo/:grupo',
        title: 'Novo material · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Cadastros' },
            { rotulo: 'Materiais', rota: '/cadastros/materiais' },
            { rotulo: 'Novo' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/material-form').then((m) => m.MaterialForm),
      },
      {
        path: 'cadastros/materiais/novo',
        title: 'Novo material · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Cadastros' },
            { rotulo: 'Materiais', rota: '/cadastros/materiais' },
            { rotulo: 'Novo' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/material-form').then((m) => m.MaterialForm),
      },
      {
        path: 'cadastros/materiais/:id/editar',
        title: 'Editar material · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Cadastros' },
            { rotulo: 'Materiais', rota: '/cadastros/materiais' },
            { rotulo: 'Editar', nome: 'material' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/material-form').then((m) => m.MaterialForm),
      },
      {
        path: 'cadastros/esquadrias',
        pathMatch: 'full',
        title: 'Esquadrias · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Cadastros' },
            { rotulo: 'Esquadrias', rota: '/cadastros/esquadrias' },
          ],
        },
        loadComponent: () => import('./pages/esquadrias').then((m) => m.Esquadrias),
      },
      {
        path: 'cadastros/esquadrias/novo',
        title: 'Nova esquadria · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Cadastros' },
            { rotulo: 'Esquadrias', rota: '/cadastros/esquadrias' },
            { rotulo: 'Nova' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/esquadria-form').then((m) => m.EsquadriaForm),
      },
      {
        path: 'cadastros/esquadrias/:id/editar',
        title: 'Editar esquadria · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Cadastros' },
            { rotulo: 'Esquadrias', rota: '/cadastros/esquadrias' },
            { rotulo: 'Editar', nome: 'esquadria' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/esquadria-form').then((m) => m.EsquadriaForm),
      },
      {
        path: 'obras',
        pathMatch: 'full',
        title: 'Obras · SCE Esquadrias',
        data: { trilha: [{ rotulo: 'Obras', rota: '/obras' }] },
        loadComponent: () => import('./pages/obras').then((m) => m.Obras),
      },
      {
        path: 'obras/nova',
        title: 'Nova obra · SCE Esquadrias',
        data: { trilha: [{ rotulo: 'Obras', rota: '/obras' }, { rotulo: 'Nova obra' }] },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/obra-form').then((m) => m.ObraForm),
      },
      {
        path: 'obras/:id/relatorios',
        pathMatch: 'full',
        title: 'Relatórios da obra · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Obras', rota: '/obras' },
            { rotulo: 'Obra', rota: '/obras/:id', nome: 'obra' },
            { rotulo: 'Relatórios' },
          ],
        },
        loadComponent: () => import('./pages/relatorios/relatorios').then((m) => m.Relatorios),
      },
      {
        path: 'obras/:id/relatorios/:tipo',
        title: 'Relatório · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Obras', rota: '/obras' },
            { rotulo: 'Obra', rota: '/obras/:id', nome: 'obra' },
            { rotulo: 'Relatórios', rota: '/obras/:id/relatorios' },
            { rotulo: 'Relatório', nome: 'relatorio' },
          ],
        },
        loadComponent: () => import('./pages/relatorios/relatorio').then((m) => m.Relatorio),
      },
      {
        path: 'obras/:id/calculo',
        title: 'Cálculo da obra · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Obras', rota: '/obras' },
            { rotulo: 'Obra', rota: '/obras/:id', nome: 'obra' },
            { rotulo: 'Cálculo' },
          ],
        },
        loadComponent: () => import('./pages/obra-calculo').then((m) => m.ObraCalculo),
      },
      {
        path: 'obras/:id',
        title: 'Obra · SCE Esquadrias',
        data: {
          trilha: [
            { rotulo: 'Obras', rota: '/obras' },
            { rotulo: 'Obra', rota: '/obras/:id', nome: 'obra' },
          ],
        },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/obra-form').then((m) => m.ObraForm),
      },
      {
        path: 'sistema/parametros',
        title: 'Parâmetros · SCE Esquadrias',
        data: { trilha: [{ rotulo: 'Administração' }, { rotulo: 'Parâmetros' }] },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/parametros').then((m) => m.ParametrosPage),
      },
      {
        path: 'conta',
        loadComponent: () => import('./pages/conta/conta').then((m) => m.Conta),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'perfil' },
          {
            path: 'perfil',
            title: 'Meu perfil · SCE Esquadrias',
            data: { trilha: [{ rotulo: 'Minha conta' }, { rotulo: 'Meu perfil' }] },
            canDeactivate: [alteracoesGuard],
            loadComponent: () => import('./pages/conta/perfil').then((m) => m.PerfilPage),
          },
          {
            path: 'dados-do-relatorio',
            title: 'Dados do relatório · SCE Esquadrias',
            data: { trilha: [{ rotulo: 'Minha conta' }, { rotulo: 'Dados do relatório' }] },
            canDeactivate: [alteracoesGuard],
            loadComponent: () =>
              import('./pages/conta/dados-relatorio').then((m) => m.DadosRelatorioPage),
          },
        ],
      },
      {
        path: 'cadastros/cores',
        title: 'Cores · SCE Esquadrias',
        data: { trilha: [{ rotulo: 'Cadastros' }, { rotulo: 'Cores' }] },
        canDeactivate: [alteracoesGuard],
        loadComponent: () => import('./pages/cores').then((m) => m.Cores),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
