import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Rascunho, TelaComAlteracoes } from '../core/alteracoes';
import { mensagemErro } from '../core/api';
import { Cor, CoresApi, DadosCor, FAIXAS_COR } from '../core/cores-api';
import { moeda } from '../shared/formato';
import { SrcButton } from '../shared/src-button';

@Component({
  selector: 'app-cores',
  imports: [ReactiveFormsModule, SrcButton],
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <h1 class="h3 mb-0">Cores</h1>
      @if (!formAberto()) {
        <src-button icone="bi-plus-lg" (click)="nova()">Nova cor</src-button>
      }
    </div>

    @if (erro(); as msg) {
      <div class="alert alert-danger" role="alert">{{ msg }}</div>
    }

    @if (formAberto()) {
      <form class="card mb-4" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
        <div class="card-body">
          <h2 class="h5 card-title">{{ editando() ? 'Alterar cor' : 'Nova cor' }}</h2>
          <div class="row g-3">
            <div class="col-6 col-md-2">
              <label class="form-label" for="codigo">Código</label>
              <input
                id="codigo"
                class="form-control"
                formControlName="codigo"
                maxlength="20"
                [class.is-invalid]="invalido('codigo')"
              />
              <div class="invalid-feedback">Informe o código.</div>
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label" for="sigla">Sigla</label>
              <input id="sigla" class="form-control" formControlName="sigla" maxlength="10" />
            </div>
            <div class="col-12 col-md-4">
              <label class="form-label" for="descricao">Descrição</label>
              <input
                id="descricao"
                class="form-control"
                formControlName="descricao"
                maxlength="120"
                [class.is-invalid]="invalido('descricao')"
              />
              <div class="invalid-feedback">Informe a descrição.</div>
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label" for="valorKg">Valor/kg (R$)</label>
              <input
                id="valorKg"
                class="form-control"
                type="number"
                min="0"
                step="0.01"
                formControlName="valorKg"
                [class.is-invalid]="invalido('valorKg')"
              />
              <div class="invalid-feedback">Valor inválido.</div>
              <div class="form-text">Anodização ou pintura por kg.</div>
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label" for="faixa">Faixa (AN)</label>
              <select id="faixa" class="form-select" formControlName="faixa">
                @for (f of faixas; track f.valor) {
                  <option [ngValue]="f.valor">{{ f.valor }} - {{ f.nome }}</option>
                }
              </select>
            </div>
            <div class="col-12">
              <label class="form-label" for="observacoes">Observações</label>
              <textarea
                id="observacoes"
                class="form-control"
                rows="2"
                formControlName="observacoes"
              ></textarea>
            </div>
            <div class="col-12">
              <div class="form-check form-switch">
                <input
                  id="ativo"
                  class="form-check-input"
                  type="checkbox"
                  formControlName="ativo"
                />
                <label class="form-check-label" for="ativo">Ativo</label>
              </div>
            </div>
          </div>
        </div>
        <div class="card-footer d-flex gap-2 justify-content-end">
          <src-button variante="secundaria" (click)="fechar()">Cancelar</src-button>
          <src-button tipo="submit" [carregando]="salvando()">Salvar</src-button>
        </div>
      </form>
    }

    @if (carregando()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Carregando…</span>
        </div>
      </div>
    } @else if (cores().length === 0) {
      <p class="text-body-secondary">Nenhuma cor cadastrada.</p>
    } @else {
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Descrição</th>
              <th scope="col" class="d-none d-md-table-cell">Sigla</th>
              <th scope="col" class="d-none d-md-table-cell text-end">Valor/kg</th>
              <th scope="col" class="d-none d-lg-table-cell">Faixa</th>
              <th scope="col">Situação</th>
              <th scope="col" class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (cor of cores(); track cor.id) {
              <tr>
                <td class="fw-semibold">{{ cor.codigo }}</td>
                <td>{{ cor.descricao }}</td>
                <td class="d-none d-md-table-cell">{{ cor.sigla }}</td>
                <td class="d-none d-md-table-cell text-end">
                  {{ moeda(cor.valorKg) }}
                </td>
                <td class="d-none d-lg-table-cell">{{ nomeFaixa(cor.faixa) }}</td>
                <td>
                  <span
                    class="badge"
                    [class.text-bg-success]="cor.ativo"
                    [class.text-bg-secondary]="!cor.ativo"
                    >{{ cor.ativo ? 'Ativo' : 'Inativo' }}</span
                  >
                </td>
                <td class="text-end text-nowrap">
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-pencil"
                    [rotulo]="'Alterar ' + cor.descricao"
                    (click)="editar(cor)"
                  />
                  <src-button
                    variante="perigo"
                    tamanho="sm"
                    icone="bi-trash"
                    [rotulo]="'Excluir ' + cor.descricao"
                    (click)="excluir(cor)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class Cores implements TelaComAlteracoes {
  private readonly api = inject(CoresApi);

  protected readonly cores = signal<Cor[]>([]);
  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly formAberto = signal(false);
  protected readonly editando = signal<Cor | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    codigo: ['', [Validators.required, Validators.maxLength(20)]],
    descricao: ['', [Validators.required, Validators.maxLength(120)]],
    sigla: ['', Validators.maxLength(10)],
    ativo: [true],
    observacoes: [''],
    valorKg: [0, [Validators.required, Validators.min(0)]],
    faixa: [1],
  });

  protected readonly faixas = FAIXAS_COR;
  protected readonly moeda = moeda;
  protected nomeFaixa(faixa: number): string {
    return FAIXAS_COR.find((f) => f.valor === faixa)?.nome ?? String(faixa);
  }

  private readonly rascunho = new Rascunho(() => this.form.getRawValue());

  constructor() {
    this.carregar();
  }

  temAlteracoes(): boolean {
    return this.formAberto() && this.rascunho.mudou();
  }

  protected invalido(campo: 'codigo' | 'descricao' | 'valorKg'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && controle.touched;
  }

  protected nova(): void {
    this.editando.set(null);
    this.form.reset();
    this.rascunho.marcarSalvo();
    this.formAberto.set(true);
  }

  protected editar(cor: Cor): void {
    this.editando.set(cor);
    this.form.reset({
      codigo: cor.codigo,
      descricao: cor.descricao,
      sigla: cor.sigla ?? '',
      ativo: cor.ativo,
      observacoes: cor.observacoes ?? '',
      valorKg: cor.valorKg,
      faixa: cor.faixa,
    });
    this.rascunho.marcarSalvo();
    this.formAberto.set(true);
  }

  protected fechar(): void {
    this.formAberto.set(false);
    this.editando.set(null);
  }

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados: DadosCor = {
      codigo: v.codigo.trim(),
      descricao: v.descricao.trim(),
      sigla: v.sigla.trim() || null,
      ativo: v.ativo,
      observacoes: v.observacoes.trim() || null,
      valorKg: Number(v.valorKg) || 0,
      faixa: v.faixa,
    };
    const atual = this.editando();
    const pedido = atual ? this.api.atualizar(atual.id, dados) : this.api.criar(dados);

    this.salvando.set(true);
    this.erro.set(null);
    pedido.subscribe({
      next: () => {
        this.salvando.set(false);
        this.fechar();
        this.carregar();
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  protected excluir(cor: Cor): void {
    if (!confirm(`Excluir a cor ${cor.codigo} - ${cor.descricao}?`)) return;
    this.erro.set(null);
    this.api.remover(cor.id).subscribe({
      next: () => this.carregar(),
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  private carregar(): void {
    this.api.listar().subscribe({
      next: (cores) => {
        this.cores.set(cores);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
