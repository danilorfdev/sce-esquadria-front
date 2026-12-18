import { Component, booleanAttribute, computed, input } from '@angular/core';

export type VarianteBotao = 'primaria' | 'secundaria' | 'contorno' | 'perigo';
export type TamanhoBotao = 'md' | 'sm';

const CLASSE_VARIANTE: Record<VarianteBotao, string> = {
  primaria: 'btn-primary',
  secundaria: 'btn-outline-secondary',
  contorno: 'btn-outline-primary',
  perigo: 'btn-outline-danger',
};

/**
 * Botao padrao do sistema. Use sempre este componente no lugar de <button class="btn ...">.
 *
 *   <src-button (click)="salvar()">Salvar</src-button>
 *   <src-button tipo="submit" bloco [carregando]="salvando()">Entrar</src-button>
 *   <src-button variante="secundaria" icone="bi-arrow-repeat">Atualizar</src-button>
 *   <src-button variante="perigo" tamanho="sm" icone="bi-trash" rotulo="Excluir" />
 */
@Component({
  selector: 'src-button',
  template: `
    <button
      [type]="tipo()"
      [class]="classes()"
      [disabled]="inativo()"
      [attr.aria-label]="rotulo() || null"
      [attr.title]="rotulo() || null"
      [attr.aria-busy]="carregando() || null"
    >
      @if (carregando()) {
        <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
      } @else if (icone()) {
        <i class="bi {{ icone() }}" aria-hidden="true"></i>
      }
      <ng-content />
    </button>
  `,
  styles: `
    :host {
      display: inline-block;
      vertical-align: middle;
    }

    :host(.bloco) {
      display: block;
    }

    /* Desabilitado ou carregando: o clique tambem nao chega em quem escuta (click) no componente. */
    :host(.inativo) {
      pointer-events: none;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      padding: 0.5rem 0.9rem;
      font-size: 0.85rem;
      font-weight: 600;
      white-space: nowrap;
    }

    .btn-sm {
      padding: 0.3rem 0.55rem;
      font-size: 0.8rem;
    }

    .w-100 {
      padding-block: 0.6rem;
    }
  `,
  host: {
    '[class.bloco]': 'bloco()',
    '[class.inativo]': 'inativo()',
  },
})
export class SrcButton {
  /** Aparencia: primaria (acao principal), secundaria, contorno ou perigo (excluir). */
  readonly variante = input<VarianteBotao>('primaria');
  readonly tamanho = input<TamanhoBotao>('md');
  /** Use "submit" no botao que envia o formulario. */
  readonly tipo = input<'button' | 'submit' | 'reset'>('button');
  /** Classe do Bootstrap Icons, ex.: "bi-plus-lg". */
  readonly icone = input('');
  /**
   * Texto para leitores de tela, que tambem vira o tooltip. Obrigatorio na pratica quando o botao
   * so tem icone. Botao com texto leva o tooltip no atributo title (docs/padroes-de-tela.md).
   */
  readonly rotulo = input('');
  readonly desabilitado = input(false, { transform: booleanAttribute });
  /** Troca o icone por um indicador de espera e bloqueia o clique. */
  readonly carregando = input(false, { transform: booleanAttribute });
  /** Ocupa toda a largura do pai. */
  readonly bloco = input(false, { transform: booleanAttribute });

  protected readonly inativo = computed(() => this.desabilitado() || this.carregando());

  protected readonly classes = computed(() =>
    [
      'btn',
      CLASSE_VARIANTE[this.variante()],
      this.tamanho() === 'sm' ? 'btn-sm' : '',
      this.bloco() ? 'w-100' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
