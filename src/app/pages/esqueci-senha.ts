import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { AuthService } from '../core/auth';
import { SrcButton } from '../shared/src-button';
import { SrcInputEmail } from '../shared/src-input-email';

@Component({
  selector: 'app-esqueci-senha',
  imports: [ReactiveFormsModule, RouterLink, SrcButton, SrcInputEmail],
  template: `
    <div class="auth-tela">
      <div class="auth-marca">SCE <span>Esquadrias</span></div>

      <form class="auth-card" [formGroup]="form" (ngSubmit)="enviar()" novalidate>
        <h1>Esqueci minha senha</h1>
        <p class="auth-sub">Informe o seu e-mail para receber o link de redefinição.</p>

        @if (enviado(); as msg) {
          <div class="auth-aviso" role="status">{{ msg }}</div>
        } @else {
          @if (erro(); as msg) {
            <div class="auth-aviso erro" role="alert">{{ msg }}</div>
          }

          <src-input-email class="mb-3" formControlName="email" autocomplete="username" />

          <src-button class="mb-3" tipo="submit" bloco [carregando]="enviando()">
            Enviar link
          </src-button>
        }

        <div class="text-center">
          <a class="auth-link" routerLink="/login">Voltar para o login</a>
        </div>
      </form>
    </div>
  `,
})
export class EsqueciSenha {
  private readonly auth = inject(AuthService);

  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly enviado = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
  });

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    this.auth.esqueciSenha(this.form.getRawValue().email.trim()).subscribe({
      next: (mensagem) => this.enviado.set(mensagem),
      error: (e: unknown) => {
        this.enviando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
