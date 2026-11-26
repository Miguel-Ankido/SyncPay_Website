export const GITHUB_REPO_OWNER = 'Miguel-Ankido';
export const GITHUB_REPO_NAME = 'SmartFinance';
export const DEFAULT_APK_FILENAME = 'SyncPay.apk';

export const FALLBACK_APK_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest/download/${DEFAULT_APK_FILENAME}`;
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases`;

const CACHE_KEY = 'syncpay_github_release_cache_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

export interface ApkReleaseInfo {
  version: string;
  apkUrl: string;
  releasePageUrl: string;
  sizeBytes: number;
  sizeFormatted: string;
  downloadCount: number;
  publishedAt: string | null;
}

const DEFAULT_RELEASE_INFO: ApkReleaseInfo = {
  version: 'v1.0.0',
  apkUrl: FALLBACK_APK_URL,
  releasePageUrl: RELEASES_PAGE_URL,
  sizeBytes: 77908533,
  sizeFormatted: '74,3 MB',
  downloadCount: 0,
  publishedAt: null,
};

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '74,3 MB';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1).replace('.', ',')} MB`;
}

interface GitHubAssetRaw {
  name?: string;
  size?: number;
  download_count?: number;
  browser_download_url?: string;
}

interface GitHubReleaseRaw {
  tag_name?: string;
  draft?: boolean;
  prerelease?: boolean;
  html_url?: string;
  published_at?: string;
  assets?: GitHubAssetRaw[];
}

export async function fetchLatestApkRelease(): Promise<ApkReleaseInfo> {
  try {
    const cachedRaw = sessionStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as { timestamp: number; data: ApkReleaseInfo };
      if (parsed && Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.data?.apkUrl) {
        return parsed.data;
      }
    }
  } catch {
    // sessionStorage indisponível ou bloqueado
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      signal: controller.signal,
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });

    if (!res.ok) {
      return DEFAULT_RELEASE_INFO;
    }

    const releases = (await res.json()) as GitHubReleaseRaw[];
    if (!Array.isArray(releases) || releases.length === 0) {
      return DEFAULT_RELEASE_INFO;
    }

    let totalDownloads = 0;
    for (const rel of releases) {
      if (Array.isArray(rel.assets)) {
        for (const asset of rel.assets) {
          totalDownloads += asset.download_count || 0;
        }
      }
    }

    const latestRelease =
      releases.find((r) => !r.draft && !r.prerelease) ||
      releases.find((r) => !r.draft) ||
      releases[0];

    const apkAsset = latestRelease?.assets?.find(
      (a) =>
        a.name?.toLowerCase() === 'syncpay.apk' ||
        a.name?.toLowerCase().endsWith('.apk'),
    );

    const data: ApkReleaseInfo = {
      version: latestRelease?.tag_name || DEFAULT_RELEASE_INFO.version,
      apkUrl: apkAsset?.browser_download_url || FALLBACK_APK_URL,
      releasePageUrl: latestRelease?.html_url || RELEASES_PAGE_URL,
      sizeBytes: apkAsset?.size || DEFAULT_RELEASE_INFO.sizeBytes,
      sizeFormatted: formatFileSize(apkAsset?.size || DEFAULT_RELEASE_INFO.sizeBytes),
      downloadCount: totalDownloads,
      publishedAt: latestRelease?.published_at || null,
    };

    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }));
    } catch {
      // ignora erro de quota
    }

    return data;
  } catch {
    return DEFAULT_RELEASE_INFO;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export interface MobileEnvironmentInfo {
  isAndroid: boolean;
  isSamsung: boolean;
  isInAppBrowser: boolean;
  inAppAppName: string | null;
}

export function detectMobileEnvironment(): MobileEnvironmentInfo {
  if (typeof navigator === 'undefined') {
    return { isAndroid: false, isSamsung: false, isInAppBrowser: false, inAppAppName: null };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isSamsung = /SamsungBrowser|SM-[A-Z0-9]+|SAMSUNG/i.test(ua);

  let inAppAppName: string | null = null;
  if (/Instagram/i.test(ua)) inAppAppName = 'Instagram';
  else if (/FBAN|FBAV|FB_IAB/i.test(ua)) inAppAppName = 'Facebook';
  else if (/WhatsApp/i.test(ua)) inAppAppName = 'WhatsApp';
  else if (/BytedanceWebview|TikTok/i.test(ua)) inAppAppName = 'TikTok';
  else if (/LinkedInApp/i.test(ua)) inAppAppName = 'LinkedIn';
  else if (/\bwv\b/i.test(ua) && isAndroid) inAppAppName = 'Navegador interno do app';

  return {
    isAndroid,
    isSamsung,
    isInAppBrowser: Boolean(inAppAppName),
    inAppAppName,
  };
}

/**
 * Dispara o download direto do APK na mesma aba para evitar bloqueio de pop-up
 * e abas em branco em navegadores Android modernos (Chrome / Samsung Internet).
 */
export function initiateSafeApkDownload(url: string): void {
  const targetUrl = url || FALLBACK_APK_URL;
  const link = document.createElement('a');
  link.href = targetUrl;
  link.setAttribute('download', DEFAULT_APK_FILENAME);
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
