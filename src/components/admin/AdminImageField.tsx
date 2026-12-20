import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { uploadSiteImage } from '../../lib/admin';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  folder?: 'content' | 'services' | 'professionals' | 'brand';
  altText?: string;
};

export default function AdminImageField({ label, value, onChange, folder = 'content', altText = '' }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function upload(file: File | undefined) {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      onChange(await uploadSiteImage(file, folder));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Não foi possível enviar a imagem.');
    } finally {
      setUploading(false);
    }
  }

  return <div className="admin-image-field">
    <label className="field-new"><span>{label}</span><input type="text" inputMode="url" autoCapitalize="none" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} placeholder="https://… ou /images/…" /></label>
    <label className="admin-upload-button"><ImagePlus size={15} /><span>{uploading ? 'Enviando imagem…' : 'Enviar imagem (JPEG, PNG ou WebP; até 5 MB)'}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => { void upload(event.target.files?.[0]); event.currentTarget.value = ''; }} /></label>
    {error && <p className="field-error" role="alert">{error}</p>}
    {value && <img className="admin-image-preview" src={value} alt={altText || `Prévia de ${label}`} loading="lazy" />}
  </div>;
}
