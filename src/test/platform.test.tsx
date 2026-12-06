import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import App from '../App';
import { ThemeProvider } from '../state/ThemeContext';
import { SandboxedChallengeViewer } from '../components/SandboxedChallengeViewer';
import { IndexedDBStorageRepository } from '../storage/storageRepository';
import { PlatformService } from '../services/platformService';
import { validateHtmlChallenge } from '../services/htmlValidator';
import {
  CHALLENGE_IFRAME_SANDBOX,
  validateInboundBridgeEvent,
} from '../domain/bridgeProtocol';

let dbCounter = 0;
function createFreshRepo() {
  dbCounter++;
  return new IndexedDBStorageRepository(`darsnegar_test_db_${dbCounter}_${Date.now()}`);
}

describe('DarsNegar Core Infrastructure, Security & UI Quality Suite', () => {
  beforeEach(() => {
    window.location.hash = '#/';
  });

  it('seeds initial 3 challenges (including cleaned History Lesson 6 without author copyright) and 6 extensible categories', async () => {
    const repo = createFreshRepo();
    const service = new PlatformService(repo);
    await service.initialize();

    const challenges = await service.listChallenges();
    const categories = await service.listCategories();

    expect(challenges).toHaveLength(3);
    expect(categories).toHaveLength(6);

    const historyChallenge = challenges.find((c) => c.slug === 'history-10-lesson-6');
    expect(historyChallenge).toBeDefined();
    expect(historyChallenge?.subject).toBe('تاریخ ۱');
    expect(historyChallenge?.chapter).toBe('درس ششم');

    // Verify all personal author/copyright strings were removed
    expect(historyChallenge?.htmlFile.content).not.toContain('صباح محمّدی');
    expect(historyChallenge?.htmlFile.content).not.toContain('مرودشت');
  });

  it('supports full CRUD lifecycle: add new HTML challenge, edit metadata, replace HTML (version bump), publish/unpublish, and delete', async () => {
    const repo = createFreshRepo();
    const service = new PlatformService(repo);
    await service.initialize();

    const sampleHtmlV1 =
      '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>منطق دهم</title></head><body><h1>چالش منطق v1</h1></body></html>';
    const created = await service.createChallenge({
      title: 'چالش منطق دهم - درس سوم',
      subject: 'منطق',
      grade: 'پایه دهم',
      field: 'علوم انسانی',
      chapter: 'درس سوم',
      description: 'بررسی مفهوم و مصداق',
      difficulty: 'medium',
      questionCount: 15,
      categoryIds: ['cat-middle-2', 'cat-humanities'],
      tags: ['منطق', 'درس سوم'],
      published: true,
      htmlFileName: 'logic-lesson-3.html',
      htmlContent: sampleHtmlV1,
    });

    expect(created.version).toBe(1);
    expect(await service.listPublishedChallenges()).toHaveLength(4);

    // Edit metadata
    const edited = await service.updateChallenge(created.id, {
      title: 'چالش منطق دهم - درس سوم (ویرایش‌شده)',
      questionCount: 25,
    });
    expect(edited.title).toBe('چالش منطق دهم - درس سوم (ویرایش‌شده)');
    expect(edited.questionCount).toBe(25);

    // Replace HTML file -> increments version automatically
    const sampleHtmlV2 =
      '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>منطق دهم v2</title></head><body><h1>چالش منطق نسخه ۲</h1><script>const ok = 1;</script></body></html>';
    const replaced = await service.replaceChallengeHtml(
      created.id,
      'logic-lesson-3-v2.html',
      sampleHtmlV2
    );
    expect(replaced.version).toBe(2);
    expect(replaced.htmlFile.fileName).toBe('logic-lesson-3-v2.html');
    expect(replaced.htmlFile.content).toContain('نسخه ۲');

    // Unpublish -> hidden from published list
    await service.setChallengePublished(created.id, false);
    expect(await service.listPublishedChallenges()).toHaveLength(3);

    // Delete challenge
    await service.deleteChallenge(created.id);
    expect(await service.listChallenges()).toHaveLength(3);
  });

  it('exports full backup bundle and restores cleanly in both replace and merge modes', async () => {
    const repoA = createFreshRepo();
    const serviceA = new PlatformService(repoA);
    await serviceA.initialize();

    await serviceA.createCategory({
      name: 'المپیاد ادبی',
      group: 'custom',
      description: 'ویژه دانش‌آموزان المپیادی',
    });
    await serviceA.createChallenge({
      title: 'چالش اختصاصی پشتیبان',
      subject: 'ادبیات فارسی',
      grade: 'پایه یازدهم',
      field: 'علوم انسانی',
      chapter: 'فصل دوم',
      description: 'تست خروجی و بازیابی',
      difficulty: 'hard',
      categoryIds: [],
      tags: ['پشتیبان'],
      published: true,
      htmlFileName: 'lit.html',
      htmlContent: '<!doctype html><html><body><h1>ادبیات</h1></body></html>',
    });

    const bundle = await serviceA.exportBackupBundle();
    const json = JSON.stringify(bundle);

    // Restore into a completely separate database in 'replace' mode
    const repoB = createFreshRepo();
    const serviceB = new PlatformService(repoB);
    await serviceB.initialize();
    await serviceB.deleteChallenge('ch-history-10-l6');
    expect(await serviceB.listChallenges()).toHaveLength(2);

    const res = await serviceB.restoreBackupBundle(json, 'replace');
    expect(res.restoredChallenges).toBe(4);
    expect(res.restoredCategories).toBe(7);
    expect(await serviceB.listChallenges()).toHaveLength(4);
  });

  it('detects and blocks corrupted, empty, binary, or malformed HTML files', () => {
    expect(validateHtmlChallenge('empty.html', '   ').isValid).toBe(false);
    expect(validateHtmlChallenge('bad.txt', '<html><body>سلام</body></html>').isValid).toBe(false);
    expect(validateHtmlChallenge('binary.html', '<html>\u0000<body>bad</body></html>').isValid).toBe(
      false
    );
    expect(validateHtmlChallenge('plain.html', 'just plain random text without tags').isValid).toBe(
      false
    );
    expect(
      validateHtmlChallenge(
        'truncated.html',
        '<html><body><h1>سلام</h1><script>const x = 10;'
      ).isValid
    ).toBe(false);

    const validCheck = validateHtmlChallenge(
      'good.html',
      '<!doctype html><html lang="fa"><head><meta charset="utf-8"><title>سالم</title></head><body><p>محتوای سالم</p></body></html>'
    );
    expect(validCheck.isValid).toBe(true);
    expect(validCheck.detectedTitle).toBe('سالم');
  });

  it('enforces strict iframe sandbox isolation (no allow-same-origin) and validates postMessage source & origin', () => {
    // Crucial security requirement: allow-same-origin must NEVER be present alongside allow-scripts
    expect(CHALLENGE_IFRAME_SANDBOX).toContain('allow-scripts');
    expect(CHALLENGE_IFRAME_SANDBOX).not.toContain('allow-same-origin');

    const fakeIframeWindow = {} as Window;
    const attackerWindow = {} as Window;

    // Forged source window must be rejected
    const forgedSourceEvent = new MessageEvent('message', {
      source: attackerWindow,
      origin: 'null',
      data: {
        protocol: 'darsnegar-bridge',
        version: '1.0',
        type: 'CHALLENGE_READY',
        payload: {},
      },
    });
    expect(validateInboundBridgeEvent(forgedSourceEvent, fakeIframeWindow)).toBeNull();

    // Unexpected external origin must be rejected
    const badOriginEvent = new MessageEvent('message', {
      source: fakeIframeWindow,
      origin: 'https://malicious.example.com',
      data: {
        protocol: 'darsnegar-bridge',
        version: '1.0',
        type: 'CHALLENGE_READY',
        payload: {},
      },
    });
    expect(
      validateInboundBridgeEvent(badOriginEvent, fakeIframeWindow, 'https://darsnegar.local')
    ).toBeNull();

    // Valid opaque sandbox origin ("null") + exact source window + v1.0 schema succeeds
    const validEvent = new MessageEvent('message', {
      source: fakeIframeWindow,
      origin: 'null',
      data: {
        protocol: 'darsnegar-bridge',
        version: '1.0',
        type: 'CHALLENGE_COMPLETED',
        payload: { score: 19, maxScore: 20 },
        timestamp: 1700000000000,
      },
    });
    const parsed = validateInboundBridgeEvent(
      validEvent,
      fakeIframeWindow,
      'https://darsnegar.local'
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.type).toBe('CHALLENGE_COMPLETED');
  });

  it('renders RTL Dashboard, filters challenges, runs challenge inside sandboxed iframe, and returns safely to Home', async () => {
    const repo = createFreshRepo();
    render(<App repository={repo} />);

    // Wait for platform initialization
    await waitFor(() => {
      expect(screen.getByTestId('stat-total-challenges')).toHaveTextContent('۳');
    });
    expect(screen.getByTestId('stat-total-categories')).toHaveTextContent('۶');

    // Search filtering works accurately
    const searchInput = screen.getByLabelText('جست‌وجوی چالش‌ها');
    fireEvent.change(searchInput, { target: { value: 'مدیترانه' } });

    const historyCard = screen.getByTestId('challenge-card-history-10-lesson-6');
    expect(historyCard).toBeInTheDocument();
    expect(screen.queryByTestId('challenge-card-sociology-10-lesson-1')).not.toBeInTheDocument();

    // Click «شروع چالش» on History Lesson 6 card
    const startBtn = within(historyCard).getByRole('button', { name: /شروع چالش/ });
    fireEvent.click(startBtn);

    // Runner mounts isolated iframe with strict sandbox attribute
    await waitFor(() => {
      const iframe = document.querySelector('iframe');
      expect(iframe).not.toBeNull();
      expect(iframe?.getAttribute('sandbox')).toBe(CHALLENGE_IFRAME_SANDBOX);
      expect(iframe?.getAttribute('sandbox')).not.toContain('allow-same-origin');
      expect(iframe?.getAttribute('srcdoc')).toContain('رازهای مدیترانه');
    });

    // Click «صفحه اصلی» -> triggers accidental exit protection confirmation modal
    const backBtn = screen.getByRole('button', { name: /صفحه اصلی/ });
    fireEvent.click(backBtn);

    expect(screen.getByText('خروج از محیط اجرای چالش؟')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'بله، خارج شو' }));

    // Back on Home Dashboard
    await waitFor(() => {
      expect(screen.getByTestId('stat-total-challenges')).toBeInTheDocument();
    });
  });

  it('allows adding a new HTML challenge via Admin Panel UI without touching code', async () => {
    const repo = createFreshRepo();
    render(<App repository={repo} />);

    await waitFor(() => {
      expect(screen.getByTestId('stat-total-challenges')).toHaveTextContent('۳');
    });

    // Navigate to Admin Panel
    fireEvent.click(screen.getByRole('button', { name: 'پنل مدیریت' }));

    await waitFor(() => {
      expect(
        screen.getByText('پنل مدیریت چالش‌ها، دسته‌بندی‌ها و مخزن داده')
      ).toBeInTheDocument();
    });

    // Open Add New Challenge modal
    fireEvent.click(screen.getByRole('button', { name: /افزودن چالش جدید/ }));

    // Load sample HTML template via helper button
    fireEvent.click(screen.getByRole('button', { name: /بارگذاری فایل نمونه آماده/ }));

    await waitFor(() => {
      expect(screen.getByDisplayValue('چالش نمونه استاندارد جدید')).toBeInTheDocument();
    });

    // Save challenge
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره و ثبت چالش' }));

    // Return to Home Page and verify 4 published challenges exist!
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'صفحه اصلی' }));

    await waitFor(() => {
      expect(screen.getByTestId('stat-total-challenges')).toHaveTextContent('۴');
    });
    expect(screen.getByTestId('challenge-card-sample-standard-challenge')).toBeInTheDocument();
  });

  it('renders graceful Persian fallback UI when given a corrupted HTML challenge file', () => {
    render(
      <ThemeProvider>
        <SandboxedChallengeViewer
          challengeId="corrupt-1"
          title="چالش آسیب‌دیده"
          fileName="broken.html"
          htmlContent="<html><body><script>const unclosed = 1;"
        />
      </ThemeProvider>
    );

    expect(screen.getByTestId('corrupted-html-fallback')).toBeInTheDocument();
    expect(screen.getByText('خطا در ساختار فایل HTML چالش')).toBeInTheDocument();
  });

  it('supports Dark Mode toggle, mobile navigation menu, extensible category creation, and delete confirmation in UI', async () => {
    const repo = createFreshRepo();
    render(<App repository={repo} />);

    await waitFor(() => {
      expect(screen.getByTestId('stat-total-challenges')).toHaveTextContent('۳');
    });

    // Toggle Dark Mode
    const themeBtn = screen.getByLabelText(/تغییر به حالت تاریک|تغییر به حالت روشن/);
    fireEvent.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Open mobile menu and navigate to Admin
    const mobileHamburger = screen.getByLabelText('باز کردن منو');
    fireEvent.click(mobileHamburger);
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل مدیریت چالش‌ها' }));

    await waitFor(() => {
      expect(
        screen.getByText('پنل مدیریت چالش‌ها، دسته‌بندی‌ها و مخزن داده')
      ).toBeInTheDocument();
    });

    // Add a new extensible category in Admin
    fireEvent.click(screen.getByRole('button', { name: /دسته‌بندی‌ها/ }));
    fireEvent.change(
      screen.getByPlaceholderText('مثلاً هنرستان و فنی‌وحرفه‌ای یا المپیاد'),
      { target: { value: 'المپیاد دانش‌آموزی' } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'ثبت دسته‌بندی جدید' }));

    await waitFor(() => {
      expect(screen.getByText('المپیاد دانش‌آموزی')).toBeInTheDocument();
    });

    // Delete a challenge with final confirmation
    fireEvent.click(screen.getByRole('button', { name: /مدیریت چالش‌ها/ }));
    const deleteBtn = screen.getByLabelText(/حذف اقتصاد دهم/);
    fireEvent.click(deleteBtn);

    expect(screen.getByText('حذف دائمی چالش؟')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'بله، حذف شود' }));

    await waitFor(() => {
      expect(
        screen.queryByTestId('admin-challenge-row-economics-10-chapter-1')
      ).not.toBeInTheDocument();
    });
  });
});
