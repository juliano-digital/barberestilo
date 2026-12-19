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

## Supabase selecionado e migrations

O projeto Supabase Barberestilo tem a referência `qwygczhydygwjfcgihzn`. As duas migrations foram aplicadas em 18/12/2026. O arquivo `.env` local guarda a URL e a chave pública do projeto e é ignorado pelo Git; não compartilhe essa chave em commits ou capturas.

1. `202612180001_agenda.sql` criou serviços, profissionais, administradores, reservas, RLS e funções de consulta/cancelamento. Nenhum serviço, preço ou profissional fictício foi inserido.
2. `202612190001_business_configuration_and_schedules.sql` criou configurações, expediente semanal, horários individuais, bloqueios e as regras atuais de disponibilidade. `agenda_settings` tem o nome `Barberestilo` e fuso `America/Sao_Paulo`; contatos e horários continuam vazios.
3. As tabelas foram conferidas no Supabase com RLS ativo, e `agenda_public_settings()` retorna a configuração inicial. Serviços, profissionais e expedientes ainda precisam ser cadastrados para liberar reservas.
4. Preencha `agenda_business_hours` com os dias e minutos de expediente confirmados. Minutos são contados desde 00:00. Um registro opcional em `agenda_barber_hours` limita o horário individual; sem registro, o profissional herda o expediente geral. `agenda_blocked_times` representa bloqueios por profissional ou gerais.
5. Em Supabase Auth, crie e confirme a conta administrativa; depois substitua o placeholder de e-mail em `supabase/bootstrap_admin.sql` e execute-o no projeto.
6. Para rodar localmente em outro computador, copie `.env.example` para `.env.local` e preencha a URL e a chave pública do projeto Barberestilo.

A função de criação revalida serviço, profissional, janela de reservas, expediente, antecedência, duração e bloqueios no banco. A constraint de exclusão PostgreSQL em `agenda_bookings` impede horários sobrepostos simultâneos; conflitos retornam erro e a interface atualiza a disponibilidade. O banco conserva snapshots do serviço/preço no registro da reserva.

### Valores comerciais ainda necessários

O proprietário deve fornecer e confirmar: catálogo real (nomes, descrições, preços e durações), nomes/títulos dos profissionais, expediente semanal, horários individuais/folgas, telefone/WhatsApp, endereço/cidade, Instagram, política de cancelamento/reagendamento, prazo mínimo de antecedência, janela de agendamento, intervalo e buffer entre serviços, fotos oficiais, história/valores e textos legais. As opções de agendamento têm padrões técnicos configuráveis (30 minutos de intervalo, horizonte de 60 dias, antecedência e buffer zero); confirme-os antes de operar.

## Rotas

- `/`: apresentação e destaques conectados ao catálogo ativo.
- `/servicos` e `/profissionais`: listam apenas registros ativos do Supabase.
- `/sobre`, `/contato`, `/privacidade` e `/termos`: páginas institucionais transparentes sobre conteúdo que ainda depende do responsável.
- `/agendar`: fluxo de serviço, profissional, data, horários, nome e telefone; confirmação só aparece após persistência.
- `/admin`: login Supabase com validação de `agenda_is_admin`, leitura da agenda e cancelamento administrativo.
- Qualquer rota não reconhecida mostra a página 404.

Páginas são rotas do React Router com carregamento preguiçoso. O layout é responsivo, inclui foco visível, rótulos acessíveis, estados de carregamento/erro/vazio e respeita `prefers-reduced-motion`.

## Funcionalidades e pendências

**Implementado e conectado:** migrations aplicadas ao Supabase `qwygczhydygwjfcgihzn`, com tabelas e RLS; configuração inicial consultável pelo RPC público; site multipágina e identidade Barberestilo inspirada nas referências; catálogo público alimentado por registros ativos; reserva de visitante; consulta de disponibilidade; criação transacional e prevenção de conflito no PostgreSQL; login administrativo; lista e cancelamento de reservas; validação com Zod; cache/invalidação com TanStack Query.

**Aguardando configuração do proprietário:** serviços, preços, durações e profissionais reais; expediente semanal e individual; contatos e política de cancelamento; criação e concessão do primeiro usuário administrativo; revisão jurídica das políticas.

**Ainda planejado:** painel CRUD visual para serviços, profissionais e configurações; CMS completo, armazenamento e gerenciamento de fotos no Supabase Storage; cadastro/login e área do cliente; cancelamento/reagendamento pelo cliente; formulário de contato com backend antiabuso; auditoria de mudanças, métricas administrativas e avaliações; analytics/consentimento e notificações. Enquanto não existirem esses fluxos, não são apresentados como ativos.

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

O arquivo `robots.txt` permite rastreamento. A hospedagem de produção deve redirecionar rotas não encontradas ao `index.html` (fallback SPA), definir as variáveis públicas do Supabase e usar o domínio real no sitemap. Nenhum site foi publicado.

O TypeScript estrito e a suíte Vitest cobrem a compilação, funções de data/fuso e schemas de reserva/login; os 9 testes e `npm run build` passaram. As migrations foram aplicadas ao PostgreSQL remoto e as tabelas, o RLS e o RPC de configurações foram verificados. Ainda falta testar um agendamento ponta a ponta com serviços, profissionais e expediente reais. Não existe script de lint dedicado. O SQL não substitui auditoria independente de RLS nem revisão jurídica.
