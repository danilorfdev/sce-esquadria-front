import { Component, input, model } from '@angular/core';

export type Visao = 'cards' | 'lista';

const chave = (tela: string): string => `sce.${tela}.visao`;

/** Visao que a pessoa escolheu da ultima vez nessa tela. Sem escolha, abre em cards. */
export function lerVisao(tela: string): Visao {
  return localStorage.getItem(chave(tela)) === 'lista' ? 'lista' : 'cards';
}

/**
 * Alternador Cards/Lista das telas de listagem (docs/padroes-de-tela.md). Guarda a escolha no navegador.
 *
 *   protected readonly visao = signal<Visao>(lerVisao('clientes'));
 *   <src-visao tela="clientes" [(visao)]="visao" />
 */
@Component({
  selector: 'src-visao',
  template: `
    <button
      type="button"
      [class.ativa]="visao() === 'cards'"
      [attr.aria-pressed]="visao() === 'cards'"
      title="Ver em cards"
      (click)="trocar('cards')"
    >
      <i class="bi bi-grid" aria-hidden="true"></i><span>Cards</span>
    </button>
    <button
      type="button"
      [class.ativa]="visao() === 'lista'"
      [attr.aria-pressed]="visao() === 'lista'"
      title="Ver em lista"
      (click)="trocar('lista')"
    >
      <i class="bi bi-list-ul" aria-hidden="true"></i><span>Lista</span>
    </button>
  `,
  styles: `
    :host {
      display: flex;
      padding: 0.2rem;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.5rem;
    }

    button {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.3rem 0.7rem;
      font-size: 0.8rem;
      font-weight: 600;
      color: #94a3b8;
      background: none;
      border: 0;
      border-radius: 0.35rem;

      &:hover {
        color: #e2e8f0;
      }

      &.ativa {
        color: #fff;
        background: #2563eb;
      }
    }

    @media (max-width: 767px) {
      span {
        display: none;
      }
    }
  `,
  host: { role: 'group', 'aria-label': 'Modo de exibição' },
})
export class SrcVisao {
  /** Nome da tela, usado na chave do localStorage: "clientes" vira sce.clientes.visao. */
  readonly tela = input.required<string>();
  readonly visao = model.required<Visao>();

  protected trocar(visao: Visao): void {
    this.visao.set(visao);
    localStorage.setItem(chave(this.tela()), visao);
  }
}
