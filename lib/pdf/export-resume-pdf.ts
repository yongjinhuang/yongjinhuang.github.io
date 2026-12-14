import { createElement, type ReactElement } from 'react';
import type { DocumentProps } from '@react-pdf/renderer';
import type { Translations } from '@/types';

type RasterFit = 'cover' | 'contain';

const rasterizedAssetCache = new Map<string, Promise<string>>();

async function rasterizeImageToPngDataUrl(
  url: string,
  targetSize = 240,
  fit: RasterFit = 'contain'
): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetSize;
      canvas.height = targetSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(url);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetSize, targetSize);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;

      if (natW > 0 && natH > 0) {
        if (fit === 'cover') {
          const side = Math.min(natW, natH);
          const sx = (natW - side) / 2;
          const sy = (natH - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);
        } else {
          const scale = Math.min(targetSize / natW, targetSize / natH);
          const dw = natW * scale;
          const dh = natH * scale;
          const dx = (targetSize - dw) / 2;
          const dy = (targetSize - dh) / 2;
          ctx.drawImage(img, 0, 0, natW, natH, dx, dy, dw, dh);
        }
      } else {
        ctx.drawImage(img, 0, 0, targetSize, targetSize);
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

function getRasterizedAsset(
  url: string,
  targetSize: number,
  fit: RasterFit
): Promise<string> {
  const cacheKey = `${url}:${targetSize}:${fit}`;
  const cached = rasterizedAssetCache.get(cacheKey);
  if (cached) return cached;

  const promise = rasterizeImageToPngDataUrl(url, targetSize, fit).then(
    (dataUrl) => {
      if (!dataUrl) {
        rasterizedAssetCache.delete(cacheKey);
      }
      return dataUrl;
    },
    (err) => {
      rasterizedAssetCache.delete(cacheKey);
      throw err;
    }
  );

  rasterizedAssetCache.set(cacheKey, promise);
  return promise;
}

async function prepareAssetMap(
  translations: Translations
): Promise<Record<string, string>> {
  const assetPaths = Array.from(
    new Set([
      '/selfie.png',
      '/logo/school.png',
      ...Object.values(translations.experience.company).map((c) => c.logoUrl),
    ])
  );
  const entries = await Promise.all(
    assetPaths.map(async (p) => {
      const isSelfie = p === '/selfie.png';
      const size = isSelfie ? 280 : 128;
      const fit: RasterFit = isSelfie ? 'cover' : 'contain';
      const dataUrl = await getRasterizedAsset(p, size, fit);
      return [p, dataUrl] as const;
    })
  );
  return Object.fromEntries(entries);
}

async function loadLocaleTranslations(locale: string): Promise<Translations> {
  return locale === 'zh'
    ? (await import('@/app/i18n/locales/zh.json')).default
    : (await import('@/app/i18n/locales/en.json')).default;
}

export async function exportResumePdf(
  locale: string,
  schemeName: string,
  translationsOverride?: Translations
): Promise<void> {
  const [translations, { pdf }, { ResumePdfDocument, registerResumeFonts }] =
    await Promise.all([
      translationsOverride
        ? Promise.resolve(translationsOverride)
        : loadLocaleTranslations(locale),
      import('@react-pdf/renderer'),
      import('./ResumePdfDocument'),
    ]);

  const assetMap = await prepareAssetMap(translations);

  registerResumeFonts(window.location.origin);

  const docElement = createElement(ResumePdfDocument, {
    translations,
    locale,
    schemeName,
    assetMap,
  }) as unknown as ReactElement<DocumentProps>;

  const blob = await pdf(docElement).toBlob();
  const blobUrl = URL.createObjectURL(blob);

  const filename =
    locale === 'zh'
      ? `黄勇进_简历_${schemeName}.pdf`
      : `Yongjin_Huang_Resume_${schemeName}.pdf`;

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}
