import { useEffect, useRef, useState } from 'react';
import { FolderOpen, ImagePlus, Library, Trash2, Upload } from 'lucide-react';
import type { SlidePhoto } from '../data/schema';
import { listPersonalPhotos, uploadPhotoToDisk, type UploadedPhotoEntry } from './editorApi';
import { optimizeImageFile } from './imageUtils';

const BUILTIN_HERO_PRESETS = [
  { label: 'Ink Wash Cover', src: '/assets/themes/ink-wash/hero-cover.png' },
  { label: 'Ink Wash Closing', src: '/assets/themes/ink-wash/hero-closing.png' },
  { label: 'Example Forest', src: '/assets/example/forest-hero.svg' },
];

function parseObjectPosition(pos?: string): { x: number; y: number } {
  if (!pos) return { x: 50, y: 50 };
  const parts = pos.trim().split(/\s+/);
  const parsePart = (raw: string | undefined, fallback: number) => {
    if (!raw) return fallback;
    if (raw === 'left' || raw === 'top') return 0;
    if (raw === 'center') return 50;
    if (raw === 'right' || raw === 'bottom') return 100;
    const pct = /^(-?\d+(?:\.\d+)?)%$/.exec(raw);
    return pct ? Math.max(0, Math.min(100, Number(pct[1]))) : fallback;
  };
  return { x: parsePart(parts[0], 50), y: parsePart(parts[1], 50) };
}

interface PhotoStudioFieldProps {
  label: string;
  slotKey: string;
  deckId: string;
  photo: SlidePhoto;
  isExampleDeck: boolean;
  localSaveEnabled: boolean;
  showHeroPresets?: boolean;
  onChange: (next: SlidePhoto) => void;
  onToast?: (msg: string) => void;
  libraryRefreshToken?: number;
}

