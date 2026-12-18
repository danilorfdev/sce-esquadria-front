import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MaterialForm } from './material-form';

const API = 'http://localhost:3000/api';

function criar(params: Record<string, string> = {}) {
  TestBed.configureTestingModule({
    imports: [MaterialForm],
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
  const fixture = TestBed.createComponent(MaterialForm);
  const http = TestBed.inject(HttpTestingController);
  // Lista de fornecedores: so os marcados como fornecedor aparecem.
  http.expectOne(`${API}/clientes`).flush([
    { id: 7, nome: 'Distribuidora Vidro', fornecedor: true },
    { id: 8, nome: 'Só cliente', fornecedor: false },
  ]);
  fixture.detectChanges();
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

function digitar(el: HTMLElement, id: string, valor: string): void {
  const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
  campo.value = valor;
  campo.dispatchEvent(new Event('input'));
}

describe('MaterialForm', () => {
  it('novo/03 abre em vidro e envia só o detalhe de chapa', () => {
    const { fixture, http, el } = criar({ grupo: '03' });

    expect(el.querySelector('#espessuraMm')).not.toBeNull();
    expect(el.querySelector('#comprimentoBarraMm')).toBeNull();
    expect(el.textContent).toContain('1234 mm vira 1240 mm');

    digitar(el, 'codigo', 'vd08');
    digitar(el, 'descricao', 'vidro incolor 8mm');
    digitar(el, 'espessuraMm', '8');
    digitar(el, 'valorM2', '145.5');
    digitar(el, 'larguraMm', '3210');
    digitar(el, 'alturaMm', '2200');
    digitar(el, 'arredondamentoCm', '5');

    el.querySelector<HTMLButtonElement>('src-button[tipo="submit"] button')!.click();
    fixture.detectChanges();

    const pedido = http.expectOne(`${API}/materiais`);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toEqual({
      grupo: '03',
      codigo: 'VD08',
      descricao: 'VIDRO INCOLOR 8MM',
      unidade: null,
      valorNatural: 0,
      ipiPercentual: 0,
      ativo: true,
      observacoes: null,
      fornecedores: [],
      equivalencias: [],
      chapa: {
        larguraMm: 3210,
        alturaMm: 2200,
        espessuraMm: 8,
        valorM2: 145.5,
        arredondamentoCm: 5,
        rotaciona: false,
      },
    });
  });

  it('não envia vidro sem espessura e mostra o erro no campo', () => {
    const { fixture, http, el } = criar({ grupo: '03' });
    digitar(el, 'codigo', 'VD');
    digitar(el, 'descricao', 'Vidro');
    digitar(el, 'larguraMm', '3210');
    digitar(el, 'alturaMm', '2200');

    el.querySelector<HTMLButtonElement>('src-button[tipo="submit"] button')!.click();
    fixture.detectChanges();

    http.expectNone(`${API}/materiais`);
    expect(el.querySelector('#espessuraMm')?.classList).toContain('is-invalid');
  });

  it('perfil por metro (seção P) exige o valor do metro', () => {
    const { fixture, http, el } = criar();
    digitar(el, 'codigo', 'SU-001');
    digitar(el, 'descricao', 'Trilho');
    digitar(el, 'pesoMetroKg', '0.512');
    const secao = el.querySelector<HTMLSelectElement>('#tipoSecao')!;
    secao.value = 'P';
    secao.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    el.querySelector<HTMLButtonElement>('src-button[tipo="submit"] button')!.click();
    fixture.detectChanges();
    http.expectNone(`${API}/materiais`);
    expect(el.querySelector('#valorMetro')?.classList).toContain('is-invalid');

    digitar(el, 'valorMetro', '35');
    el.querySelector<HTMLButtonElement>('src-button[tipo="submit"] button')!.click();
    const corpo = http.expectOne(`${API}/materiais`).request.body;
    expect(corpo.perfil).toMatchObject({ tipoSecao: 'P', valorMetro: 35, pesoMetroKg: 0.512 });
    expect(corpo.chapa).toBeUndefined();
  });

  it('na edição trava grupo e código e não os envia no PATCH', () => {
    const { fixture, http, el } = criar({ id: '5' });
    http.expectOne(`${API}/materiais/5`).flush({
      id: 5,
      grupo: '02',
      codigo: 'PAR-13',
      codigoAntigo: '02PAR-13',
      descricao: 'PARAFUSO',
      unidade: 'PC',
      valorNatural: 12,
      ipiPercentual: 5,
      ativo: true,
      observacoes: null,
      perfil: null,
      chapa: null,
      acessorio: { id: 1, embalagem: 'CX', qtdEmbalagem: 100, medidaEmMm: false },
      fornecedores: [
        {
          id: 1,
          fornecedorId: 7,
          codigoNoFornecedor: 'X1',
          prioridade: 1,
          fornecedor: { id: 7, nome: 'Distribuidora Vidro' },
        },
      ],
      equivalencias: [],
    });
    fixture.detectChanges();

    expect(el.querySelector<HTMLInputElement>('#codigo')!.disabled).toBe(true);
    expect(el.textContent).toContain('Importado do SCE antigo: 02PAR-13');
    expect(el.querySelector<HTMLInputElement>('#grupo01')!.disabled).toBe(true);
    expect(el.querySelector<HTMLSelectElement>('#forn0')!.selectedOptions[0].textContent).toContain(
      'Distribuidora Vidro',
    );

    el.querySelector<HTMLButtonElement>('src-button[tipo="submit"] button')!.click();
    const pedido = http.expectOne(`${API}/materiais/5`);
    expect(pedido.request.method).toBe('PATCH');
    expect(pedido.request.body.grupo).toBeUndefined();
    expect(pedido.request.body.codigo).toBeUndefined();
    expect(pedido.request.body.acessorio).toEqual({
      embalagem: 'CX',
      qtdEmbalagem: 100,
      medidaEmMm: false,
    });
    expect(pedido.request.body.fornecedores).toEqual([
      { fornecedorId: 7, codigoNoFornecedor: 'X1' },
    ]);
  });
});
