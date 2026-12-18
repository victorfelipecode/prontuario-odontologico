// Service worker mínimo: deixa a página abrir sem internet depois da primeira visita.
// Rede primeiro, cache como reserva (assim uma versão nova do site vale assim que houver internet).
// Troque o número em NOME_CACHE a cada publicação que mude a lista de arquivos.
const NOME_CACHE = 'clinica-exemplo-v4';

const ARQUIVOS = [
  './',
  'index.html',
  'styles.css',
  'print.css',
  'js/app.js',
  'js/config.js',
  'js/core/alertas.js',
  'js/core/equipe.js',
  'js/core/gravacao.js',
  'js/core/indice.js',
  'js/core/odonto.js',
  'js/core/pasta.js',
  'js/core/perfis.js',
  'js/core/prontuario.js',
  'js/core/rascunho-oferta.js',
  'js/core/schema.js',
  'js/core/validacao.js',
  'js/fb/equipe.js',
  'js/fb/repo.js',
  'js/fb/sdk.js',
  'js/fb/sessao.js',
  'js/ui/alertas-ui.js',
  'js/ui/arquivo.js',
  'js/ui/estado.js',
  'js/ui/form.js',
  'js/ui/impressao.js',
  'js/ui/nuvem.js',
  'js/ui/odontograma.js',
  'js/ui/pasta.js',
  'js/ui/rascunho.js',
  'js/ui/tabelas.js',
  'js/ui/tela-equipe.js',
  'js/ui/tela-pacientes.js',
  'js/ui/tela-perfis.js',
  'js/ui/termo.js',
];

// SDK do Firebase (só leitura de arquivos; os dados do banco e do login nunca passam por aqui).
const PREFIXO_SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';

self.addEventListener('install', (ev) => {
  ev.waitUntil(
    caches.open(NOME_CACHE)
      .then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('clinica-exemplo-') && n !== NOME_CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

function deveCuidar(req) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) return !url.pathname.startsWith('/__/');
  // Cross-origin: só os arquivos do SDK (para a nuvem carregar sem internet). Firestore, Auth e
  // googleapis (dados e login) ficam de fora: passam direto, sem cache.
  return req.url.startsWith(PREFIXO_SDK);
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (!deveCuidar(req)) return;
  ev.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(NOME_CACHE).then((c) => c.put(req, copia)).catch(() => {});
        }
        return resp;
      })
      .catch(async () => {
        const guardado = await caches.match(req, { ignoreSearch: true });
        if (guardado) return guardado;
        if (req.mode === 'navigate') return (await caches.match('index.html')) ?? Response.error();
        return Response.error();
      }),
  );
});
