import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensagemErro } from '../../core/api';
import { ObrasApi } from '../../core/obras-api';
import { TrilhaService } from '../../core/trilha';
import { UltimasObras } from '../../core/ultimas-obras';
import { RELATORIOS } from './catalogo';

/** Menu dos relatorios de uma obra. */
@Component({
  selector: 'app-relatorios',
  imports: [RouterLink],
  styleUrl: '../../shared/tela.scss',
  styles: `
    .grupos {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1rem;
    }

    .cartao-rel {
      display: flex;
      gap: 0.75rem;
      padding: 0.75rem 0.9rem;
      margin-bottom: 0.5rem;
      color: inherit;
      text-decoration: none;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.6rem;

      &:hover {
        border-color: #3b82f6;
      }

      .bi {
        font-size: 1.3rem;
        color: #93c5fd;
      }

      strong {
        display: block;
        font-size: 0.88rem;
      }

      span {
        font-size: 0.75rem;
        color: #94a3b8;
      }
    }
  `,
  template: `
    <h1 class="titulo">Relatórios da obra {{ numero() }}</h1>
    <div class="sub mb-3">{{ nome() }}</div>

    @if (erro(); as msg) {
      <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
    }

    <div class="grupos">
      @for (g of grupos; track g) {
        <section>
          <h2 class="h6 text-uppercase text-body-secondary mb-2">{{ g }}</h2>
          @for (r of doGrupo(g); track r.tipo) {
            <a class="cartao-rel" [routerLink]="['/obras', id, 'relatorios', r.tipo]">
              <i class="bi" [class]="r.icone" aria-hidden="true"></i>
              <div>
                <strong>{{ r.nome }}</strong>
                <span>{{ r.descricao }}</span>
              </div>
            </a>
          }
        </section>
      }
    </div>
  `,
})
export class Relatorios {
  private readonly api = inject(ObrasApi);
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly grupos = ['Orçamento', 'Custos', 'Produção'] as const;
  protected readonly numero = signal('');
  protected readonly nome = signal('');
  protected readonly erro = signal<string | null>(null);

  private readonly trilha = inject(TrilhaService);
  private readonly ultimas = inject(UltimasObras);

  constructor() {
    this.api.buscar(this.id).subscribe({
      next: (o) => {
        this.numero.set(o.numero);
        this.trilha.nomear('obra', o.numero);
        this.ultimas.registrar({
          id: o.id,
          nome: o.nome,
          cliente: o.cliente?.nome ?? o.nomeCliente,
        });
        this.nome.set(o.nome);
      },
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  protected doGrupo(g: string) {
    return RELATORIOS.filter((r) => r.grupo === g);
  }
}
