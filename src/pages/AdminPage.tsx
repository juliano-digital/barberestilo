import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, ArrowRight, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { hasAdminSession, signInAdmin, signOutAdmin } from '../lib/agenda';
import { isSupabaseConfigured } from '../lib/supabase';
import { adminLoginSchema, type AdminLoginValues } from '../lib/validation';
import { businessConfig } from '../lib/business';
import PageMeta from '../components/PageMeta';
import AdminWorkspace from './admin/AdminWorkspace';

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState('');
  const sessionQuery = useQuery({ queryKey: ['admin-session'], queryFn: hasAdminSession, enabled: isSupabaseConfigured, retry: false });
  const loginForm = useForm<AdminLoginValues>({ resolver: zodResolver(adminLoginSchema), defaultValues: { email: '', password: '' } });
  const loginMutation = useMutation({
    mutationFn: ({ email, password }: AdminLoginValues) => signInAdmin(email, password),
    onSuccess: async () => {
      loginForm.reset({ email: loginForm.getValues('email'), password: '' });
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: ['admin-session'] });
    },
    onError: (error: unknown) => setActionError(error instanceof Error ? error.message : 'Não foi possível entrar.'),
  });
  async function submitLogin(values: AdminLoginValues) {
    await loginMutation.mutateAsync({ email: values.email.trim(), password: values.password });
  }
  async function logout() {
    try {
      await signOutAdmin();
      await queryClient.invalidateQueries({ queryKey: ['admin-session'] });
      await Promise.all([
        queryClient.removeQueries({ queryKey: ['admin-bookings'] }),
        queryClient.removeQueries({ queryKey: ['admin-services'] }),
        queryClient.removeQueries({ queryKey: ['admin-professionals'] }),
        queryClient.removeQueries({ queryKey: ['admin-site-sections'] }),
        queryClient.removeQueries({ queryKey: ['admin-settings'] }),
      ]);
      setActionError('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível encerrar a sessão.');
    }
  }
  return <>
    <PageMeta title="Área administrativa" description="Gerencie agenda, conteúdo do site, serviços, profissionais e configurações da Barberestilo." />
    <section className="admin-page-heading"><Link to="/" className="admin-back-link"><ArrowLeft size={16} /> Voltar ao site</Link><p className="eyebrow dark-eyebrow">{businessConfig.name.toUpperCase()} · ÁREA RESTRITA</p><h1>Painel <em>administrativo.</em></h1></section>
    <section className="admin-page-wrap section-wrap">
      {!isSupabaseConfigured ? <div className="admin-config-message"><ShieldCheck size={24} /><h2>Conexão ainda não configurada</h2><p>Preencha as variáveis públicas do Supabase em `.env.local` para habilitar a autenticação administrativa.</p></div>
        : sessionQuery.isPending ? <div className="admin-config-message" role="status"><span className="spinner" /> Verificando a sessão…</div>
        : sessionQuery.isError ? <div className="admin-config-message"><h2>Não foi possível verificar a sessão</h2><p>Tente recarregar depois de confirmar a configuração do Supabase.</p></div>
        : !sessionQuery.data ? <div className="admin-login-card"><span className="admin-login-icon"><UserRound size={22} /></span><p className="eyebrow dark-eyebrow">ACESSO RESTRITO</p><h2>Entre no painel.</h2><p>Acesso disponível apenas para contas autorizadas no banco.</p><form onSubmit={loginForm.handleSubmit(submitLogin)} noValidate><label className="field-new"><span>E-mail</span><input type="email" autoComplete="username" aria-invalid={Boolean(loginForm.formState.errors.email)} {...loginForm.register('email')} />{loginForm.formState.errors.email && <small className="field-error">{loginForm.formState.errors.email.message}</small>}</label><label className="field-new"><span>Senha</span><input type="password" autoComplete="current-password" aria-invalid={Boolean(loginForm.formState.errors.password)} {...loginForm.register('password')} />{loginForm.formState.errors.password && <small className="field-error">{loginForm.formState.errors.password.message}</small>}</label>{actionError && <div className="booking-feedback error" role="alert">{actionError}</div>}<button className="button button-gold" type="submit" disabled={loginMutation.isPending}>{loginMutation.isPending ? 'Validando…' : <>Entrar <ArrowRight size={16} /></>}</button></form></div>
        : <AdminWorkspace onLogout={() => { void logout(); }} />}
    </section>
  </>;
}
