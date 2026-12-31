import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Rascunho, TelaComAlteracoes, alteracoesGuard } from './alteracoes';
import { CHAVE_SESSAO, AuthService } from './auth';
import { ConfirmacaoService } from './confirmacao';
import { TrilhaService } from './trilha';

@Component({ template: 'edição' })
class Edicao implements TelaComAlteracoes {
  readonly nome = signal('');
  private readonly rascunho = new Rascunho(() => ({ nome: this.nome() }));
  temAlteracoes(): boolean {
    return this.rascunho.mudou();
  }
}

@Component({ template: 'lista' })
class Lista {}

describe('Rascunho', () => {
  it('compara com o último estado salvo; desfazer limpa e vazio vale nulo', () => {
    let valor: { nome: string | null } = { nome: null };
    const rascunho = new Rascunho(() => valor);
    valor = { nome: '' };
    expect(rascunho.mudou()).toBe(false);
    valor = { nome: 'A' };
    expect(rascunho.mudou()).toBe(true);
    rascunho.marcarSalvo();
    expect(rascunho.mudou()).toBe(false);
  });
});

describe('alteracoesGuard e trilha', () => {
  async function abrir() {
    localStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({ accessToken: 't', usuario: { id: 1, nome: 'M', email: 'm@t.local' } }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([
          {
            path: 'itens/:id',
            component: Edicao,
            canDeactivate: [alteracoesGuard],
            data: {
              trilha: [
                { rotulo: 'Itens', rota: '/itens' },
                { rotulo: 'Editar', rota: '/itens/:id', nome: 'item' },
              ],
            },
          },
          { path: 'itens', component: Lista, data: { trilha: [{ rotulo: 'Itens' }] } },
          { path: 'login', component: Lista },
        ]),
      ],
    });
    const trilha = TestBed.inject(TrilhaService);
    const harness = await RouterTestingHarness.create();
    const tela = await harness.navigateByUrl('/itens/7', Edicao);
    return {
      tela,
      trilha,
      router: TestBed.inject(Router),
      confirmacao: TestBed.inject(ConfirmacaoService),
    };
  }

  afterEach(() => localStorage.clear());

  it('sem alterações sai direto', async () => {
    const { router, confirmacao } = await abrir();
    expect(await router.navigateByUrl('/itens')).toBe(true);
    expect(confirmacao.pergunta()).toBeNull();
  });

  it('com alterações pergunta: continuar fica na tela, sair descarta', async () => {
    const { tela, trilha, router, confirmacao } = await abrir();
    trilha.nomear('item', 'JC2');
    tela.nome.set('novo');

    const ficar = router.navigateByUrl('/itens');
    await vi.waitFor(() => expect(confirmacao.pergunta()?.titulo).toBe('Alterações não salvas'));
    confirmacao.responder(false);
    expect(await ficar).toBe(false);
    expect(router.url).toBe('/itens/7');
    // Desistir de sair nao pode apagar o nome do registro da trilha.
    expect(trilha.itens()[1]).toEqual({ rotulo: 'JC2', rota: '/itens/7' });

    const sair = router.navigateByUrl('/itens');
    await vi.waitFor(() => expect(confirmacao.pergunta()).not.toBeNull());
    confirmacao.responder(true);
    expect(await sair).toBe(true);
    expect(trilha.itens()).toEqual([{ rotulo: 'Itens', rota: null }]);
  });

  it('sessão encerrada não pergunta', async () => {
    const { tela, router, confirmacao } = await abrir();
    tela.nome.set('novo');
    TestBed.inject(AuthService).sair();
    await vi.waitFor(() => expect(router.url).toBe('/login'));
    expect(confirmacao.pergunta()).toBeNull();
  });
});
