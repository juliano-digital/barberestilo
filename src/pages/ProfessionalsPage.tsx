import { useQuery } from '@tanstack/react-query';
import { ArrowRight, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import { loadCatalog } from '../lib/agenda';

export default function ProfessionalsPage() {
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  const barbers = catalog.data?.barbers ?? [];
  return <>
    <PageMeta title="Profissionais" description="Conheça os profissionais ativos no catálogo da Barberestilo." />
    <section className="page-hero page-hero-team"><p className="eyebrow"><span /> QUEM VAI CUIDAR DO SEU VISUAL</p><h1>Seu estilo merece<br /><em>boas mãos.</em></h1><p>Escolha um profissional disponível no momento de reservar seu horário.</p><Link className="button button-gold" to="/agendar">Agendar com a equipe <ArrowRight size={17} /></Link></section>
    <section className="content-section section-wrap"><div className="content-title-row"><div><p className="eyebrow dark-eyebrow">EQUIPE BARBERESTILO</p><h2>Profissionais.</h2></div><UserRound className="section-ornament" size={38} strokeWidth={1.2} /></div>
      {catalog.isPending ? <div className="catalog-message" role="status">Carregando profissionais…</div> : catalog.isError ? <div className="empty-catalog"><h3>Perfis indisponíveis</h3><p>Os perfis serão carregados quando a conexão com o Supabase estiver configurada.</p></div> : barbers.length ? <div className="professional-grid">{barbers.map((barber, index) => <article className="professional-card" key={barber.id}><div className={`professional-image tone-${index % 3}`}><span className="professional-initials">{barber.initials}</span><span className="professional-index">BARBER · {String(index + 1).padStart(2, '0')}</span></div><div className="professional-copy"><h3>{barber.name}</h3><p>{barber.title}</p><Link to={`/agendar?profissional=${encodeURIComponent(barber.id)}`} className="text-link">Ver horários <ArrowRight size={15} /></Link></div></article>)}</div> : <div className="empty-catalog"><h3>Equipe em atualização</h3><p>Os perfis reais dos profissionais ainda precisam ser cadastrados no Supabase. Não exibimos nomes, fotos ou credenciais de demonstração.</p></div>}
    </section>
  </>;
}
