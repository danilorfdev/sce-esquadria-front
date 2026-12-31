import { Component, inject, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { version } from '../../package.json';
import { AlteracoesService, temAlteracoes } from './core/alteracoes';
import { AuthService } from './core/auth';
import { ConfirmacaoService } from './core/confirmacao';
import { ToastService } from './core/toast';
import { SrcButton } from './shared/src-button';
import { SrcModal } from './shared/src-modal';
import { SrcTrilha } from './shared/src-trilha';

/** Menu lateral recolhido (so icones): a escolha fica no navegador. */
export const CHAVE_MENU = 'sce.menu.recolhido';

interface ItemMenu {
  rotulo: string;
  icone: string;
  /** Sem rota a tela ainda nao existe: o clique so avisa "pagina em criacao". */
  rota?: string;
  /** Marca como ativo so na rota exata (usado no Inicio, que e "/"). */
  exata?: boolean;
}

interface GrupoMenu {
  titulo: string;
  itens: ItemMenu[];
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SrcButton, SrcModal, SrcTrilha],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: { '(window:beforeunload)': 'aoFecharAba($event)' },
})
export class App {
  private readonly sw = inject(SwUpdate);
  protected readonly auth = inject(AuthService);
  protected readonly toast = inject(ToastService);
  protected readonly confirmacao = inject(ConfirmacaoService);
  private readonly alteracoes = inject(AlteracoesService);
  private readonly outlet = viewChild.required(RouterOutlet);

  protected readonly recolhido = signal(localStorage.getItem(CHAVE_MENU) === '1');

  /** Versao do app, lida do package.json. Para mudar: npm version (ver README). */
  protected readonly versao = version;

  /** Fica true quando o service worker baixou uma versao nova do app. */
  protected readonly novaVersao = signal(false);

  protected readonly menu: GrupoMenu[] = [
    {
      titulo: 'Principal',
      itens: [
        { rotulo: 'Início', icone: 'bi-house', rota: '/', exata: true },
        { rotulo: 'Dashboard', icone: 'bi-bar-chart', rota: '/dashboard' },
        { rotulo: 'Obras', icone: 'bi-briefcase', rota: '/obras' },
      ],
    },
    {
      titulo: 'Gestão',
      itens: [
        { rotulo: 'Clientes', icone: 'bi-people', rota: '/clientes' },
        { rotulo: 'Fornecedores', icone: 'bi-truck', rota: '/fornecedores' },
        { rotulo: 'Esquadrias', icone: 'bi-window-stack', rota: '/cadastros/esquadrias' },
        { rotulo: 'Materiais', icone: 'bi-box-seam', rota: '/cadastros/materiais' },
        // "Cadastros" por enquanto abre o de cores.
        { rotulo: 'Cadastros', icone: 'bi-list-ul', rota: '/cadastros/cores' },
        // Estoque fora do escopo por enquanto. Para voltar, descomente aqui e o atalho em inicio.ts.
        // { rotulo: 'Estoque', icone: 'bi-box' },
      ],
    },
    {
      titulo: 'Administração',
      itens: [
        { rotulo: 'Parâmetros', icone: 'bi-gear', rota: '/sistema/parametros' },
        { rotulo: 'Minha conta', icone: 'bi-person-gear', rota: '/conta' },
      ],
    },
  ];

  constructor() {
    if (this.sw.isEnabled) {
      this.sw.versionUpdates.subscribe((evento) => {
        if (evento.type === 'VERSION_READY') this.novaVersao.set(true);
      });
    }
  }

  protected alternarMenu(): void {
    this.recolhido.update((r) => !r);
    localStorage.setItem(CHAVE_MENU, this.recolhido() ? '1' : '0');
  }

  /** Pergunta antes de encerrar a sessao: depois dela nao da mais para salvar. */
  protected async sair(): Promise<void> {
    if (await this.alteracoes.podeSair(this.telaAberta())) this.auth.sair();
  }

  /** Fechar ou recarregar a aba com alteracoes: aqui so o navegador pode perguntar. */
  protected aoFecharAba(evento: BeforeUnloadEvent): void {
    if (this.auth.logado() && temAlteracoes(this.telaAberta())) evento.preventDefault();
  }

  private telaAberta(): unknown {
    const outlet = this.outlet();
    return outlet.isActivated ? outlet.component : null;
  }

  protected atualizar(): void {
    void this.sw.activateUpdate().then(() => document.location.reload());
  }
}
