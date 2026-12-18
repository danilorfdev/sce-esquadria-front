import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { EsquadriaForm } from './esquadria-form';

const API = 'http://localhost:3000/api';

const perfil = {
  id: 10,
  grupo: '01',
  codigo: '20005',
  descricao: 'MARCO SUPERIOR',
  perfil: { comprimentoBarraMm: 6000, pesoMetroKg: 0.5 },
};
const vidro = { id: 30, grupo: '03', codigo: 'VLI06', descricao: 'VIDRO 6MM' };

const linha = (extra: object) => ({
  materialCodigoAntigo: null,
  uso: null,
  formula: null,
  uso2: null,
  formula2: null,
  angulo: null,
  posicao: null,
  condicao: null,
  observacao: null,
  ...extra,
});

function abrir(params: Record<string, string>) {
  TestBed.configureTestingModule({
    imports: [EsquadriaForm],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(params) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(EsquadriaForm);
  const http = TestBed.inject(HttpTestingController);
  http.expectOne(`${API}/esquadrias/series`).flush(['SUPREMA']);
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

function carregarModelo(http: HttpTestingController) {
  http.expectOne(`${API}/esquadrias/7`).flush({
    id: 7,
    codigo: '20JC2F1',
    descricao: 'JANELA CORRER',
    serie: 'PRATIC20',
    elevacao: 'JC001',
    o: '1025',
    p: null,
    q: '10',
    r: null,
    larguraMin: 600,
    larguraMax: 2200,
    alturaMin: null,
    alturaMax: null,
    ipiPercentual: 0,
    ativo: true,
    observacoes: null,
    componentes: [
      linha({
        id: 2,
        classe: 'AL',
        ordem: 2,
        materialId: 10,
        material: perfil,
        quantidade: '2',
        uso: 'H',
        formula: 'H',
        angulo: '90/90',
      }),
      linha({
        id: 1,
        classe: 'AL',
        ordem: 1,
        materialId: 10,
        material: perfil,
        quantidade: '1',
        uso: 'L',
        formula: 'L-26',
        angulo: '90/90',
      }),
      linha({
        id: 3,
        classe: 'CH',
        ordem: 1,
        materialId: null,
        material: null,
        materialCodigoAntigo: '03VIDRO6',
        quantidade: '2',
        uso: 'L',
        formula: '(L-128)/2',
        uso2: 'H',
        formula2: 'H-127',
        condicao: 'Q=10',
      }),
    ],
  });
}

const clicar = (el: HTMLElement, seletor: string) =>
  el.querySelector<HTMLElement>(seletor)!.click();

describe('EsquadriaForm', () => {
  it('carrega o modelo, mostra as classes e trava o código', () => {
    const { fixture, http, el } = abrir({ id: '7' });
    carregarModelo(http);
    fixture.detectChanges();

    expect(el.querySelector<HTMLInputElement>('#codigo')!.disabled).toBe(true);
    expect(el.querySelector<HTMLInputElement>('#const-o')!.value).toBe('1025');
    const abas = [...el.querySelectorAll('.classe')].map((b) => [
      b.querySelector('span')!.textContent!.trim(),
      b.querySelector('.contagem')!.textContent!.trim(),
    ]);
    expect(abas).toEqual([
      ['Contra marco e acessórios', '0'],
      ['Alumínio', '2'],
      ['Ac. de montagem', '0'],
      ['Ac. de instalação', '0'],
      ['Vidro / ACM', '1'],
    ]);
    // Abre na primeira classe com linhas, na ordem gravada.
    const formulas = [...el.querySelectorAll('.linha code')]
      .map((c) => c.textContent)
      .filter(Boolean);
    expect(formulas).toEqual(['1', 'L-26', '2', 'H']);
  });

  it('linha órfã do SCE antigo ganha material ao digitar o código', () => {
    const { fixture, http, el } = abrir({ id: '7' });
    carregarModelo(http);
    fixture.detectChanges();

    clicar(el, '.classe:nth-child(5)');
    fixture.detectChanges();
    expect(el.textContent).toContain('03VIDRO6');
    expect(el.querySelector('.editor .alert-warning')?.textContent).toContain(
      'não existe no cadastro',
    );

    const material = el.querySelector<HTMLInputElement>('#material')!;
    material.value = 'vli06';
    material.dispatchEvent(new Event('change'));
    http
      .expectOne((r) => r.url === `${API}/materiais` && r.params.get('busca') === 'VLI06')
      .flush([vidro]);
    fixture.detectChanges();
    expect(el.querySelector('.descricao-material')?.textContent).toContain('VIDRO 6MM');

    clicar(el, 'src-button[tipo="submit"] button');
    const pedido = http.expectOne(`${API}/esquadrias/7`);
    expect(pedido.request.method).toBe('PATCH');
    const corpo = pedido.request.body;
    expect(corpo.codigo).toBeUndefined();
    expect(
      corpo.componentes.map((c: { classe: string; formula: string }) => [c.classe, c.formula]),
    ).toEqual([
      ['AL', 'L-26'],
      ['AL', 'H'],
      ['CH', '(L-128)/2'],
    ]);
    expect(corpo.componentes[2]).toMatchObject({ materialId: 30, materialCodigoAntigo: null });
    expect(corpo.componentes[0].material).toBeUndefined();
  });

  it('não salva com parênteses errados e mostra a linha', () => {
    const { fixture, http, el } = abrir({ id: '7' });
    carregarModelo(http);
    fixture.detectChanges();

    const formula = el.querySelector<HTMLInputElement>('#formula')!;
    formula.value = '(l - 26';
    formula.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector('.editor .alert-danger')?.textContent).toContain('parênteses');
    expect(el.querySelector('.classe.ativa .bi-exclamation-triangle-fill')).not.toBeNull();

    clicar(el, 'src-button[tipo="submit"] button');
    fixture.detectChanges();
    http.expectNone(`${API}/esquadrias/7`);
    expect(el.querySelector('form > .alert-danger')?.textContent).toContain(
      'Há linhas com erro em Alumínio',
    );
  });

  it('nova esquadria: cabeçalho obrigatório e material na classe certa', () => {
    const { fixture, http, el } = abrir({});
    fixture.detectChanges();

    clicar(el, 'src-button[tipo="submit"] button');
    fixture.detectChanges();
    http.expectNone(`${API}/esquadrias`);
    expect(el.querySelector('#serie')?.classList).toContain('is-invalid');

    for (const [id, valor] of [
      ['codigo', 'jc9'],
      ['serie', 'suprema'],
      ['descricao', 'janela teste'],
    ]) {
      const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    }
    clicar(el, '.d-flex.flex-wrap.gap-2.mt-2 src-button button'); // Nova linha (Aluminio)
    fixture.detectChanges();

    const material = el.querySelector<HTMLInputElement>('#material')!;
    material.value = 'VLI06';
    material.dispatchEvent(new Event('change'));
    http.expectOne((r) => r.url === `${API}/materiais`).flush([vidro]);
    fixture.detectChanges();
    expect(el.querySelector('.editor .invalid-feedback')?.textContent).toContain(
      'não pertence a esta classe',
    );

    material.value = '20005';
    material.dispatchEvent(new Event('change'));
    http.expectOne((r) => r.url === `${API}/materiais`).flush([perfil]);
    fixture.detectChanges();
    const formula = el.querySelector<HTMLInputElement>('#formula')!;
    formula.value = 'L-26';
    formula.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    clicar(el, 'src-button[tipo="submit"] button');
    const corpo = http.expectOne(`${API}/esquadrias`).request.body;
    expect(corpo).toMatchObject({ codigo: 'JC9', serie: 'SUPREMA', descricao: 'JANELA TESTE' });
    expect(corpo.componentes).toEqual([
      expect.objectContaining({
        classe: 'AL',
        materialId: 10,
        quantidade: '1',
        uso: 'L',
        formula: 'L-26',
        angulo: '90/90',
      }),
    ]);
  });
});
