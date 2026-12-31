import { useRef, useState } from 'react';
import { ArrowUpRight, UploadCloud } from 'lucide-react';
import type { FinancialReviewConfig, SlidePhoto } from '../data/schema';
import { uploadPhotoToDisk } from './editorApi';
import { optimizeImageFile } from './imageUtils';
import { PhotoStudioField } from './PhotoStudioField';

interface PhotosOverviewTabProps {
  deck: FinancialReviewConfig;
  localSaveEnabled: boolean;
  onUpdateDeck: (updater: (prev: FinancialReviewConfig) => FinancialReviewConfig) => void;
  onGoToSlide: (slideIndex: number) => void;
  onToast: (msg: string) => void;
}

export function PhotosOverviewTab({
  deck,
  localSaveEnabled,
  onUpdateDeck,
  onGoToSlide,
  onToast,
}: PhotosOverviewTabProps) {
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const flowCount = deck.flowDiagrams.length;
  const isExample = Boolean(deck.isExample);

  const handleBulkFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!localSaveEnabled || isExample) {
      onToast(
        isExample
          ? 'Create a New Year first to save bulk photos to disk.'
          : 'Bulk upload requires running locally with `npm run dev`.'
      );
      return;
    }

    setIsUploading(true);
    let okCount = 0;
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const opt = await optimizeImageFile(file);
        const res = await uploadPhotoToDisk(deck.id, opt.filename, opt.dataBase64);
        if (res.ok) okCount += 1;
      }
      setRefreshToken((t) => t + 1);
      onToast(`Uploaded ${okCount} photo${okCount === 1 ? '' : 's'} to library — pick them in any slot below!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Bulk upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const slots: {
    key: string;
    label: string;
    slideIdx: number;
    photo: SlidePhoto;
    showHeroPresets?: boolean;
    apply: (p: SlidePhoto) => void;
  }[] = [
    {
      key: 'cover-hero',
      label: 'Cover Backdrop',
      slideIdx: 0,
      photo: { src: deck.cover.heroImage, alt: 'Cover backdrop' },
      showHeroPresets: true,
      apply: (p) => onUpdateDeck((prev) => ({ ...prev, cover: { ...prev.cover, heroImage: p.src } })),
    },
    {
      key: 'review-1',
      label: 'Year-in-Review — Top Photo',
      slideIdx: 1,
      photo: deck.yearInReview.photos[0],
      apply: (p) =>
        onUpdateDeck((prev) => ({
          ...prev,
          yearInReview: { ...prev.yearInReview, photos: [p, prev.yearInReview.photos[1]] },
        })),
    },
    {
      key: 'review-2',
      label: 'Year-in-Review — Bottom Photo',
      slideIdx: 1,
      photo: deck.yearInReview.photos[1],
      apply: (p) =>
        onUpdateDeck((prev) => ({
          ...prev,
          yearInReview: { ...prev.yearInReview, photos: [prev.yearInReview.photos[0], p] },
        })),
    },
    {
      key: 'tailwinds',
      label: 'Tailwinds Photo',
      slideIdx: 2,
      photo: deck.tailwinds.photo,
      apply: (p) => onUpdateDeck((prev) => ({ ...prev, tailwinds: { ...prev.tailwinds, photo: p } })),
    },
    {
      key: 'networth-photo',
      label: 'Net Worth Breakdown Portrait',
      slideIdx: 4 + flowCount,
      photo: deck.netWorthBreakdown.photo,
      apply: (p) =>
        onUpdateDeck((prev) => ({
          ...prev,
          netWorthBreakdown: { ...prev.netWorthBreakdown, photo: p },
        })),
    },
    ...deck.goals.items.map((goal, idx) => ({
      key: `goal-${idx + 1}`,
      label: `Goal ${idx + 1}: ${goal.title}`,
      slideIdx: 6 + flowCount,
      photo: goal.photo,
      apply: (p: SlidePhoto) =>
        onUpdateDeck((prev) => {
          const items = [...prev.goals.items];
          items[idx] = { ...items[idx], photo: p };
          return { ...prev, goals: { ...prev.goals, items } };
        }),
    })),
    {
      key: 'headwinds-1',
      label: 'Headwinds — Top Photo',
      slideIdx: 7 + flowCount,
      photo: deck.headwinds.photos[0],
      apply: (p) =>
        onUpdateDeck((prev) => ({
          ...prev,
          headwinds: { ...prev.headwinds, photos: [p, prev.headwinds.photos[1]] },
        })),
    },
    {
      key: 'headwinds-2',
      label: 'Headwinds — Bottom Photo',
      slideIdx: 7 + flowCount,
      photo: deck.headwinds.photos[1],
      apply: (p) =>
        onUpdateDeck((prev) => ({
          ...prev,
          headwinds: { ...prev.headwinds, photos: [prev.headwinds.photos[0], p] },
        })),
    },
    {
      key: 'closing-hero',
      label: 'Closing Backdrop',
      slideIdx: 8 + flowCount,
      photo: { src: deck.closing.heroImage, alt: 'Closing backdrop' },
      showHeroPresets: true,
      apply: (p) =>
        onUpdateDeck((prev) => ({ ...prev, closing: { ...prev.closing, heroImage: p.src } })),
    },
    {
      key: 'dinner-1',
      label: 'Dinner Activity — Top Photo',
      slideIdx: 9 + flowCount,
      photo: deck.dinnerActivity.photos[0],
      apply: (p) =>
        onUpdateDeck((prev) => ({
          ...prev,
          dinnerActivity: { ...prev.dinnerActivity, photos: [p, prev.dinnerActivity.photos[1]] },
        })),
    },
    {
      key: 'dinner-2',
      label: 'Dinner Activity — Bottom Photo',
      slideIdx: 9 + flowCount,
      photo: deck.dinnerActivity.photos[1],
      apply: (p) =>
        onUpdateDeck((prev) => ({
          ...prev,
          dinnerActivity: { ...prev.dinnerActivity, photos: [prev.dinnerActivity.photos[0], p] },
        })),
    },
  ];

  return (
    <div className="ed-stack">
      <div
        className={isDragging ? 'ed-bulk-drop is-dragover' : 'ed-bulk-drop'}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleBulkFiles(e.dataTransfer.files);
        }}
        onClick={() => bulkInputRef.current?.click()}
      >
        <input
          ref={bulkInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            void handleBulkFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <UploadCloud size={22} />
        <div>
          <strong>{isUploading ? 'Uploading photos…' : 'Bulk Upload Photos'}</strong>
          <small>Drop multiple images at once into {deck.id}'s folder, then assign via Library icon</small>
        </div>
      </div>

      {slots.map((slot) => (
        <div key={slot.key} className="ed-photo-slot-wrap">
          <button
            type="button"
            className="ed-jump-link"
            onClick={() => onGoToSlide(slot.slideIdx)}
          >
            Jump to Slide {slot.slideIdx + 1} <ArrowUpRight size={12} />
          </button>
          <PhotoStudioField
            label={slot.label}
            slotKey={slot.key}
            deckId={deck.id}
            photo={slot.photo}
            isExampleDeck={isExample}
            localSaveEnabled={localSaveEnabled}
            showHeroPresets={slot.showHeroPresets}
            onChange={slot.apply}
            onToast={onToast}
            libraryRefreshToken={refreshToken}
          />
        </div>
      ))}
    </div>
  );
}
