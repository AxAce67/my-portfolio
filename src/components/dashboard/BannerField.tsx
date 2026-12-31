import { useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { ICON_BUTTON_CLASS, INPUT_CLASS } from './adminUi';

type BannerFieldProps = {
  name: string;
  bannerUrl: string | null;
  uploading: boolean;
  labels: { url: string; urlPlaceholder: string; upload: string; remove: string; hint: string; loadError: string };
  onUrlChange: (url: string | null) => void;
  onPick: (file: File) => void;
};

// Partners usually hand over a hosted 200x40 banner URL; uploading a copy is the fallback.
export default function BannerField({ name, bannerUrl, uploading, labels, onUrlChange, onPick }: BannerFieldProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = !!bannerUrl && failedUrl === bannerUrl;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 px-3 py-5">
        <span className="relative flex h-10 w-[200px] items-center justify-center overflow-hidden rounded-[3px] bg-muted ring-1 ring-inset ring-foreground/8">
          {bannerUrl && !failed ? (
            <img src={bannerUrl} alt="" width={200} height={40} className="h-10 w-[200px] object-contain" onError={() => setFailedUrl(bannerUrl)} />
          ) : (
            <span className="truncate px-3 font-mono text-[11px] text-muted-foreground">{name || 'banner'}</span>
          )}
          {uploading && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Loader2 className="h-4 w-4 animate-spin text-white" />
            </span>
          )}
        </span>
      </div>
      {failed && <p className="text-[11px] text-red-500">{labels.loadError}</p>}
      <div className="flex gap-2">
        <input
          type="url"
          value={bannerUrl ?? ''}
          onChange={(event) => onUrlChange(event.target.value.trim() || null)}
          placeholder={labels.urlPlaceholder}
          aria-label={labels.url}
          className={`${INPUT_CLASS} min-w-0 flex-1`}
        />
        <label className={`${ICON_BUTTON_CLASS} h-10! w-10! cursor-pointer`} title={labels.upload} aria-label={labels.upload}>
          <Upload className="h-3.5 w-3.5" />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            className="sr-only"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onPick(file);
              event.target.value = '';
            }}
          />
        </label>
        {bannerUrl && (
          <button type="button" onClick={() => onUrlChange(null)} className={`${ICON_BUTTON_CLASS} h-10! w-10!`} title={labels.remove} aria-label={labels.remove}>
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">{labels.hint}</p>
    </div>
  );
}
