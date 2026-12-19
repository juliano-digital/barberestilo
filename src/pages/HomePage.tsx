import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowRight, CalendarDays, Clock3, Scissors, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import { businessConfig } from '../lib/business';
import { loadCatalog } from '../lib/agenda';

const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);

export default function HomePage() {
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  const services = catalog.data?.services ?? [];
  const barbers = catalog.data?.barbers ?? [];

  return (
    <>
      <PageMeta title="Estilo que começa com você" description="Conheça os serviços da Barberestilo e escolha um horário para seu próximo atendimento." />
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow"><span /> CORTE, CUIDADO E PRESENÇA</p>
          <h1>Seu estilo.<br />Sua <em>assinatura.</em></h1>
          <p className="hero-description">Um bom corte não muda quem você é. Ele revela o que já estava aí.</p>
          <div className="hero-actions"><Link className="button button-gold" to="/agendar">Agendar meu horário <ArrowRight size={17} /></Link><Link className="text-link" to="/servicos">Conhecer os serviços <ArrowDown size={15} /></Link></div>
          <div className="hero-proof"><span><Scissors size={15} /> Atendimento por horário</span><span><CalendarDays size={15} /> Reserva online</span></div>
        </div>
        <div className="hero-visual">
          <img src="/images/barber-hero.jpg" alt="Barbeiro atendendo um cliente; fotografia ilustrativa, não representa o espaço da Barberestilo." fetchPriority="high" />
          <div className="hero-visual-shade" />
          <div className="hero-side-label">BARBERESTILO <span>—</span> VISUAL EM PRIMEIRO PLANO</div>
          <div className="hero-image-note">Fotografia ilustrativa</div>
          <div className="hero-stamp"><span>SEU</span><strong>ESTILO</strong><span>EM CADA DETALHE</span></div>
        </div>
        <div className="hero-bottomline"><span>01 — 04</span><span>DESLIZE PARA DESCOBRIR</span><span className="gold-line" /></div>
      </section>

      <section className="intro-section section-wrap">
        <div className="intro-mark" aria-hidden="true">B<span>.</span></div>
        <div className="intro-content"><p className="eyebrow dark-eyebrow">BARBERESTILO · UM BOM COMEÇO</p><h2>Detalhe por detalhe.<br /><em>Do seu jeito.</em></h2><p>Escolha um serviço, encontre um horário disponível e venha cuidar do visual. A agenda online mostra os serviços e profissionais que estiverem ativos no catálogo.</p><Link className="text-link dark-link" to="/sobre">Conheça a proposta <ArrowRight size={15} /></Link></div>
        <div className="intro-card"><span className="intro-card-icon"><Sparkles size={22} /></span><span className="intro-card-number">01 / 03</span><h3>Um corte pensado<br />para você.</h3><p>Seu estilo começa na conversa e aparece nos detalhes.</p></div>
      </section>

      <section className="service-preview-section">
        <div className="section-wrap">
          <div className="section-heading"><div><p className="eyebrow"><span /> O QUE VOCÊ PROCURA?</p><h2>Encontre seu<br /><em>próximo visual.</em></h2></div><Link className="outline-link" to="/servicos">Ver todos os serviços <ArrowRight size={16} /></Link></div>
          {catalog.isPending ? <div className="catalog-message" role="status">Carregando o catálogo…</div> : catalog.isError ? <div className="catalog-message" role="status">O catálogo ficará disponível quando a conexão com o Supabase estiver configurada.</div> : services.length ? (
            <div className="service-preview-grid">{services.slice(0, 3).map((service, index) => <article className="service-preview-card" key={service.id}><div className="service-preview-image"><img src={index % 2 === 0 ? '/images/barber-cut.jpg' : '/images/barbershop-interior.jpg'} alt="Fotografia ilustrativa de barbearia; imagem não representa um serviço realizado na Barberestilo." loading="lazy" /><span className="service-index">0{index + 1}</span></div><div className="service-preview-copy"><div><h3>{service.name}</h3><span><Clock3 size={14} /> {service.durationMinutes} min</span></div><p>{service.description}</p><div className="service-preview-bottom"><strong>{money(service.priceCents)}</strong><Link to={`/agendar?servico=${encodeURIComponent(service.id)}`} aria-label={`Agendar ${service.name}`}><ArrowRight size={18} /></Link></div></div></article>)}</div>
          ) : <div className="empty-catalog"><h3>Serviços em atualização</h3><p>O catálogo ainda não tem serviços publicados. O responsável poderá ativá-los no Supabase antes de abrir a agenda.</p><Link className="text-link" to="/contato">Ver informações de contato <ArrowRight size={15} /></Link></div>}
        </div>
      </section>

      <section className="experience-section section-wrap">
        <div className="experience-image"><img src="/images/barbershop-interior.jpg" alt="Interior de barbearia em fotografia ilustrativa, não é o endereço da Barberestilo." loading="lazy" /><span>REFERÊNCIA VISUAL · FOTO ILUSTRATIVA</span></div>
        <div className="experience-copy"><p className="eyebrow dark-eyebrow">O SEU TEMPO IMPORTA</p><h2>Um horário<br />reservado. Um<br /><em>momento seu.</em></h2><p>Consulte os horários abertos para cada profissional e serviço. A confirmação acontece depois que a reserva for gravada no sistema.</p><Link className="button button-dark" to="/agendar">Encontrar um horário <ArrowRight size={17} /></Link><div className="experience-facts"><span><CalendarDays size={17} /> Disponibilidade atualizada</span><span><Clock3 size={17} /> Duração por serviço</span></div></div>
      </section>

      <section className="team-strip"><div className="section-wrap team-strip-inner"><div><p className="eyebrow"><span /> QUEM CUIDA DO SEU VISUAL</p><h2>Encontre o profissional<br /><em>que combina com você.</em></h2></div><div className="team-strip-right"><p>{catalog.isError ? 'Os perfis serão exibidos após configurar a conexão com a agenda.' : barbers.length ? `${barbers.length} profissional(is) ativo(s) no catálogo.` : 'Perfis profissionais serão exibidos assim que forem cadastrados.'}</p><Link className="outline-link light-outline" to="/profissionais">Conhecer profissionais <ArrowRight size={16} /></Link></div></div></section>

      <section className="final-cta section-wrap"><span className="final-cta-mark"><Scissors size={23} /></span><div><p className="eyebrow dark-eyebrow">SEU PRÓXIMO CAPÍTULO</p><h2>Pronto para renovar<br /><em>o visual?</em></h2></div><Link className="button button-gold" to="/agendar">Agendar agora <ArrowRight size={17} /></Link><span className="final-cta-name">{businessConfig.name.toUpperCase()}</span></section>
    </>
  );
}
