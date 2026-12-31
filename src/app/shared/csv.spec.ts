import { montarCsv } from './csv';

describe('montarCsv', () => {
  it('sai no formato do Excel em português', () => {
    expect(
      montarCsv([
        ['Obra', 'Valor'],
        ['São Bento', 1234.5],
        ['Vazio', null],
      ]),
    ).toBe('\uFEFFObra;Valor\r\nSão Bento;1234,5\r\nVazio;\r\n');
  });

  it('protege separador, aspas e texto que viraria fórmula', () => {
    expect(montarCsv([['A;B', 'Porta "X"', '=1+1', '-5']])).toBe(
      `\uFEFF"A;B";"Porta ""X""";'=1+1;'-5\r\n`,
    );
  });
});
