# Agenda Barbearia

Sistema de agendamento responsivo em React e TypeScript. O front-end roda com Node.js/Vite e usa o Supabase pela biblioteca JavaScript para salvar reservas, consultar horários e autenticar o painel. Não há servidor Express, SQLite, Python ou dependências Python.

## Executar localmente

Requisitos: Node.js 22.12+ e npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

No Windows PowerShell, copie o arquivo com:

```powershell
Copy-Item .env.example .env.local
```

Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com a URL e a chave pública/anon do projeto Supabase. `VITE_BUSINESS_NAME` é opcional. Não use a chave `service_role` no navegador.

## Configurar o Supabase

1. Crie ou escolha um projeto Supabase.
2. No SQL Editor, execute `supabase/migrations/202612180001_agenda.sql` uma vez. Ela cria o catálogo, agenda, regras de acesso e funções de disponibilidade/reserva; a restrição do banco impede dois agendamentos simultâneos para o mesmo profissional e horário.
3. Em **Authentication > Users**, crie e confirme o usuário que administrará a barbearia.
4. Abra `supabase/bootstrap_admin.sql`, substitua `seu-email@exemplo.com` pelo e-mail desse usuário e execute o script no SQL Editor. Novos cadastros públicos não são oferecidos.
5. Inicie o aplicativo com `npm run dev` e entre na **Área do barbeiro** com esse e-mail e senha.

O banco remoto aplica RLS: visitantes podem ler apenas o catálogo ativo, criar uma reserva pela função validada e consultar disponibilidade. A agenda de clientes só pode ser lida e alterada por uma conta autorizada em `agenda_admins`.

## Testes e publicação

```bash
npm test
npm run build
npm run preview
```

O resultado de produção fica em `dist/` e pode ser publicado em um host estático como Cloudflare Pages, Netlify ou Vercel. Configure as mesmas variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e, se desejar, `VITE_BUSINESS_NAME` nas variáveis de ambiente do host antes de executar o build.

## Ajustes

- Serviços e valores iniciais: tabela `agenda_services` na migração SQL.
- Profissionais iniciais: tabela `agenda_barbers` na migração SQL.
- Expediente, intervalo e regras de data: funções SQL da migração. O padrão é segunda a sábado, das 9h às 19h, com intervalos de 30 minutos e agenda aberta por 60 dias.
- Fuso horário: `America/Sao_Paulo` nas funções de reserva e disponibilidade.
