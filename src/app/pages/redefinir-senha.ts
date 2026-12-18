import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { AuthService } from '../core/auth';
import { SrcButton } from '../shared/src-button';

/** Destino do link enviado por e-mail: /redefinir-senha?token=... */
@Component({
  selector: 'app-redefinir-senha',
  imports: [ReactiveFormsModule, RouterLink, SrcButton],
  template: `
    <div class="auth-tela">
      <div class="auth-marca">SCE <span>Esquadrias</span></div>

      <form class="auth-card" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
        <h1>Nova senha</h1>
        <p class="auth-sub">Crie uma senha com no mínimo 8 caracteres.</p>

        @if (concluido(); as msg) {
          <div class="auth-aviso" role="status">{{ msg }}</div>
        } @else if (!token) {
          <div class="auth-aviso erro" role="alert">
            Link inválido. Peça um novo em "Esqueci minha senha".
          </div>
        } @else {
          @if (erro(); as msg) {
            <div class="auth-aviso erro" role="alert">{{ msg }}</div>
          }

          <div class="mb-3">
            <label class="form-label" for="senha">Nova senha</label>
            <input
              id="senha"
              type="password"
              class="form-control"
              formControlName="senha"
              placeholder="Mínimo de 8 caracteres"
              autocomplete="new-password"
              maxlength="72"
              [class.is-invalid]="form.controls.senha.invalid && form.controls.senha.touched"
            />
            <div class="invalid-feedback">A senha precisa ter de 8 a 72 caracteres.</div>
          </div>

          <div class="mb-3">
            <label class="form-label" for="confirmacao">Confirmar senha</label>
            <input
              id="confirmacao"
              type="password"
              class="form-control"
              formControlName="confirmacao"
              placeholder="Repita a senha"
              autocomplete="new-password"
              maxlength="72"
              [class.is-invalid]="diferente()"
            />
            <div class="invalid-feedback">As senhas não conferem.</div>
          </div>

          <src-button class="mb-3" tipo="submit" bloco [carregando]="salvando()">
            Salvar nova senha
          </src-button>
        }

        <div class="text-center">
          <a class="auth-link" routerLink="/login">Voltar para o login</a>
        </div>
      </form>
    </div>
  `,
})
export class RedefinirSenha {
  private readonly auth = inject(AuthService);

  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly concluido = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    senha: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmacao: [''],
  });

  protected diferente(): boolean {
    const { senha, confirmacao } = this.form.controls;
    return confirmacao.touched && senha.value !== confirmacao.value;
  }

  protected salvar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.diferente()) return;

    this.salvando.set(true);
    this.erro.set(null);
    this.auth.redefinirSenha(this.token, this.form.getRawValue().senha).subscribe({
      next: (mensagem) => this.concluido.set(mensagem),
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
