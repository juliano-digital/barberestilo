import { useLocation } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import { businessConfig } from '../lib/business';

export default function LegalPage() {
  const { pathname } = useLocation();
  const privacy = pathname === '/privacidade';
  return <>
    <PageMeta title={privacy ? 'Privacidade' : 'Termos de uso'} description={privacy ? 'Informações sobre os dados necessários ao agendamento e os pontos que o estabelecimento precisa completar.' : 'Informações de uso da agenda online e regras comerciais que precisam ser confirmadas pelo estabelecimento.'} />
    <section className="page-hero page-hero-legal"><p className="eyebrow"><span /> {privacy ? 'TRANSPARÊNCIA' : 'INFORMAÇÕES DE USO'}</p><h1>{privacy ? <>Política de<br /><em>privacidade.</em></> : <>Termos de<br /><em>uso.</em></>}</h1><p>Documento-base para {businessConfig.name}; precisa ser revisado pelo responsável antes da publicação.</p></section>
    <article className="legal-content section-wrap">{privacy ? <><h2>Dados usados no agendamento</h2><p>O fluxo atual solicita nome, telefone e uma observação opcional para criar e organizar a reserva. A operação é enviada ao Supabase configurado pelo responsável. O e-mail não é solicitado no agendamento como visitante.</p><h2>Finalidade e acesso</h2><p>As informações são usadas para identificar e administrar o atendimento. O banco deve permanecer com as políticas de Row Level Security da migration; contas administrativas precisam ser autorizadas explicitamente por um operador confiável.</p><h2>O que falta completar</h2><p>O responsável deve informar a identidade do controlador, canal para solicitações dos titulares, prazos de retenção, procedimento de exclusão e detalhes do provedor/infraestrutura antes de publicar esta política. Este texto não substitui revisão jurídica.</p></> : <><h2>Uso da agenda online</h2><p>Uma reserva só é confirmada após a resposta de persistência da operação no banco. A disponibilidade é consultada novamente no momento de salvar, e horários simultâneos conflitantes são protegidos no PostgreSQL.</p><h2>Regras comerciais</h2><p>Políticas de cancelamento, reagendamento, atrasos, pagamentos, preços e horários devem ser fornecidas e aprovadas pelo estabelecimento. Não há pagamentos online habilitados neste sistema.</p><h2>Informações do negócio</h2><p>O endereço, cidade, telefone, canais de contato, funcionamento e demais dados operacionais precisam ser configurados pelo responsável antes de disponibilizar o serviço ao público.</p></>}</article>
  </>;
}
