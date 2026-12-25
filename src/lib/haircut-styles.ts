export const haircutStyles = [
  {
    id: 'low-fade',
    name: 'Degradê baixo',
    description: 'Laterais suaves com volume curto no topo.',
    topHeight: 0.44,
    sideHeight: 0.13,
    silhouette: 'fade',
  },
  {
    id: 'classic-short',
    name: 'Clássico curto',
    description: 'Acabamento uniforme e alinhado, fácil de manter.',
    topHeight: 0.37,
    sideHeight: 0.12,
    silhouette: 'classic',
  },
  {
    id: 'textured',
    name: 'Texturizado',
    description: 'Topo com textura e movimento, laterais limpas.',
    topHeight: 0.5,
    sideHeight: 0.14,
    silhouette: 'textured',
  },
] as const;

export type HaircutStyle = (typeof haircutStyles)[number];

export type FacePoint = { x: number; y: number; z?: number };
export type HairOverlayGeometry = {
  centerX: number;
  baselineY: number;
  faceWidth: number;
  angle: number;
};

/**
 * Produces a normalized overlay anchor from MediaPipe's 478-point face mesh.
 * This only uses transient landmark coordinates in memory; callers must not persist them.
 */
export function getHairOverlayGeometry(
  landmarks: FacePoint[],
  imageWidth: number,
  imageHeight: number,
): HairOverlayGeometry | null {
  if (!Number.isFinite(imageWidth) || !Number.isFinite(imageHeight) || imageWidth <= 0 || imageHeight <= 0) return null;

  const leftFace = landmarks[234];
  const rightFace = landmarks[454];
  const forehead = landmarks[10];
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  if (!leftFace || !rightFace || !forehead || !leftEye || !rightEye) return null;

  const leftX = leftFace.x * imageWidth;
  const rightX = rightFace.x * imageWidth;
  const leftY = leftFace.y * imageHeight;
  const rightY = rightFace.y * imageHeight;
  const faceWidth = Math.hypot(rightX - leftX, rightY - leftY);
  if (!Number.isFinite(faceWidth) || faceWidth < imageWidth * 0.08) return null;

  const centerX = (leftX + rightX) / 2;
  const baselineY = forehead.y * imageHeight + faceWidth * 0.025;
  const angle = Math.atan2(
    (rightEye.y - leftEye.y) * imageHeight,
    (rightEye.x - leftEye.x) * imageWidth,
  );

  if (![centerX, baselineY, angle].every(Number.isFinite)) return null;
  return { centerX, baselineY, faceWidth, angle };
}
