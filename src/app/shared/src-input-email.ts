import { Component, ElementRef, booleanAttribute, computed, inject, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

/** Provedores sugeridos nos chips. O chip mostra so o nome: "@gmail". */
export const DOMINIOS_EMAIL = ['gmail.com', 'hotmail.com', 'icloud.com', 'yahoo.com'];

/**
 * Campo de e-mail padrao do sistema, com chips que completam o provedor.
 * Funciona com formControlName / formControl como um input comum.
 *
 *   <src-input-email formControlName="email" />
 *   <src-input-email formControlName="email" rotulo="E-mail do cliente" [dominios]="['empresa.com.br']" />
 */
@Component({
  selector: 'src-input-email',
  template: `
    @if (rotulo()) {
      <label class="form-label" [for]="id()">{{ rotulo() }}</label>
    }
    <input
      #campo
      type="email"
      inputmode="email"
      class="form-control"
      [id]="id()"
      [value]="valor()"
      [placeholder]="placeholder()"
      [attr.autocomplete]="autocomplete()"
      [attr.maxlength]="tamanhoMaximo()"
      [disabled]="desabilitado()"
      [class.is-invalid]="invalido()"
      (input)="digitar(campo.value)"
      (blur)="aoTocar()"
    />
    <div class="invalid-feedback">{{ mensagemErro() }}</div>

    @if (dominios().length) {
      <div class="chips" role="group" aria-label="Completar o provedor do e-mail">
        @for (dominio of dominios(); track dominio) {
          <button
            type="button"
            class="chip"
            [class.link]="dominioCompleto()"
            [title]="'Completar com @' + dominio"
            [class.ativo]="dominioAtual() === dominio"
            [attr.aria-pressed]="dominioAtual() === dominio"
            [attr.aria-label]="'Completar com @' + dominio"
            [disabled]="desabilitado()"
            (click)="completar(dominio)"
          >
            &#64;{{ nomeDoChip(dominio) }}
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      margin-top: 0.45rem;
    }

    .chip {
      padding: 0.15rem 0.65rem;
      font-size: 0.78rem;
      line-height: 1.4;
      color: var(--bs-secondary-color);
      background: none;
      border: 0;
      border-radius: 999px;

      &.link:not(.ativo) {
        color: #93c5fd;
      }

      &:hover:not(:disabled) {
        color: var(--bs-body-color);
        background: rgba(148, 163, 184, 0.12);
      }

      &.ativo,
      &.ativo:hover {
        color: #fff;
        background: #2563eb;
      }

      &:disabled {
        opacity: 0.5;
      }
    }
  `,
  // O id e do <input>: repetido aqui, o clique no label nao chegaria no campo.
  host: { '[attr.id]': 'null' },
})
export class SrcInputEmail implements ControlValueAccessor {
  // O proprio componente e o value accessor (sem NG_VALUE_ACCESSOR), para poder ler o estado do controle.
  private readonly controle = inject(NgControl, { self: true, optional: true });
  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  readonly id = input('email');
  /** Texto do label. Vazio esconde o label. */
  readonly rotulo = input('E-mail');
  readonly placeholder = input('voce@suaempresa.com.br');
  readonly autocomplete = input('email');
  readonly tamanhoMaximo = input(160);
  readonly mensagemErro = input('Informe um e-mail válido.');
  /** Provedores dos chips. Lista vazia esconde os chips. */
  readonly dominios = input<string[]>(DOMINIOS_EMAIL);

  /** Chips com o provedor inteiro ("@gmail.com"), em forma de link. */
  readonly dominioCompleto = input(false, { transform: booleanAttribute });

  protected readonly valor = signal('');
  protected readonly desabilitado = signal(false);

  /** Provedor ja digitado, para destacar o chip correspondente. */
  protected readonly dominioAtual = computed(() => {
    const arroba = this.valor().indexOf('@');
    return arroba < 0
      ? ''
      : this.valor()
          .slice(arroba + 1)
          .trim()
          .toLowerCase();
  });

  private aoMudar: (valor: string) => void = () => {};
  protected aoTocar: () => void = () => {};

  constructor() {
    if (this.controle) this.controle.valueAccessor = this;
  }

  protected invalido(): boolean {
    return !!this.controle?.invalid && !!this.controle.touched;
  }

  protected nomeDoChip(dominio: string): string {
    return this.dominioCompleto() ? dominio : dominio.split('.')[0];
  }

  protected digitar(texto: string): void {
    this.valor.set(texto);
    this.aoMudar(texto);
  }

  /** Mantem o que veio antes do "@" e troca (ou acrescenta) o provedor. */
  protected completar(dominio: string): void {
    const usuario = this.valor().split('@')[0].trim();
    this.digitar(`${usuario}@${dominio}`);

    // Devolve o foco ao campo, com o cursor no fim do nome, pronto para continuar digitando.
    const el = this.campo().nativeElement;
    el.value = this.valor();
    el.focus();
    try {
      el.setSelectionRange(usuario.length, usuario.length);
    } catch {
      // Alguns navegadores nao deixam mover o cursor em type="email".
    }
  }

  writeValue(valor: string | null): void {
    this.valor.set(valor ?? '');
  }

  registerOnChange(fn: (valor: string) => void): void {
    this.aoMudar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitado.set(desabilitado);
  }
}
