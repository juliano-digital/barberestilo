# PWA da Barberestilo

A aplicação existente continua em React, Vite, TypeScript, React Router e Supabase. O PWA acrescenta manifest, ícones derivados do logo original, service worker e avisos de instalação/atualização; não substitui as rotas ou os fluxos já existentes.

## Publicação na Cloudflare Pages

- Diretório do projeto: raiz do repositório.
- Comando de build: `npm run build`.
- Diretório de saída: `dist`.
- Runtime de build: Node.js 22.12 ou superior, conforme `engines` no `package.json`.
- Mantenha as variáveis de ambiente públicas do Supabase já usadas pelo projeto configuradas no ambiente de build da Pages.
- Use HTTPS. O Service Worker só é habilitado em contexto seguro; localhost também pode ser usado nos testes.
- O arquivo `public/_headers` é copiado para `dist` e define MIME/cache para `manifest.webmanifest`, `sw.js` e chunks do Workbox.
- Não crie `404.html` na raiz de `dist`: a Pages usa `index.html` como fallback de SPA quando não existe `404.html` na raiz, mantendo atualizações de rotas React Router.
- Nenhum projeto Cloudflare foi criado ou alterado e nada foi publicado.

O link do manifest e o ícone Apple usam `%BASE_URL%`; `start_url`, `scope` e os ícones do manifest são relativos ao próprio manifest. Isso mantém os recursos PWA alinhados à base configurada pelo Vite. A implantação padrão deste projeto é na raiz do domínio da Pages.
Uma build de verificação com `--base=/test-app/` confirmou o prefixo no manifest, no ícone Apple, no registro/escopo do Service Worker, no `BrowserRouter`, no logo e nos assets CSS estáticos. Para publicar deliberadamente sob um subpath na Pages, acrescente ao `public/_headers` as regras correspondentes ao prefixo; o arquivo atual cobre a implantação padrão na raiz.

## Instalar no Android

Abra a versão HTTPS no Chrome ou em outro navegador compatível. Quando o navegador emitir `beforeinstallprompt`, a interface mostrará “Instalar”; o botão abre o diálogo nativo. Se o convite não aparecer, use o menu do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”. O convite personalizado só aparece quando o navegador permite e pode ser dispensado.

## Instalar no iPhone ou iPad

Abra o endereço no Safari, toque em **Compartilhar**, escolha **Adicionar à Tela de Início** e confirme em **Adicionar**. O site mostra estas instruções, mas não tenta iniciar a instalação automaticamente.

## Offline, Supabase e atualizações

O Workbox pré-armazena somente arquivos estáticos gerados no build — HTML, JavaScript, CSS, fontes e imagens/ícones locais — e usa a casca `index.html` como fallback de navegação SPA. Não há cache em tempo de execução de chamadas de API, respostas Supabase, autenticação, tokens, sessões ou dados de usuários. Portanto, a interface local pode abrir sem rede, mas login, catálogo remoto, disponibilidade e reservas continuam dependendo da conexão.

Uma versão nova aguarda no Service Worker até a pessoa escolher **Atualizar agora**. O recarregamento é iniciado apenas após esse clique; o aviso recomenda salvar/enviar formulários primeiro. **Mais tarde** mantém a versão em uso e adia a atualização.

## Validar em desenvolvimento e produção local

1. Execute `npm ci`, `npm test` e `npm run build`.
2. Rode `npm run preview` e abra a URL HTTPS/local indicada.
3. No Chrome DevTools, abra **Application → Manifest** e confirme nome, display, cores e ícones; em **Application → Service Workers**, confira o registro e o escopo.
4. Teste uma rota interna, como `/servicos`, recarregando a página. Em **Application → Service Workers**, use **Update** para simular uma atualização e confirme que a página só recarrega após a escolha.
5. Para teste offline, desligue a rede no DevTools e confira a casca e os arquivos estáticos; confirme também que operações dependentes do Supabase não são apresentadas como disponíveis.
6. Use Lighthouse para **Performance**, **Acessibilidade**, **Boas práticas** e **SEO**. A auditoria PWA dedicada do Lighthouse foi depreciada; a verificação de instalação/manifest/service worker está em DevTools → Application.
7. A elegibilidade e a interface nativa de instalação precisam ser verificadas em um Android/Chrome real e em um iPhone/Safari real; navegador de desktop não reproduz todos os fluxos móveis.

## Dependência e auditoria

A única dependência direta nova é `vite-plugin-pwa` (de desenvolvimento); ela fornece Workbox e integra o registro React ao build do Vite. Não foi adicionada dependência ao campo `dependencies`; o build inclui o cliente Workbox necessário para registrar e atualizar o Service Worker.

Na instalação desta revisão, `npm audit` reportou quatro avisos moderados no toolchain de build transitivo (`glob`, `minimatch` e `workbox-build` 7.4.1): [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) e [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4). `npm audit fix --dry-run` não encontrou correção sem mudança incompatível, e `npm audit --omit=dev` reportou zero vulnerabilidades de produção. Não foi aplicado `npm audit fix --force`, pois o downgrade sugerido pelo registry não satisfaz o peer do plugin atual compatível com Vite 8; reavalie esses alertas quando o upstream publicar versões corrigidas.

## Referências oficiais

- [Vite PWA — integração React](https://vite-pwa-org.netlify.app/frameworks/react)
- [Vite PWA — precache do Service Worker](https://vite-pwa-org.netlify.app/guide/service-worker-precache)
- [Registry npm — vite-plugin-pwa](https://registry.npmjs.org/vite-plugin-pwa/latest)
- [Cloudflare Pages — configuração e fallback SPA](https://developers.cloudflare.com/pages/configuration/serving-pages/)
- [Cloudflare Pages — headers](https://developers.cloudflare.com/pages/configuration/headers/)
- [Apple — adicionar um site à tela inicial do iPhone](https://support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios)
- [Chrome DevTools — Progressive Web Apps](https://developer.chrome.com/docs/devtools/progressive-web-apps)
- [Chrome — manifest e instalabilidade](https://developer.chrome.com/docs/lighthouse/pwa/installable-manifest)
