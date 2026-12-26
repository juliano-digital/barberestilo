# Barberestilo

Aplicação web multipágina para apresentar a Barberestilo e receber reservas online. O projeto permanece isolado no repositório `agenda-barbearia`; não depende nem compartilha dados com o sistema Barbearia8.

## Stack e versões instaladas

- React 19.3.1, TypeScript 7.1.2 e Vite 8.4.4.
- Supabase JavaScript 2.119.2 e PostgreSQL no Supabase.
- React Router 7.18.8, React Hook Form 7.94.0, Zod 4.6.7 e TanStack Query 5.108.9.
- Tailwind CSS 4.3.5, plugin Vite 4.3.5 e Lucide React 1.94.0.
- Node.js 22.12+ e npm. Não há SQLite nem dependências Python.

## Executar localmente

```bash
npm ci
cp .env.example .env.local
npm run dev
```

No Windows PowerShell, use `Copy-Item .env.example .env.local`. O site abre na URL indicada pelo Vite.

Preencha `.env.local` apenas com credenciais públicas e dados comerciais confirmados:

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_BUSINESS_NAME=Barberestilo
VITE_BUSINESS_PHONE=
VITE_BUSINESS_ADDRESS=
VITE_BUSINESS_CITY=
VITE_BUSINESS_INSTAGRAM=
```

As variáveis `VITE_*` entram no bundle público. Use somente a URL do seu projeto Barberestilo e a chave `anon`/`public`; nunca use `service_role`. Para gerar o link de WhatsApp, configure o número no formato internacional completo, por exemplo `+55` seguido do DDD e do número; um telefone configurado sem esse formato pode gerar apenas um link de ligação. A marca e os contatos também podem vir do RPC público depois que as migrations forem aplicadas. Sem dados de contato configurados, o site não cria links de WhatsApp, endereço ou perfil social.

### Provador Banuba

O fluxo mantém as três referências masculinas (Degradê baixo, Clássico curto e Texturizado) e a simulação local ilustrativa. A conexão Banuba só é exibida quando `VITE_BANUBA_HAIRSTYLE_EMBED_URL` contém uma URL HTTPS de embed oficial fornecida e aprovada pela Banuba. O campo é público; não inclua token, chave de API nem segredo nele. O domínio deve permitir uso em `iframe` e câmera delegada. A [página oficial do Virtual Hairstyle Try-On](https://www.banuba.com/virtual-hairstyle-try-on) descreve processamento em nuvem para a experiência web.

No modo Banuba, a experiência externa só é carregada após a pessoa escolher explicitamente “Concordo e abrir Banuba”. A página informa que a câmera será disponibilizada ao serviço externo para processamento em nuvem. O site não abre a câmera nem carrega o domínio Banuba antes desse aceite. A prévia local segue como alternativa separada, executada no dispositivo. O catálogo e o estilo selecionado aqui não são enviados ao embed: a correspondência dos três cortes e os assets devem ser configurados e aprovados no SDK/serviço Banuba antes de ativar a URL. A [documentação pública do widget TINT](https://tintvto.com/docs/introduction.html) cobre acessórios e exige Merchant ID/token, portanto não é substituto do Hair AI escolhido. A documentação pública não fornece o pacote/artefato específico nem o preço da integração completa de penteados; nenhum token, modelo licenciado ou URL foi configurado neste repositório.

## Supabase selecionado e migrations

O projeto Supabase Barberestilo tem a referência `qwygczhydygwjfcgihzn`. As duas migrations foram aplicadas em 18/12/2026. O arquivo `.env` local guarda a URL e a chave pública do projeto e é ignorado pelo Git; não compartilhe essa chave em commits ou capturas.

1. `202612180001_agenda.sql` criou serviços, profissionais, administradores, reservas, RLS e funções de consulta/cancelamento. Nenhum serviço, preço ou profissional fictício foi inserido.
2. `202612190001_business_configuration_and_schedules.sql` criou configurações, expediente semanal, horários individuais, bloqueios e as regras atuais de disponibilidade. `agenda_settings` tem o nome `Barberestilo` e fuso `America/Sao_Paulo`; contatos e horários continuam vazios.
3. As tabelas foram conferidas no Supabase com RLS ativo, e `agenda_public_settings()` retorna a configuração inicial. Serviços, profissionais e expedientes ainda precisam ser cadastrados para liberar reservas.
4. Preencha `agenda_business_hours` com os dias e minutos de expediente confirmados. Minutos são contados desde 00:00. Um registro opcional em `agenda_barber_hours` limita o horário individual; sem registro, o profissional herda o expediente geral. `agenda_blocked_times` representa bloqueios por profissional ou gerais.
5. Em Supabase Auth, crie e confirme a conta administrativa; depois substitua o placeholder de e-mail em `supabase/bootstrap_admin.sql` e execute-o no projeto.
6. Para rodar localmente em outro computador, copie `.env.example` para `.env.local` e preencha a URL e a chave pública do projeto Barberestilo.
7. A migration `202612200001_admin_cms_and_catalog.sql` está preparada localmente e **não foi aplicada**. Para habilitar o CMS, abra o SQL Editor do projeto Barberestilo, confira que as duas migrations anteriores estão aplicadas e execute o conteúdo desse arquivo. Ela adiciona campos editáveis, seções CMS, permissões de catálogo e o bucket Storage de imagens; não cria preços, contatos, profissionais ou horários comerciais.

A função de criação revalida serviço, profissional, janela de reservas, expediente, antecedência, duração e bloqueios no banco. A constraint de exclusão PostgreSQL em `agenda_bookings` impede horários sobrepostos simultâneos; conflitos retornam erro e a interface atualiza a disponibilidade. O banco conserva snapshots do serviço/preço no registro da reserva.

### Valores comerciais ainda necessários

O proprietário deve fornecer e confirmar: catálogo real (nomes, descrições, preços e durações), nomes/títulos dos profissionais, expediente semanal, horários individuais/folgas, telefone/WhatsApp, endereço/cidade, Instagram, política de cancelamento/reagendamento, prazo mínimo de antecedência, janela de agendamento, intervalo e buffer entre serviços, fotos oficiais, história/valores e textos legais. As opções de agendamento têm padrões técnicos configuráveis (30 minutos de intervalo, horizonte de 60 dias, antecedência e buffer zero); confirme-os antes de operar.

## Rotas

- `/`: apresentação e destaques conectados ao catálogo ativo.
- `/servicos` e `/profissionais`: listam apenas registros ativos do Supabase.
- `/sobre`, `/contato`, `/privacidade` e `/termos`: páginas institucionais transparentes sobre conteúdo que ainda depende do responsável.
- `/agendar`: fluxo de serviço, profissional, data, horários, nome e telefone; confirmação só aparece após persistência.
- `/admin`: login Supabase com validação de `agenda_is_admin`; após a migration do CMS, também oferece agenda, edição de conteúdo, serviços, profissionais e configurações.
- Qualquer rota não reconhecida mostra a página 404.

Páginas são rotas do React Router com carregamento preguiçoso. O layout é responsivo, inclui foco visível, rótulos acessíveis, estados de carregamento/erro/vazio e respeita `prefers-reduced-motion`.

## PWA

O projeto inclui manifest instalável, ícones derivados do logo Barberestilo, service worker com precache somente de arquivos estáticos e avisos de instalação/atualização. Veja [`docs/PWA.md`](docs/PWA.md) para configurar a Cloudflare Pages e validar Android, iOS, modo offline e atualização.

## Funcionalidades e pendências

**Implementado no código:** área `/admin` com abas para agenda, CMS, serviços, profissionais e configurações; texto simples, títulos, subtítulos, imagens, CTAs, metadados SEO e publicação de seções persistidos no Supabase; upload de imagens públicas JPEG/PNG/WebP até 5 MB; catálogo editável com ativação/arquivamento; expediente e regras de reserva editáveis. Páginas públicas consultam o conteúdo publicado e preservam fallbacks durante a configuração.

**Já conectado segundo o estado anterior do projeto:** migrations originais da agenda e da configuração de horários, consulta de catálogo, disponibilidade e reservas no Supabase `qwygczhydygwjfcgihzn`, login administrativo, lista e cancelamento de reservas. A nova migration CMS permanece pendente até execução manual no SQL Editor.

**Aguardando configuração do proprietário:** executar manualmente a migration do CMS; preencher serviços, preços, durações, perfis e fotos reais; confirmar expediente semanal/individual, contatos, política de cancelamento e textos legais; criar e autorizar o primeiro usuário administrativo.

**Ainda planejado:** gestão visual de horários individuais e bloqueios; cadastro/login e área do cliente; cancelamento/reagendamento pelo cliente; formulário de contato com backend antiabuso; auditoria de mudanças, métricas administrativas e avaliações; analytics/consentimento e notificações. Enquanto não existirem esses fluxos, não são apresentados como ativos.

As imagens em `public/images/` são fotografias ilustrativas encontradas por busca de imagens, não retratos da equipe nem do local. Verifique os direitos de uso e substitua-as por fotos próprias ou assets com licença confirmada antes de publicar. Depoimentos, endereço, horários, perfis, avaliações e resultados financeiros não são inventados nem exibidos.
As URLs de origem e os usos planejados das fotos estão listados em [`docs/ASSETS.md`](docs/ASSETS.md).

## Testes, build, SEO e publicação

```bash
npm test
npm run build
npm run preview
```

Para gerar `public/sitemap.xml`, informe o domínio oficial HTTPS; o comando falha intencionalmente se não houver domínio real:

```bash
SITE_URL=https://seu-dominio-oficial.example npm run seo:sitemap
```

O arquivo `robots.txt` permite rastreamento. O Barberestilo está conectado ao Cloudflare Pages pelo GitHub; um push em `main` inicia o build (`npm run build`, saída `dist`) e a publicação. O ambiente precisa manter as variáveis públicas do Supabase e usar o domínio real no sitemap.

Validação local desta revisão: `npm test` passou com 13 testes; `npm run build` passou com TypeScript e Vite. O Vite emitiu um aviso não bloqueante de chunk principal acima de 500 kB. O seed da migration foi conferido (27 seções com 19 valores por tupla) e `git diff --check` passou. A migration CMS não foi executada no Supabase remoto; o agendamento ponta a ponta ainda depende de serviços, profissionais e expediente reais. Não existe script de lint dedicado, e esta revisão local não substitui teste da migration no banco nem auditoria independente de RLS ou revisão jurídica.
