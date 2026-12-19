import { ArrowUpRight, AtSign, MapPin, Phone, Scissors } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import PageMeta from '../components/PageMeta';
import { businessConfig, instagramUrl, phoneUrl, whatsappUrl } from '../lib/business';
import { loadPublicSettings } from '../lib/agenda';
import { isSupabaseConfigured } from '../lib/supabase';

export default function ContactPage() {
  const publicSettings = useQuery({ queryKey: ['business-settings'], queryFn: loadPublicSettings, enabled: isSupabaseConfigured, retry: false });
  const settings = publicSettings.data;
  const phone = settings?.phone || businessConfig.phone;
  const address = settings?.address || businessConfig.address;
  const city = settings?.city || businessConfig.city;
  const instagramHandle = settings?.instagram || businessConfig.instagram;
  const whatsapp = whatsappUrl(phone);
  const telephone = phoneUrl(phone);
  const instagram = instagramUrl(instagramHandle);
  const hasContact = Boolean(telephone || address || instagram);
  return <>
    <PageMeta title="Contato" description="Consulte os canais de contato configurados para a Barberestilo." />
    <section className="page-hero page-hero-contact"><p className="eyebrow"><span /> FALE COM A GENTE</p><h1>Vamos conversar<br /><em>sobre seu estilo?</em></h1><p>Use os canais que estiverem configurados pelo estabelecimento.</p></section>
    <section className="contact-section section-wrap"><div className="contact-copy"><p className="eyebrow dark-eyebrow">CONTATO</p><h2>Estamos por aqui.</h2><p>O formulário de mensagens será habilitado quando houver uma integração segura configurada para receber e proteger os envios.</p></div><div className="contact-options">{telephone && <a className="contact-option" href={telephone}><span><Phone size={19} /></span><div><small>{whatsapp ? 'TELEFONE' : 'LIGUE PARA NÓS'}</small><strong>{phone}</strong><em>Fazer uma ligação</em></div><ArrowUpRight size={17} /></a>}{whatsapp && <a className="contact-option" href={whatsapp} target="_blank" rel="noreferrer"><span><Phone size={19} /></span><div><small>WHATSAPP</small><strong>{phone}</strong><em>Iniciar conversa</em></div><ArrowUpRight size={17} /></a>}{instagram && <a className="contact-option" href={instagram} target="_blank" rel="noreferrer"><span><AtSign size={19} /></span><div><small>INSTAGRAM</small><strong>@{instagramHandle.replace(/^@/, '')}</strong><em>Visitar perfil</em></div><ArrowUpRight size={17} /></a>}{address && <div className="contact-option"><span><MapPin size={19} /></span><div><small>ENDEREÇO</small><strong>{address}</strong><em>{city || 'Cidade a confirmar'}</em></div></div>}{!hasContact && <div className="contact-empty"><span><Scissors size={22} /></span><h3>Informações de contato pendentes</h3><p>O telefone/WhatsApp, endereço e perfil social ainda não foram informados. Configure-os no painel administrativo do Supabase ou em `.env.local`.</p></div>}</div></section>
    <div className="contact-hours section-wrap"><span className="contact-hours-icon"><MapPin size={17} /></span><p>Horários de funcionamento e localização só serão exibidos depois que forem configurados com os dados oficiais.</p></div>
  </>;
}
