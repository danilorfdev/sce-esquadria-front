import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { AuthService } from './core/auth';
import { ToastService } from './core/toast';
import { SrcButton } from './shared/src-button';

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
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SrcButton],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly sw = inject(SwUpdate);
  protected readonly auth = inject(AuthService);
  protected readonly toast = inject(ToastService);

  /** Fica true quando o service worker baixou uma versao nova do app. */
  protected readonly novaVersao = signal(false);

  protected readonly menu: GrupoMenu[] = [
    {
      titulo: 'Principal',
      itens: [
        { rotulo: 'Início', icone: 'bi-house', rota: '/', exata: true },
        { rotulo: 'Obras', icone: 'bi-briefcase', rota: '/obras' },
      ],
    },
    {
      titulo: 'Gestão',
      itens: [
        { rotulo: 'Clientes', icone: 'bi-people', rota: '/clientes' },
        { rotulo: 'Esquadrias', icone: 'bi-window-stack', rota: '/cadastros/esquadrias' },
        { rotulo: 'Materiais', icone: 'bi-box-seam', rota: '/cadastros/materiais' },
        // "Cadastros" por enquanto abre o de cores.
        { rotulo: 'Cadastros', icone: 'bi-list-ul', rota: '/cadastros/cores' },
        { rotulo: 'Estoque', icone: 'bi-box' },
      ],
    },
    {
      titulo: 'Administração',
      itens: [{ rotulo: 'Parâmetros', icone: 'bi-gear', rota: '/sistema/parametros' }],
    },
  ];

  constructor() {
    if (this.sw.isEnabled) {
      this.sw.versionUpdates.subscribe((evento) => {
        if (evento.type === 'VERSION_READY') this.novaVersao.set(true);
      });
    }
  }

  protected atualizar(): void {
    void this.sw.activateUpdate().then(() => document.location.reload());
  }
}