export function PhotoStudioField({
  label,
  slotKey,
  deckId,
  photo,
  isExampleDeck,
  localSaveEnabled,
  showHeroPresets = false,
  onChange,
  onToast,
  libraryRefreshToken = 0,
}: PhotoStudioFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingFocal, setIsDraggingFocal] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [library, setLibrary] = useState<UploadedPhotoEntry[]>([]);

  useEffect(() => {
    setImgFailed(false);
  }, [photo.src]);

  useEffect(() => {
    if (!showLibrary || !localSaveEnabled || isExampleDeck) return;
    let alive = true;
    listPersonalPhotos(deckId).then((items) => {
      if (alive) setLibrary(items);
    });
    return () => {
      alive = false;
    };
  }, [showLibrary, localSaveEnabled, isExampleDeck, deckId, libraryRefreshToken]);

  const focal = parseObjectPosition(photo.objectPosition);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onToast?.('Please choose an image file (JPG, PNG, WebP).');
      return;
    }
    setIsUploading(true);
    try {
      const optimized = await optimizeImageFile(file, slotKey);
      if (localSaveEnabled && !isExampleDeck) {
        const res = await uploadPhotoToDisk(deckId, optimized.filename, optimized.dataBase64);
        if (res.ok && res.src) {
          onChange({
            ...photo,
            src: `${res.src}?v=${Date.now()}`,
            alt: photo.alt.startsWith('Add ') ? label : photo.alt,
          });
          setImgFailed(false);
          onToast?.(`Uploaded ${res.filename ?? optimized.filename}`);
          return;
        }
        onToast?.(res.error ?? 'Upload failed — using local preview.');
      }
      // Fallback preview when offline / editing Example Template
      onChange({
        ...photo,
        src: optimized.previewUrl,
        alt: photo.alt.startsWith('Add ') ? label : photo.alt,
      });
      setImgFailed(false);
      onToast?.(isExampleDeck ? 'Preview updated (copy as New Year to save to disk).' : 'Preview updated locally.');
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setIsUploading(false);
    }
  };

  const updateFocalFromPointer = (clientX: number, clientY: number) => {
    const el = previewRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)));
    onChange({ ...photo, objectPosition: `${x}% ${y}%` });
  };

  return (
    <div
      className={isDragging ? 'photo-studio-card is-dragover' : 'photo-studio-card'}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) void handleFile(file);
      }}
    >
      <div className="photo-studio-card__header">
        <span className="photo-studio-card__label">{label}</span>
        <div className="photo-studio-card__actions">
          <button
            type="button"
            className="ed-icon-btn"
            title="Upload photo"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            <Upload size={13} />
          </button>
          <button
            type="button"
            className="ed-icon-btn"
            title="Choose from library or presets"
            onClick={() => setShowLibrary((v) => !v)}
          >
            <Library size={13} />
          </button>
          {photo.src && (
            <button
              type="button"
              className="ed-icon-btn ed-icon-btn--danger"
              title="Clear photo"
              onClick={() => onChange({ ...photo, src: '' })}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = '';
        }}
      />

      {photo.src && !imgFailed ? (
        <div
          ref={previewRef}
          className="photo-studio-preview"
          title="Click or drag to adjust focal point / crop"
          onPointerDown={(e) => {
            setIsDraggingFocal(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFocalFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (isDraggingFocal) updateFocalFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => setIsDraggingFocal(false)}
          onPointerCancel={() => setIsDraggingFocal(false)}
        >
          <img
            src={photo.src}
            alt={photo.alt || label}
            style={{ objectPosition: `${focal.x}% ${focal.y}%` }}
            onError={() => setImgFailed(true)}
            draggable={false}
          />
          <span
            className="photo-focal-reticle"
            style={{ left: `${focal.x}%`, top: `${focal.y}%` }}
            aria-hidden="true"
          />
          <span className="photo-focal-badge">
            Focal {focal.x}% {focal.y}%
          </span>
        </div>
      ) : (
        <button
          type="button"
          className="photo-dropzone"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          <ImagePlus size={20} strokeWidth={1.6} />
          <span>{isUploading ? 'Optimizing & uploading…' : 'Drop photo here or click to upload'}</span>
          <small>Auto-resizes to crisp JPEG/PNG</small>
        </button>
      )}

      <div className="photo-studio-meta">
        <input
          type="text"
          className="ed-input"
          value={photo.alt}
          placeholder="Caption / alt text"
          onChange={(e) => onChange({ ...photo, alt: e.target.value })}
        />
      </div>

      {showLibrary && (
        <div className="photo-library-drawer">
          {showHeroPresets && (
            <div className="photo-library-group">
              <span className="ed-mini-label">Theme Backdrops</span>
              <div className="photo-library-strip">
                {BUILTIN_HERO_PRESETS.map((preset) => (
                  <button
                    key={preset.src}
                    type="button"
                    className="photo-thumb-btn"
                    title={preset.label}
                    onClick={() => {
                      onChange({ ...photo, src: preset.src, alt: preset.label });
                      setImgFailed(false);
                      setShowLibrary(false);
                    }}
                  >
                    <img src={preset.src} alt={preset.label} />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {localSaveEnabled && !isExampleDeck && (
            <div className="photo-library-group">
              <span className="ed-mini-label">
                <FolderOpen size={11} /> Uploaded for {deckId}
              </span>
              {library.length === 0 ? (
                <div className="ed-hint">No photos uploaded yet for this year.</div>
              ) : (
                <div className="photo-library-strip">
                  {library.map((entry) => (
                    <button
                      key={entry.filename}
                      type="button"
                      className="photo-thumb-btn"
                      title={entry.filename}
                      onClick={() => {
                        onChange({
                          ...photo,
                          src: `${entry.src}?v=${Date.now()}`,
                          alt: photo.alt.startsWith('Add ') ? entry.filename : photo.alt,
                        });
                        setImgFailed(false);
                        setShowLibrary(false);
                      }}
                    >
                      <img src={`${entry.src}?v=${libraryRefreshToken}`} alt={entry.filename} />
                      <span>{entry.filename}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
