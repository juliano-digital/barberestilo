import { ArrowRight, Scissors, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

export default function AboutPage() {
  return <>
    <PageMeta title="A Barberestilo" description="Conheça a proposta da Barberestilo e veja quais informações institucionais precisam ser completadas pelo estabelecimento." />
    <section className="page-hero page-hero-about"><p className="eyebrow"><span /> A BARBERESTILO</p><h1>Estilo não se<br />explica. Se <em>expressa.</em></h1><p>Um lugar para cuidar do visual com atenção, respeito ao seu tempo e espaço para ser você.</p><Link className="button button-gold" to="/agendar">Venha conhecer <ArrowRight size={17} /></Link></section>
    <section className="about-story section-wrap"><div className="about-story-image"><img src="/images/barber-cut.jpg" alt="Barbeiro cortando o cabelo de um cliente; imagem ilustrativa, não representa a equipe Barberestilo." loading="lazy" /><span>IMAGEM ILUSTRATIVA</span></div><div className="about-story-copy"><p className="eyebrow dark-eyebrow">NOSSA IDEIA</p><h2>Um visual que<br /><em>faz sentido para você.</em></h2><p>A Barberestilo foi pensada para unir cuidado pessoal e identidade. A história oficial, os valores e os detalhes do espaço devem ser preenchidos pelo responsável antes da publicação.</p><div className="about-values"><div><Scissors size={18} /><span><strong>Personalidade</strong><small>Seu estilo, suas escolhas.</small></span></div><div><Sparkles size={18} /><span><strong>Atenção</strong><small>Detalhes importam.</small></span></div></div></div></section>
    <section className="setup-note section-wrap"><div><p className="eyebrow dark-eyebrow">ANTES DE PUBLICAR</p><h2>Uma marca pronta para receber<br /><em>a sua história.</em></h2><p>Endereço, origem da barbearia, horários, fotos oficiais e políticas precisam ser confirmados pelo responsável. Até lá, esta página não atribui datas, credenciais ou depoimentos fictícios.</p></div><Link className="outline-link" to="/contato">Ver contato configurado <ArrowRight size={16} /></Link></section>
  </>;
}
