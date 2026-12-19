import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock3, Scissors } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import { loadCatalog } from '../lib/agenda';

const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);

export default function ServicesPage() {
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  const services = catalog.data?.services ?? [];
  return <>
    <PageMeta title="Serviços" description="Veja os serviços ativos e suas durações e preços cadastrados no catálogo da Barberestilo." />
    <section className="page-hero page-hero-services"><p className="eyebrow"><span /> NOSSO CATÁLOGO</p><h1>O cuidado certo<br /><em>para o seu estilo.</em></h1><p>Serviços, valores e tempos exibidos são lidos do catálogo conectado à agenda.</p><Link className="button button-gold" to="/agendar">Escolher horário <ArrowRight size={17} /></Link></section>
    <section className="content-section section-wrap"><div className="content-title-row"><div><p className="eyebrow dark-eyebrow">SERVIÇOS DISPONÍVEIS</p><h2>Escolha o seu.</h2></div><Scissors className="section-ornament" size={40} strokeWidth={1.2} /></div>
      {catalog.isPending ? <div className="catalog-message" role="status">Carregando catálogo…</div> : catalog.isError ? <div className="empty-catalog"><h3>Catálogo indisponível</h3><p>Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para buscar serviços reais do Supabase.</p></div> : services.length ? <div className="service-list">{services.map((service, index) => <article className="service-row" key={service.id}><span className="service-row-number">{String(index + 1).padStart(2, '0')}</span><div><h3>{service.name}</h3><p>{service.description}</p></div><span className="service-row-duration"><Clock3 size={15} /> {service.durationMinutes} min</span><strong>{money(service.priceCents)}</strong><Link className="service-row-cta" to={`/agendar?servico=${encodeURIComponent(service.id)}`} aria-label={`Agendar ${service.name}`}><ArrowRight size={18} /></Link></article>)}</div> : <div className="empty-catalog"><h3>Nenhum serviço publicado</h3><p>O responsável ainda precisa cadastrar e ativar os serviços reais da Barberestilo. Preços e durações não são estimados.</p><Link className="text-link" to="/contato">Falar com a barbearia <ArrowRight size={15} /></Link></div>}
    </section>
  </>;
}
