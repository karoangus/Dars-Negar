import type { HtmlChallengeAsset } from '../domain/models';
import { computeChecksum, utf8ByteLength } from '../utils/formatters';

export const MAX_HTML_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export interface HtmlValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  detectedTitle: string | null;
  supportsBridgeV1: boolean;
  sizeBytes: number;
  checksum: string;
}

export function validateHtmlChallenge(
  fileName: string,
  content: string
): HtmlValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const trimmedName = (fileName || '').trim();
  if (!trimmedName) {
    errors.push('نام فایل HTML مشخص نشده است.');
  } else if (!/\.html?$/i.test(trimmedName)) {
    errors.push('فرمت فایل باید .html یا .htm باشد.');
  }

  if (typeof content !== 'string' || content.trim().length === 0) {
    errors.push('محتوای فایل HTML خالی است.');
    return {
      isValid: false,
      errors,
      warnings,
      detectedTitle: null,
      supportsBridgeV1: false,
      sizeBytes: 0,
      checksum: '00000000',
    };
  }

  // Binary / null-byte corruption check
  if (content.includes('\u0000')) {
    errors.push('فایل انتخاب‌شده باینری یا آسیب‌دیده است و ساختار متنی HTML معتبر ندارد.');
  }

  const sizeBytes = utf8ByteLength(content);
  if (sizeBytes > MAX_HTML_SIZE_BYTES) {
    errors.push('حجم فایل HTML بیش از حد مجاز (۱۵ مگابایت) است.');
  }

  // Must contain actual HTML tags
  const hasHtmlStructure = /<\s*(?:!doctype\s+html|html|head|body|main|section|div)\b/i.test(
    content
  );
  if (!hasHtmlStructure) {
    errors.push(
      'فایل فاقد تگ‌های استاندارد HTML است (تگ‌های پایه مانند <html> یا <body> یافت نشدند).'
    );
  }

  // Check truncated / unbalanced <script> tags (a classic sign of corrupted HTML upload)
  const openScripts = (content.match(/<\s*script\b[^>]*>/gi) || []).length;
  const closeScripts = (content.match(/<\s*\/\s*script\s*>/gi) || []).length;
  if (openScripts !== closeScripts) {
    errors.push(
      'ساختار تگ‌های <script> در فایل ناقص یا خراب است (تعداد تگ باز و بسته برابر نیست).'
    );
  }

  const openStyles = (content.match(/<\s*style\b[^>]*>/gi) || []).length;
  const closeStyles = (content.match(/<\s*\/\s*style\s*>/gi) || []).length;
  if (openStyles !== closeStyles) {
    errors.push(
      'ساختار تگ‌های <style> در فایل ناقص یا خراب است (تعداد تگ باز و بسته برابر نیست).'
    );
  }

  let detectedTitle: string | null = null;
  let supportsBridgeV1 = false;

  if (typeof DOMParser !== 'undefined' && errors.length === 0) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(content, 'text/html');
      const titleText = doc.querySelector('title')?.textContent?.trim();
      if (titleText) {
        detectedTitle = titleText;
      }

      const bridgeMeta = doc
        .querySelector('meta[name="darsnegar-bridge"]')
        ?.getAttribute('content');
      if (bridgeMeta === '1.0' || content.includes('darsnegar-bridge')) {
        supportsBridgeV1 = true;
      }

      const bodyHtml = doc.body?.innerHTML?.trim() ?? '';
      if (!bodyHtml && openScripts === 0) {
        errors.push('بدنه (<body>) فایل HTML کاملاً خالی است و محتوای قابل نمایش ندارد.');
      }

      if (!doc.querySelector('meta[charset]') && !/charset\s*=/i.test(content)) {
        warnings.push(
          'تگ meta charset در فایل دیده نشد؛ پیشنهاد می‌شود از UTF-8 برای نمایش صحیح متون فارسی استفاده شود.'
        );
      }
    } catch {
      errors.push('تجزیه ساختار فایل HTML با خطا مواجه شد؛ فایل نامعتبر است.');
    }
  } else {
    const titleMatch = content.match(/<\s*title[^>]*>([\s\S]*?)<\s*\/\s*title\s*>/i);
    if (titleMatch?.[1]?.trim()) {
      detectedTitle = titleMatch[1].trim();
    }
    supportsBridgeV1 = content.includes('darsnegar-bridge');
  }

  if (!supportsBridgeV1 && errors.length === 0) {
    warnings.push(
      'این فایل از قرارداد ارتباطی darsnegar-bridge v1.0 استفاده نمی‌کند و در حالت «مستقل استاندارد» اجرا خواهد شد.'
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    detectedTitle,
    supportsBridgeV1,
    sizeBytes,
    checksum: computeChecksum(content),
  };
}

export function buildHtmlAsset(fileName: string, content: string): HtmlChallengeAsset {
  const validation = validateHtmlChallenge(fileName, content);
  if (!validation.isValid) {
    throw new Error(validation.errors.join(' '));
  }
  return {
    fileName: fileName.trim(),
    content,
    sizeBytes: validation.sizeBytes,
    mimeType: 'text/html',
    checksum: validation.checksum,
    supportsBridgeV1: validation.supportsBridgeV1,
  };
}
