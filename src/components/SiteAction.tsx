import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function safeSiteHref(value: string, fallback = '/') {
  const candidate = value.trim();
  if (/^\/(?!\/)/.test(candidate)) return candidate;
  try {
    const url = new URL(candidate);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
  } catch {
    // Usa o destino padrão quando o valor não é um caminho interno ou URL web.
  }
  return fallback;
}

export function safeSiteAsset(value: string, fallback: string) {
  const candidate = value.trim();
  if (/^\/(?!\/)[a-zA-Z0-9_./?&=%+-]*$/.test(candidate)) return candidate;
  try {
    const url = new URL(candidate);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
  } catch {
    // Imagens inválidas usam o recurso padrão da página.
  }
  return fallback;
}

type Props = { to: string; fallback?: string; className?: string; children: ReactNode; ariaLabel?: string };
export default function SiteAction({ to, fallback = '/', className, children, ariaLabel }: Props) {
  const href = safeSiteHref(to, fallback);
  if (/^https?:\/\//i.test(href)) return <a className={className} href={href} target="_blank" rel="noreferrer" aria-label={ariaLabel}>{children}</a>;
  return <Link className={className} to={href} aria-label={ariaLabel}>{children}</Link>;
}
