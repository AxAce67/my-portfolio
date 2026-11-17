// Photos for the About card on the home page, shown in this order and cycled
// every few seconds. To add or replace a photo, upload it to the
// portfolio-assets bucket and add a line here. `place` is the small label in
// the corner; `caption` is the alt text (Japanese and English).
export type AboutPhoto = {
  src: string;
  place: string;
  caption: { ja: string; en: string };
};

const asset = (id: string) =>
  `https://appwrite.aki.sh/v1/storage/buckets/portfolio-assets/files/${id}/view?project=6a9bd040001ebc6fe4bd`;

// Placeholders until my own photos are in (2026-11-17).
export const aboutPhotos: AboutPhoto[] = [
  {
    src: asset('6adf5b70ac8dc7ece5b5'),
    place: 'Tokyo',
    caption: { ja: '自宅のアンテナで受信した飛行機', en: 'Aircraft received by my home antenna' },
  },
  {
    src: asset('6afb2ab412d07d5b1d7d'),
    place: 'Atlas',
    caption: { ja: '世界のライブカメラを集めた地図', en: 'A map of live cameras around the world' },
  },
];
