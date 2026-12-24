import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { BARBERS, SERVICES } from '../../data/catalog';
import { galleryStore } from '../../store/galleryStore';
import type { GalleryItem } from '../../types/booking';

interface GalleryManagerPanelProps {
  items: GalleryItem[];
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

/**
 * Compresses an uploaded image file into a compact JPEG data URL so it stores cleanly in localStorage.
 */
function compressImageToDataUrl(file: File, maxWidth = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function GalleryManagerPanel({ items, onNotify }: GalleryManagerPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Skin Fade');
  const [stylist, setStylist] = useState(BARBERS[0].name);
  const [serviceId, setServiceId] = useState(SERVICES[0].id);
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    setIsProcessing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
      onNotify('info', `Loaded "${file.name}" — fill in details and publish.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    setUploadError('');

    const matchedService = SERVICES.find((s) => s.id === serviceId);
    const res = galleryStore.add({
      title,
      category,
      stylist,
      durationLabel: matchedService ? `${matchedService.duration} min` : '45 min',
      imageUrl,
      caption,
      serviceId,
    });

    if (!res.ok) {
      const msg = res.error ?? 'Could not add gallery photo.';
      setUploadError(msg);
      onNotify('error', msg);
      return;
    }

    onNotify('success', `"${res.item?.title}" published to the public gallery.`);
    setTitle('');
    setCaption('');
    setImageUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDelete = (item: GalleryItem) => {
    galleryStore.remove(item.id);
    onNotify('info', `Removed "${item.title}" from the gallery.`);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Add Photo Form */}
      <div className="rounded-xl border border-[#F5F5F0]/10 bg-[#141414] p-6 lg:col-span-5">
        <div className="flex items-center gap-2 text-[#C9A24B]">
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          <h1 className="font-display text-2xl font-semibold text-[#F5F5F0]">
            Add Gallery Photo
          </h1>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#A6A298]">
          Upload cuts from your phone or paste an image URL. Published photos immediately appear in
          the public Lookbook.
        </p>

        <form onSubmit={handleAdd} className="mt-5 space-y-4">
          {/* Upload button */}
          <div>
            <input
              ref={fileInputRef}
              id="gallery-file-upload"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-dashed border-[#C9A24B]/50 bg-[#0D0D0D] px-4 py-3 text-xs font-medium text-[#C9A24B] transition-colors hover:border-[#C9A24B] hover:bg-[#1C1912]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              {isProcessing ? 'Processing photo...' : 'Upload Photo from Device'}
            </button>
          </div>

          <div>
            <label htmlFor="gal-image-url" className="block text-xs text-[#D0CCC2]">
              Or Paste Image URL
            </label>
            <input
              id="gal-image-url"
              type="text"
              placeholder="https://... (or upload above)"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] placeholder-[#6E6A61] focus:border-[#C9A24B] focus:outline-none"
            />
          </div>

          {imageUrl && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#F5F5F0]/10 bg-[#0D0D0D]">
              <img
                src={imageUrl}
                alt="Preview before publishing"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setImageUrl('');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="absolute right-2 top-2 rounded-md bg-[#0D0D0D]/85 px-2.5 py-1 text-[11px] font-medium text-[#E06C65] backdrop-blur-sm hover:bg-[#0D0D0D]"
              >
                Remove
              </button>
            </div>
          )}

          <div>
            <label htmlFor="gal-title" className="block text-xs text-[#D0CCC2]">
              Style Title <span className="text-[#C9A24B]">*</span>
            </label>
            <input
              id="gal-title"
              type="text"
              required
              placeholder="e.g., Mid Drop Skin Fade"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] placeholder-[#6E6A61] focus:border-[#C9A24B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="gal-category" className="block text-xs text-[#D0CCC2]">
                Category
              </label>
              <input
                id="gal-category"
                type="text"
                placeholder="Skin Fade"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="gal-stylist" className="block text-xs text-[#D0CCC2]">
                Stylist
              </label>
              <select
                id="gal-stylist"
                value={stylist}
                onChange={(e) => setStylist(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
              >
                {BARBERS.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="gal-service" className="block text-xs text-[#D0CCC2]">
              Linked Service
            </label>
            <select
              id="gal-service"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] focus:border-[#C9A24B] focus:outline-none"
            >
              {SERVICES.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name} ({svc.duration} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gal-caption" className="block text-xs text-[#D0CCC2]">
              Short Description (optional)
            </label>
            <textarea
              id="gal-caption"
              rows={2}
              placeholder="e.g., Clean taper blended with scissor texture on top."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#F5F5F0]/15 bg-[#0D0D0D] px-3 py-2 text-xs text-[#F5F5F0] placeholder-[#6E6A61] focus:border-[#C9A24B] focus:outline-none"
            />
          </div>

          {uploadError && (
            <p role="alert" className="text-xs font-medium text-[#E06C65]">
              {uploadError}
            </p>
          )}

          <button
            type="submit"
            className="flex min-h-[46px] w-full items-center justify-center rounded-md bg-[#C9A24B] px-4 py-2.5 text-xs font-semibold text-[#0D0D0D] transition-colors hover:bg-[#D8B563]"
          >
            Publish to Gallery
          </button>
        </form>
      </div>

      {/* Published Gallery Grid */}
      <div className="lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#F5F5F0]">
            Published Photos ({items.length})
          </h2>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                galleryStore.clearAll();
                onNotify('info', 'Gallery cleared.');
              }}
              className="text-xs text-[#A6A298] hover:text-[#E06C65]"
            >
              Clear All
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#F5F5F0]/12 bg-[#141414] px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#F5F5F0]">Your public gallery is currently empty</p>
            <p className="mt-1.5 text-xs text-[#A6A298]">
              Upload your first cut photo on the left to showcase your work on the booking site.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-xl border border-[#F5F5F0]/10 bg-[#141414]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#0D0D0D]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#A6A298]">
                      {item.category} · By {item.stylist} · {item.durationLabel}
                    </p>
                    <h3 className="mt-0.5 truncate text-sm font-semibold text-[#F5F5F0]">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md border border-[#E06C65]/35 text-[#E06C65] transition-colors hover:bg-[#E06C65]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
