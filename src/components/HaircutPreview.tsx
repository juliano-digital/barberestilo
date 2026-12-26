import { useEffect, useRef, useState } from 'react';
import { Camera, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { getHairOverlayGeometry, haircutStyles, type FacePoint, type HaircutStyle } from '../lib/haircut-styles';
import { getBanubaHairstyleEmbedUrl } from '../lib/banuba';

const banubaHairstyleEmbedUrl = getBanubaHairstyleEmbedUrl(import.meta.env.VITE_BANUBA_HAIRSTYLE_EMBED_URL);

type HaircutPreviewProps = {
  style: HaircutStyle;
  onClose: () => void;
};

type PreviewStatus = 'starting' | 'loading-model' | 'tracking' | 'error';
type PreviewMode = 'consent' | 'banuba' | 'local';

function getCameraError(error: unknown, phase: 'permission' | 'video' | 'model') {
  const name = error instanceof Error ? error.name : '';
  if (phase === 'permission') {
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') return 'A câmera não foi liberada. Permita o acesso à câmera no navegador e tente novamente.';
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'Nenhuma câmera foi encontrada neste dispositivo.';
    if (name === 'NotReadableError' || name === 'TrackStartError') return 'A câmera está em uso por outro aplicativo. Feche-o e tente novamente.';
    if (!navigator.mediaDevices?.getUserMedia) return 'Este navegador não oferece câmera compatível. Abra a página em HTTPS ou em localhost.';
    return 'Não foi possível abrir a câmera. Confira as permissões do navegador e tente novamente.';
  }
  if (phase === 'video') return 'Não foi possível iniciar a prévia da câmera. Confira as permissões e tente novamente.';
  return 'Não foi possível preparar o modelo local. Verifique a conexão e tente novamente.';
}

function drawHairShape(context: CanvasRenderingContext2D, style: HaircutStyle) {
  const top = style.topHeight;
  const side = style.sideHeight;
  context.beginPath();
  if (style.silhouette === 'textured') {
    context.moveTo(-0.55, 0.09);
    context.bezierCurveTo(-0.56, -0.08, -0.49, -0.22, -0.39, -0.28);
    context.lineTo(-0.32, -top * 0.72);
    context.lineTo(-0.23, -top * 0.68);
    context.lineTo(-0.14, -top * 0.94);
    context.lineTo(-0.06, -top * 0.82);
    context.lineTo(0.01, -top);
    context.lineTo(0.1, -top * 0.8);
    context.lineTo(0.19, -top * 0.93);
    context.lineTo(0.27, -top * 0.69);
    context.lineTo(0.36, -top * 0.78);
    context.bezierCurveTo(0.49, -top * 0.58, 0.56, -0.12, 0.54, 0.09);
  } else {
    context.moveTo(-0.55, 0.09);
    context.bezierCurveTo(-0.56, -side * 0.55, -0.5, -top * 0.72, -0.31, -top * 0.81);
    context.bezierCurveTo(-0.16, -top * 1.04, 0.16, -top * 1.03, 0.31, -top * 0.78);
    context.bezierCurveTo(0.49, -top * 0.59, 0.56, -side * 0.55, 0.54, 0.09);
  }
  context.bezierCurveTo(0.39, 0.05, 0.28, 0.11, 0.17, 0.06);
  context.bezierCurveTo(0.05, 0.02, -0.05, 0.12, -0.19, 0.07);
  context.bezierCurveTo(-0.31, 0.04, -0.43, 0.1, -0.55, 0.09);
  context.closePath();
}

function drawHairOverlay(
  canvas: HTMLCanvasElement,
  landmarks: FacePoint[],
  style: HaircutStyle,
) {
  const context = canvas.getContext('2d');
  if (!context || !canvas.width || !canvas.height) return false;
  const geometry = getHairOverlayGeometry(landmarks, canvas.width, canvas.height);
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!geometry) return false;

  context.save();
  context.translate(geometry.centerX, geometry.baselineY);
  context.rotate(geometry.angle);
  context.scale(geometry.faceWidth, geometry.faceWidth);
  drawHairShape(context, style);

  const hairFill = context.createLinearGradient(0, -style.topHeight, 0, 0.13);
  hairFill.addColorStop(0, 'rgba(27, 24, 21, .97)');
  hairFill.addColorStop(0.68, 'rgba(42, 35, 29, .94)');
  hairFill.addColorStop(1, style.id === 'low-fade' ? 'rgba(63, 52, 42, .75)' : 'rgba(48, 40, 33, .9)');
  context.fillStyle = hairFill;
  context.shadowColor = 'rgba(0, 0, 0, .3)';
  context.shadowBlur = 0.025;
  context.fill();
  context.shadowBlur = 0;
  context.lineWidth = 0.006;
  context.strokeStyle = 'rgba(255, 201, 40, .32)';
  context.stroke();

  context.save();
  drawHairShape(context, style);
  context.clip();
  context.lineCap = 'round';
  context.lineWidth = 0.006;
  context.strokeStyle = 'rgba(218, 202, 170, .22)';
  if (style.silhouette === 'textured') {
    for (const [startX, startY, endX, endY] of [
      [-0.23, -0.1, -0.15, -0.36],
      [-0.06, -0.08, 0.01, -0.39],
      [0.12, -0.08, 0.2, -0.34],
      [0.29, -0.07, 0.35, -0.29],
    ]) {
      context.beginPath();
      context.moveTo(startX, startY);
      context.quadraticCurveTo(startX + 0.08, startY - 0.16, endX, endY);
      context.stroke();
    }
  } else {
    for (const x of [-0.28, -0.14, 0.02, 0.18, 0.32]) {
      context.beginPath();
      context.moveTo(x, 0.015);
      context.quadraticCurveTo(x + 0.015, -style.topHeight * 0.45, x + 0.065, -style.topHeight * 0.78);
      context.stroke();
    }
  }
  context.restore();
  context.restore();
  return true;
}

