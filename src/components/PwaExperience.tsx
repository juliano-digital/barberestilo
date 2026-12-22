import { useEffect, useState } from 'react';
import { Download, RefreshCw, Share2, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INSTALL_DISMISSED_KEY = 'barberestilo:pwa-install-dismissed';

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const legacyNavigator = window.navigator as Navigator & { standalone?: boolean };
  return legacyNavigator.standalone === true
    || window.matchMedia('(display-mode: standalone)').matches;
}

function wasInstallPromptDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(INSTALL_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function PwaExperience() {
  const [installed, setInstalled] = useState(isStandalone);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installDismissed, setInstallDismissed] = useState(wasInstallPromptDismissed);
  const [iosInstructionsOpen, setIosInstructionsOpen] = useState(false);
  const isIos = isIosDevice();

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ immediate: true });

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    const onDisplayModeChange = () => setInstalled(isStandalone());
    const displayMode = window.matchMedia('(display-mode: standalone)');

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('pageshow', onDisplayModeChange);
    displayMode.addEventListener('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('pageshow', onDisplayModeChange);
      displayMode.removeEventListener('change', onDisplayModeChange);
    };
  }, []);

  const dismissInstallPrompt = () => {
    setInstallDismissed(true);
    try {
      window.sessionStorage.setItem(INSTALL_DISMISSED_KEY, 'true');
    } catch {
      // A indisponibilidade de armazenamento não deve impedir o fechamento do aviso.
    }
  };

  const install = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === 'dismissed') dismissInstallPrompt();
    } catch {
      setInstallPrompt(null);
    }
  };

  const showInstallPrompt = !installed && !installDismissed && (Boolean(installPrompt) || isIos);

  return (
    <aside className="pwa-prompts" aria-live="polite" aria-label="Avisos do aplicativo">
      {showInstallPrompt && (
        <section className="pwa-prompt" aria-labelledby="pwa-install-title">
          <div className="pwa-prompt-top">
            <span className="pwa-prompt-icon" aria-hidden="true">
              {isIos && !installPrompt ? <Share2 size={19} /> : <Download size={19} />}
            </span>
            <div className="pwa-prompt-copy">
              <p className="pwa-prompt-eyebrow">Barberestilo no celular</p>
              <h2 id="pwa-install-title">Instale o app</h2>
              <p>
                {installPrompt
                  ? 'Adicione a Barberestilo à tela inicial para abrir com mais praticidade.'
                  : 'No iPhone ou iPad, adicione este site à Tela de Início pelo Safari.'}
              </p>
              {isIos && !installPrompt && iosInstructionsOpen && (
                <ol className="pwa-install-steps">
                  <li>Abra este site no Safari.</li>
                  <li>Toque em Compartilhar.</li>
                  <li>Selecione “Adicionar à Tela de Início”.</li>
                  <li>Toque em “Adicionar” para confirmar.</li>
                </ol>
              )}
              {isIos && !installPrompt && (
                <button
                  className="pwa-instructions-toggle"
                  type="button"
                  aria-expanded={iosInstructionsOpen}
                  onClick={() => setIosInstructionsOpen((open) => !open)}
                >
                  {iosInstructionsOpen ? 'Ocultar instruções' : 'Ver como instalar'}
                </button>
              )}
            </div>
            <button
              className="pwa-prompt-close"
              type="button"
              aria-label="Dispensar convite de instalação"
              onClick={dismissInstallPrompt}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="pwa-prompt-actions">
            {installPrompt && (
              <button className="pwa-prompt-button pwa-prompt-primary" type="button" onClick={install}>
                <Download size={15} aria-hidden="true" /> Instalar
              </button>
            )}
            <button className="pwa-prompt-button pwa-prompt-secondary" type="button" onClick={dismissInstallPrompt}>
              Agora não
            </button>
          </div>
        </section>
      )}

      {offlineReady && (
        <section className="pwa-prompt" role="status">
          <div className="pwa-prompt-copy">
            <p className="pwa-prompt-eyebrow">Acesso offline</p>
            <h2>Interface essencial preparada</h2>
            <p>Arquivos básicos podem abrir sem conexão. Login, reservas e consultas do Supabase ainda precisam de internet.</p>
          </div>
          <div className="pwa-prompt-actions">
            <button className="pwa-prompt-button pwa-prompt-secondary" type="button" onClick={() => setOfflineReady(false)}>
              Fechar
            </button>
          </div>
        </section>
      )}

      {needRefresh && (
        <section className="pwa-prompt" role="status">
          <div className="pwa-prompt-top">
            <span className="pwa-prompt-icon" aria-hidden="true"><RefreshCw size={19} /></span>
            <div className="pwa-prompt-copy">
              <p className="pwa-prompt-eyebrow">Atualização disponível</p>
              <h2>Nova versão pronta</h2>
              <p>Você escolhe quando atualizar. Termine ou salve qualquer formulário antes; a página será recarregada.</p>
            </div>
            <button
              className="pwa-prompt-close"
              type="button"
              aria-label="Adiar atualização"
              onClick={() => setNeedRefresh(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="pwa-prompt-actions">
            <button className="pwa-prompt-button pwa-prompt-primary" type="button" onClick={() => void updateServiceWorker(true)}>
              <RefreshCw size={15} aria-hidden="true" /> Atualizar agora
            </button>
            <button className="pwa-prompt-button pwa-prompt-secondary" type="button" onClick={() => setNeedRefresh(false)}>
              Mais tarde
            </button>
          </div>
        </section>
      )}
    </aside>
  );
}
