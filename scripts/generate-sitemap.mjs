import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const baseUrl = process.env.SITE_URL?.trim().replace(/\/+$/, '');
if (!baseUrl || !/^https:\/\//i.test(baseUrl)) {
  console.error('Defina SITE_URL com o domínio HTTPS oficial antes de gerar o sitemap.');
  process.exitCode = 1;
} else {
  const routes = [
    '/',
    '/servicos',
    '/profissionais',
    '/sobre',
    '/contato',
    '/agendar',
    '/privacidade',
    '/termos',
  ];
  const entries = routes.map((route) => `  <url><loc>${baseUrl}${route}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
  const publicDir = resolve(process.cwd(), 'public');
  await mkdir(publicDir, { recursive: true });
  await writeFile(resolve(publicDir, 'sitemap.xml'), xml, 'utf8');
  const robotsPath = resolve(publicDir, 'robots.txt');
  const robots = await readFile(robotsPath, 'utf8').catch(() => 'User-agent: *\nAllow: /\n');
  const sitemapLine = `Sitemap: ${baseUrl}/sitemap.xml`;
  if (!robots.includes(sitemapLine)) await appendFile(robotsPath, `${robots.endsWith('\n') ? '' : '\n'}${sitemapLine}\n`, 'utf8');
  console.log(`Sitemap criado para ${baseUrl}`);
}
