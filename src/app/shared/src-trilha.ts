import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TrilhaService } from '../core/trilha';

/** Migalha de pao da barra do topo. Os niveis vem de data.trilha, na rota de cada tela. */
@Component({
  selector: 'src-trilha',
  imports: [RouterLink],
  template: `
    <nav aria-label="Trilha de navegação">
      <ol>
        <li class="fixo">
          @if (trilha.itens().length) {
            <a routerLink="/" title="Ir para o início">Início</a>
          } @else {
            <strong aria-current="page">Início</strong>
          }
        </li>
        @for (m of trilha.itens(); track $index) {
          <li [class.atual]="$last" [attr.aria-current]="$last ? 'page' : null">
            <i class="bi bi-chevron-right" aria-hidden="true"></i>
            @if (m.rota && !$last) {
              <a [routerLink]="m.rota" [title]="'Ir para ' + m.rotulo">{{ m.rotulo }}</a>
            } @else {
              <span [title]="m.rotulo">{{ m.rotulo }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    :host {
      flex: 1;
      min-width: 0;
    }

    ol {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      margin: 0;
      padding: 0;
      font-size: 0.8rem;
      color: #94a3b8;
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      min-width: 0;

      &.fixo {
        flex: none;
      }

      &.atual {
        flex: 0 1 auto;
        font-weight: 600;
        color: #e2e8f0;
      }
    }

    a,
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    a {
      color: inherit;
      text-decoration: none;

      &:hover {
        color: #fff;
        text-decoration: underline;
      }
    }

    strong {
      font-weight: 600;
      color: #e2e8f0;
    }

    .bi-chevron-right {
      flex: none;
      font-size: 0.6rem;
      color: #64748b;
    }
  `,
})
export class SrcTrilha {
  protected readonly trilha = inject(TrilhaService);
}
