// Producao: a API responde no mesmo endereco do site, em /api.
// Se ela ficar em outro dominio, troque pela URL completa e libere a origem em CORS_ORIGIN no backend.
export const environment = {
  production: true,
  apiUrl: '/api',
};