function HaircutArtwork({ style }: { style: HaircutStyle }) {
  const hairPath = style.silhouette === 'textured'
    ? 'M31 42 34 31 40 34 45 22 50 29 55 17 61 29 67 22 72 34 80 29 86 42 83 50 31 50Z'
    : style.silhouette === 'fade'
      ? 'M31 47C31 31 41 22 57 21c17-1 28 9 29 25-7-4-10-3-14-1-5 3-9 2-14 1-7-1-13 2-27 1Z'
      : 'M31 46c0-15 11-24 26-24 16 0 28 10 29 25-9-3-16-1-23 0-9 1-20-2-32-1Z';

  return <svg viewBox="0 0 116 92" focusable="false" aria-hidden="true">
    <path d="M49 67h19v17H49z" fill="#b99a70" />
    <path d="M36 47c0-16 9-27 22-27s22 11 22 27v11c0 16-9 24-22 24S36 74 36 58Z" fill="#d7bc95" />
    <path d={hairPath} fill="#2c2924" />
    <path d="M45 55c2-2 5-2 7 0m13 0c2-2 5-2 7 0" fill="none" stroke="#40382f" strokeWidth="2" strokeLinecap="round" />
    <path d="M57 58c-1 4-2 7-1 8m-6 6c4 2 9 2 13 0" fill="none" stroke="#876e53" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M32 88c3-9 11-13 18-14 5 3 13 3 18 0 8 1 15 5 18 14Z" fill="#302d27" />
    <path d="M36 46c4 2 6 2 9 2 5 1 8-1 12-1 6 0 9 2 14 1 4 0 6-1 9-2" fill="none" stroke="#ffc928" strokeOpacity=".42" strokeWidth="1" />
  </svg>;
}

export function HaircutPreviewCards({ onPreview }: { onPreview: (style: HaircutStyle) => void }) {
  return <div className="hair-preview-block">
    <div className="hair-preview-heading">
      <div>
        <p className="hair-preview-kicker">{banubaHairstyleEmbedUrl ? 'Provador Banuba · opcional' : 'Referência visual · opcional'}</p>
        <p>Experimente um estilo no rosto antes de escolher seu atendimento.</p>
      </div>
      <span className="hair-preview-note">Não altera o serviço, o preço ou a duração.</span>
    </div>
    <div className="hair-preview-card-grid">
      {haircutStyles.map((style) => <article className="hair-preview-option" key={style.id}>
        <div className="hair-preview-art"><HaircutArtwork style={style} /></div>
        <div className="hair-preview-option-copy">
          <h3>{style.name}</h3>
          <p>{style.description}</p>
        </div>
        <button className="hair-preview-trigger" type="button" onClick={() => onPreview(style)} aria-label={`Experimentar referência ${style.name} na câmera`}>
          <Camera size={14} aria-hidden="true" /> {banubaHairstyleEmbedUrl ? 'Experimentar' : 'Prévia local'}
        </button>
      </article>)}
    </div>
    <p className="hair-preview-privacy">{banubaHairstyleEmbedUrl
      ? 'A experiência Banuba só será carregada após consentimento. O catálogo é uma referência; escolha o modelo correspondente dentro do provador externo.'
      : 'Esta é uma simulação ilustrativa processada neste dispositivo. O provador realista Banuba requer o embed oficial e os modelos licenciados; ainda não está conectado.'}</p>
  </div>;
}

