import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

/**
 * Modal padrao do sistema. Existe enquanto estiver no template: abra e feche com @if.
 * Os botoes vao com o atributo "acoes"; o que tiver "data-foco" recebe o foco ao abrir.
 *
 *   @if (aberto()) {
 *     <src-modal titulo="Excluir obra" icone="bi-trash" (fechar)="aberto.set(false)">
 *       Texto do modal
 *       <src-button acoes data-foco title="..." (click)="aberto.set(false)">Voltar</src-button>
 *     </src-modal>
 *   }
 */
@Component({
  selector: 'src-modal',
  template: `
    <!-- <dialog> nativo: prende o foco, bloqueia o fundo e fecha com Esc. -->
    <dialog #dialogo aria-labelledby="modal-titulo" (cancel)="cancelar($event)">
      <header>
        @if (icone()) {
          <i class="bi {{ icone() }}" aria-hidden="true"></i>
        }
        <h2 id="modal-titulo">{{ titulo() }}</h2>
        <button
          type="button"
          class="btn-close"
          aria-label="Fechar"
          title="Fechar esta mensagem"
          (click)="fechar.emit()"
        ></button>
      </header>
      <div class="corpo"><ng-content /></div>
      <footer><ng-content select="[acoes]" /></footer>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(460px, calc(100vw - 2rem));
      padding: 1.25rem;
      color: #e2e8f0;
      background: #0f172a;
      border: 1px solid #263348;
      border-top: 2px solid #2563eb;
      border-radius: 0.75rem;

      &::backdrop {
        background: rgba(2, 6, 23, 0.7);
      }
    }

    header {
      display: flex;
      align-items: center;
      gap: 0.6rem;

      .bi {
        font-size: 1.2rem;
        color: #fbbf24;
      }

      .btn-close {
        margin-left: auto;
        font-size: 0.75rem;
      }
    }

    h2 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 600;
    }

    .corpo {
      margin: 0.75rem 0 1.25rem;
      font-size: 0.88rem;
      color: #cbd5e1;
    }

    footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 0.5rem;
    }
  `,
})
export class SrcModal {
  readonly titulo = input.required<string>();
  /** Classe do Bootstrap Icons, ex.: "bi-exclamation-triangle". */
  readonly icone = input('');
  /** Esc ou X. Quem usa o modal decide o que fazer e o tira do template. */
  readonly fechar = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    afterNextRender(() => {
      const dialogo = this.dialogo().nativeElement;
      dialogo.showModal();
      dialogo.querySelector<HTMLElement>('[data-foco] button')?.focus();
    });
  }

  protected cancelar(evento: Event): void {
    evento.preventDefault();
    this.fechar.emit();
  }
}
