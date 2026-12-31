import { Component, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TelaComAlteracoes, temAlteracoes } from '../../core/alteracoes';

/** Moldura de "Minha conta": submenu ao lado e a tela escolhida. */
@Component({
  selector: 'app-conta',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="conta">
      <nav class="submenu" aria-label="Minha conta">
        @for (item of itens; track item.rota) {
          <a
            [routerLink]="item.rota"
            routerLinkActive="ativo"
            ariaCurrentWhenActive="page"
            [title]="item.dica"
            >{{ item.rotulo }}</a
          >
        }
      </nav>
      <div class="tela"><router-outlet /></div>
    </div>
  `,
  styles: `
    .conta {
      display: grid;
      grid-template-columns: 200px minmax(0, 1fr);
      gap: 1.25rem;
      align-items: start;
    }

    .submenu {
      position: sticky;
      top: 64px;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    a {
      padding: 0.6rem 0.75rem;
      font-size: 0.875rem;
      color: #cbd5e1;
      text-decoration: none;
      border-radius: 0.4rem;

      &:hover {
        color: #fff;
        background: rgba(148, 163, 184, 0.08);
      }

      &.ativo {
        font-weight: 600;
        color: #fff;
        background: #1e293b;
      }
    }

    @media (max-width: 991px) {
      .conta {
        grid-template-columns: minmax(0, 1fr);
        gap: 0.75rem;
      }

      .submenu {
        position: static;
        flex-flow: row wrap;
      }
    }
  `,
})
export class Conta implements TelaComAlteracoes {
  private readonly outlet = viewChild.required(RouterOutlet);

  protected readonly itens = [
    {
      rota: '/conta/perfil',
      rotulo: 'Meu perfil',
      dica: 'Alterar seus dados de acesso e a senha',
    },
    {
      rota: '/conta/dados-do-relatorio',
      rotulo: 'Dados do relatório',
      dica: 'Alterar o cabeçalho dos relatórios e orçamentos',
    },
  ];

  /** Quem edita e a tela de dentro. O App pergunta aqui ao sair do sistema ou fechar a aba. */
  temAlteracoes(): boolean {
    const outlet = this.outlet();
    return outlet.isActivated && temAlteracoes(outlet.component);
  }
}