export default function HaircutPreview({ style, onClose }: HaircutPreviewProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [status, setStatus] = useState<PreviewStatus>('starting');
  const [statusMessage, setStatusMessage] = useState('Solicitando acesso à câmera…');
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [previewMode, setPreviewMode] = useState<PreviewMode>(() => banubaHairstyleEmbedUrl ? 'consent' : 'local');

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialog && !dialog.open) dialog.showModal();
    closeButtonRef.current?.focus();
    return () => {
      if (dialog?.open) dialog.close();
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => {
    if (previewMode !== 'local') return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let localLandmarker: FaceLandmarker | null = null;
    let phase: 'permission' | 'video' | 'model' = 'permission';
    let previousVideoTime = -1;
    let lastDetectionTime = 0;
    let previousFaceState: boolean | null = null;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    async function startPreview() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('getUserMedia indisponível');
        }
        setStatus('starting');
        setStatusMessage('Solicitando acesso à câmera…');
        setErrorMessage('');
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'user' }, width: { ideal: 720 }, height: { ideal: 960 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (!video || !canvas) throw new Error('Área de prévia indisponível');
        video.srcObject = stream;
        phase = 'video';
        await video.play();

        phase = 'model';
        setStatus('loading-model');
        setStatusMessage('Preparando o detector de rosto neste dispositivo…');
        const { FilesetResolver, FaceLandmarker: FaceLandmarkerClass } = await import('@mediapipe/tasks-vision');
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm', false);
        if (cancelled) return;

        const baseOptions = { modelAssetPath: '/models/face_landmarker.task', delegate: 'GPU' as const };
        try {
          localLandmarker = await FaceLandmarkerClass.createFromOptions(vision, {
            baseOptions,
            runningMode: 'VIDEO',
            numFaces: 1,
            minFaceDetectionConfidence: 0.5,
            minFacePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        } catch {
          if (cancelled) return;
          localLandmarker = await FaceLandmarkerClass.createFromOptions(vision, {
            baseOptions: { ...baseOptions, delegate: 'CPU' },
            runningMode: 'VIDEO',
            numFaces: 1,
            minFaceDetectionConfidence: 0.5,
            minFacePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        }
        if (cancelled) {
          localLandmarker.close();
          localLandmarker = null;
          return;
        }
        landmarkerRef.current = localLandmarker;
        setStatus('tracking');
        setStatusMessage('Centralize o rosto para ver a prévia.');

        const renderFrame = () => {
          if (cancelled || !video || !canvas || !landmarkerRef.current) return;
          const now = performance.now();
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== previousVideoTime && now - lastDetectionTime >= 70) {
            previousVideoTime = video.currentTime;
            lastDetectionTime = now;
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
            }
            try {
              const result = landmarkerRef.current.detectForVideo(video, now);
              const face = result.faceLandmarks[0];
              const found = Boolean(face && drawHairOverlay(canvas, face, style));
              if (!found) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
              if (found !== previousFaceState) {
                previousFaceState = found;
                setStatusMessage(found ? 'Rosto localizado · prévia ilustrativa em tempo real.' : 'Centralize o rosto para ver a prévia.');
              }
            } catch {
              landmarkerRef.current.close();
              landmarkerRef.current = null;
              localLandmarker = null;
              stream?.getTracks().forEach((track) => track.stop());
              video.srcObject = null;
              canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
              setStatus('error');
              setStatusMessage('A prévia foi interrompida.');
              setErrorMessage('Não foi possível continuar a detecção de rosto. Tente novamente.');
              return;
            }
          }
          animationFrameRef.current = requestAnimationFrame(renderFrame);
        };
        renderFrame();
      } catch (error) {
        if (cancelled) return;
        if (landmarkerRef.current) {
          landmarkerRef.current.close();
          landmarkerRef.current = null;
          localLandmarker = null;
        }
        localLandmarker?.close();
        localLandmarker = null;
        stream?.getTracks().forEach((track) => track.stop());
        if (video) video.srcObject = null;
        const message = getCameraError(error, phase);
        setStatus('error');
        setErrorMessage(message);
        setStatusMessage('A prévia não pôde ser iniciada.');
      }
    }

    void startPreview();
    return () => {
      cancelled = true;
      if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
      const activeLandmarker = landmarkerRef.current;
      if (activeLandmarker) {
        activeLandmarker.close();
        landmarkerRef.current = null;
      }
      if (localLandmarker && localLandmarker !== activeLandmarker) localLandmarker.close();
      stream?.getTracks().forEach((track) => track.stop());
      if (video && video.srcObject === stream) video.srcObject = null;
    };
  }, [previewMode, retryCount, style]);

  return <dialog
    className="hair-preview-dialog"
    ref={dialogRef}
    aria-labelledby="hair-preview-dialog-title"
    aria-describedby="hair-preview-dialog-description"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}
  >
    <div className="hair-preview-dialog-inner">
      <header className="hair-preview-dialog-header">
        <div>
          <p className="hair-preview-kicker">{previewMode === 'banuba' ? 'Provador Banuba' : previewMode === 'consent' ? 'Banuba · escolha de privacidade' : 'Simulação ilustrativa'}</p>
          <h2 id="hair-preview-dialog-title">{style.name}</h2>
          <p id="hair-preview-dialog-description">{previewMode === 'consent'
            ? 'A câmera não foi ativada. Ela só será disponibilizada ao provador Banuba se você concordar.'
            : previewMode === 'banuba'
              ? 'A câmera está disponível ao embed externo para processamento do provador.'
              : 'O detector local e a silhueta ilustrativa são executados neste dispositivo.'}</p>
        </div>
        <button className="hair-preview-close" ref={closeButtonRef} type="button" onClick={onClose} aria-label="Fechar prévia e câmera"><X size={20} /></button>
      </header>

      {previewMode === 'consent' && <div className="hair-preview-consent">
        <ShieldCheck size={27} aria-hidden="true" />
        <p>O provador de penteados Banuba processa a imagem da câmera na nuvem ao ser usado em um site. Ao continuar, você permite que o embed Banuba configurado acesse a câmera para gerar a prévia.</p>
        <p>O modelo escolhido nesta lista é apenas uma referência: selecione o corte correspondente dentro do provador externo.</p>
        <div className="hair-preview-consent-actions">
          <button className="button button-gold" type="button" onClick={() => setPreviewMode('banuba')}>Concordo e abrir Banuba <Camera size={15} /></button>
          <button className="button button-dark" type="button" onClick={() => setPreviewMode('local')}>Usar só a prévia local</button>
        </div>
      </div>}
      {previewMode === 'banuba' && banubaHairstyleEmbedUrl && <>
        <div className="hair-preview-banuba-stage">
          <iframe src={banubaHairstyleEmbedUrl} title="Provador virtual de penteados Banuba" allow="camera" referrerPolicy="no-referrer" />
        </div>
        <button className="button button-dark hair-preview-local-fallback" type="button" onClick={() => setPreviewMode('local')}>Voltar à prévia local</button>
      </>}
      {previewMode === 'local' && <>
        <div className="hair-preview-camera-stage">
          <video ref={videoRef} autoPlay muted playsInline aria-label="Prévia ao vivo da câmera frontal" />
          <canvas className="hair-preview-overlay" ref={canvasRef} aria-hidden="true" />
          {status === 'starting' && <div className="hair-preview-camera-shade"><LoaderCircle className="hair-preview-spinner" size={27} aria-hidden="true" /><span>Conectando à câmera…</span></div>}
          {status === 'error' && <div className="hair-preview-camera-shade"><Camera size={27} aria-hidden="true" /><span>{errorMessage}</span></div>}
        </div>
        <div className="hair-preview-status" role="status" aria-live="polite">
          {status === 'loading-model' && <LoaderCircle className="hair-preview-spinner" size={15} aria-hidden="true" />}
          <span>{statusMessage}</span>
        </div>
        {status === 'error' && <button className="button button-gold hair-preview-retry" type="button" onClick={() => setRetryCount((count) => count + 1)}>Tentar novamente <Camera size={15} /></button>}
      </>}
      <p className="hair-preview-dialog-privacy">{previewMode === 'local'
        ? 'A câmera local só é usada nesta janela e para ao fechá-la. A imagem não é enviada nem gravada. Esta simulação não é adicionada à reserva; informe o estilo ao profissional.'
        : previewMode === 'consent'
          ? 'Ao autorizar o modo Banuba, a imagem da câmera será disponibilizada ao serviço externo para processamento. Esta experiência não adiciona automaticamente o estilo à reserva.'
          : 'No modo Banuba, a imagem da câmera é disponibilizada ao serviço externo para processamento. Esta experiência não adiciona automaticamente o estilo à reserva.'}</p>
    </div>
  </dialog>;
}
