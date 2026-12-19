import { ArrowLeft, Scissors } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';

export default function NotFoundPage() {
  return <section className="not-found-page"><PageMeta title="Página não encontrada" description="O endereço solicitado não existe." /><Scissors size={34} /><p className="eyebrow dark-eyebrow">404 · CAMINHO NÃO ENCONTRADO</p><h1>Essa página<br /><em>não está por aqui.</em></h1><p>Confira o endereço ou volte para a página inicial.</p><Link className="button button-dark" to="/"><ArrowLeft size={16} /> Voltar ao início</Link></section>;
}
