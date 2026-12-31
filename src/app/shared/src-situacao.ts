import { Component, computed, inject, input, output, signal } from '@angular/core';
import { mensagemErro } from '../core/api';
import { ObrasApi, SITUACOES, Situacao, SituacaoObra } from '../core/obras-api';
import { ToastService } from '../core/toast';
import { data, diaLocal, moeda } from './formato';
import { SrcButton } from './src-button';

/**
 * Andamento do orcamento da obra (em elaboracao, enviado, aprovado, recusado). E o que alimenta o
 * dashboard. O envio grava o valor de venda; quem calcula e a API.
 */
@Component({
  selector: 'src-situacao',
  imports: [SrcButton],
  styleUrl: './tela.scss',
  styles: `
    .linha {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem 1.5rem;
    }

    .acoes {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    input {
      width: 9.5rem;
    }
  `,
  template: `
    <section class="painel" aria-label="Situação do orçamento">
      <div class="linha">
        <div>
          <span class="small me-2">Orçamento</span>
          <span class="etiqueta {{ info().classe }}" data-teste="situacao">{{ info().nome }}</span>
          <div class="sub mt-1">{{ resumo() }}</div>
        </div>
        <div class="acoes">
          @if (!respondida()) {
            <label class="small" for="dia-situacao">Data</label>
            <input
              id="dia-situacao"
              class="form-control form-control-sm"
              type="date"
              [max]="hoje"
              [value]="dia()"
              (change)="dia.set($any($event.target).value)"
            />
          }
          @switch (obra().situacao) {
            @case ('elaboracao') {
              <src-button
                tamanho="sm"
                icone="bi-send"
                title="Gravar o valor atual e a data de envio ao cliente"
                [carregando]="gravando()"
                (click)="mudar('enviado')"
                >Marcar como enviado</src-button
              >
            }
            @case ('enviado') {
              <src-button
                tamanho="sm"
                icone="bi-check-lg"
                title="Registrar que o cliente aprovou o orçamento"
                [carregando]="gravando()"
                (click)="mudar('aprovado')"
                >Aprovado</src-button
              >
              <src-button
                variante="perigo"
                tamanho="sm"
                icone="bi-x-lg"
                title="Registrar que o cliente recusou o orçamento"
                [desabilitado]="gravando()"
                (click)="mudar('recusado')"
                >Recusado</src-button
              >
              <src-button
                variante="secundaria"
                tamanho="sm"
                icone="bi-send"
                title="Gravar o valor atual da obra como um novo envio"
                [desabilitado]="gravando()"
                (click)="mudar('enviado')"
                >Enviar de novo</src-button
              >
              <src-button
                variante="secundaria"
                tamanho="sm"
                title="Desfazer o envio: a obra deixa de contar no dashboard"
                [desabilitado]="gravando()"
                (click)="mudar('elaboracao')"
                >Desfazer envio</src-button
              >
            }
            @default {
              <src-button
                variante="secundaria"
                tamanho="sm"
                icone="bi-arrow-counterclockwise"
                title="Desfazer a resposta e voltar a esperar o cliente"
                [carregando]="gravando()"
                (click)="mudar('enviado')"
                >Desfazer resposta</src-button
              >
            }
          }
        </div>
      </div>
      @if (erro(); as msg) {
        <div class="alert alert-danger py-2 mt-3 mb-0" role="alert">{{ msg }}</div>
      }
    </section>
  `,
})
export class SrcSituacao {
  private readonly api = inject(ObrasApi);
  private readonly toast = inject(ToastService);

  readonly obra = input.required<{ id: number } & SituacaoObra>();
  /** A tela tem alteracoes sem salvar? O valor gravado seria o antigo. */
  readonly pendente = input<() => boolean>(() => false);
  readonly mudou = output<SituacaoObra>();

  protected readonly hoje = diaLocal();
  protected readonly dia = signal(this.hoje);
  protected readonly gravando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly info = computed(() => SITUACOES[this.obra().situacao]);
  protected readonly respondida = computed(() =>
    ['aprovado', 'recusado'].includes(this.obra().situacao),
  );
  protected readonly resumo = computed(() => {
    const o = this.obra();
    if (o.situacao === 'elaboracao') return 'Só conta no dashboard depois de enviado ao cliente.';
    const envio = `${moeda(o.valorEnviado)}, enviado em ${data(o.enviadoEm)}`;
    return this.respondida()
      ? `${envio}, ${this.info().nome.toLowerCase()} em ${data(o.respondidoEm)}`
      : envio;
  });

  protected mudar(situacao: Situacao): void {
    if (this.pendente()()) {
      this.erro.set('Salve as alterações da obra antes de mudar a situação do orçamento.');
      return;
    }
    this.gravando.set(true);
    this.erro.set(null);
    this.api.mudarSituacao(this.obra().id, situacao, this.dia() || this.hoje).subscribe({
      next: (nova) => {
        this.gravando.set(false);
        this.dia.set(this.hoje);
        this.toast.mostrar(`Orçamento: ${SITUACOES[nova.situacao].nome.toLowerCase()}.`);
        this.mudou.emit(nova);
      },
      error: (e: unknown) => {
        this.gravando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
