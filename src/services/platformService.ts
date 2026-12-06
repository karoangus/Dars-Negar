import type {
  ActivityAction,
  ActivityLogEntry,
  Category,
  CategoryGroup,
  Challenge,
  ChallengeAttemptRecord,
  ChallengeCreateInput,
  ChallengeUpdateInput,
  CoverPreset,
  DarsNegarBackupBundle,
  GuestStudentProfile,
  StorageStats,
} from '../domain/models';
import type { ChallengeCompletedPayload } from '../domain/bridgeProtocol';
import type { IStorageRepository } from '../storage/storageRepository';
import { createSeedCategories, createSeedChallenges } from '../data/seedData';
import { buildHtmlAsset, validateHtmlChallenge } from './htmlValidator';
import { createSlug, generateId, utf8ByteLength } from '../utils/formatters';

export class PlatformService {
  private repo: IStorageRepository;

  constructor(repo: IStorageRepository) {
    this.repo = repo;
  }

  async initialize(): Promise<void> {
    await this.repo.init();
    const seeded = await this.repo.isSeeded();
    if (!seeded) {
      const categories = createSeedCategories();
      const challenges = createSeedChallenges();

      for (const cat of categories) {
        await this.repo.saveCategory(cat);
      }
      for (const ch of challenges) {
        await this.repo.saveChallenge(ch);
      }

      const defaultProfile: GuestStudentProfile = {
        id: 'guest-default',
        displayName: 'دانش‌آموز مهمان',
        grade: 'پایه دهم',
        field: 'علوم انسانی',
        schoolName: '',
        mode: 'guest',
        badges: ['کاوشگر آغازین درس‌نگار'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await this.repo.saveGuestProfile(defaultProfile);

      await this.logActivity(
        'challenge_created',
        'راه‌اندازی اولیه زیرساخت درس‌نگار',
        undefined,
        'سه چالش نمونه و شش دسته‌بندی پایه با موفقیت بارگذاری شدند.'
      );
      await this.repo.markSeeded();
    }
  }

  private async logActivity(
    action: ActivityAction,
    targetTitle: string,
    targetId?: string,
    details = ''
  ): Promise<void> {
    const entry: ActivityLogEntry = {
      id: generateId('log'),
      action,
      targetTitle,
      targetId,
      details,
      timestamp: new Date().toISOString(),
    };
    await this.repo.appendActivityLog(entry);
  }

  private async ensureUniqueSlug(desiredSlug: string, ignoreChallengeId?: string): Promise<string> {
    const base = createSlug(desiredSlug, 'challenge');
    const all = await this.repo.getAllChallenges();
    const taken = new Set(
      all.filter((c) => c.id !== ignoreChallengeId).map((c) => c.slug.toLowerCase())
    );
    if (!taken.has(base.toLowerCase())) return base;
    let counter = 2;
    while (taken.has(`${base}-${counter}`.toLowerCase())) {
      counter++;
    }
    return `${base}-${counter}`;
  }

  async listChallenges(): Promise<Challenge[]> {
    return this.repo.getAllChallenges();
  }

  async listPublishedChallenges(): Promise<Challenge[]> {
    const all = await this.repo.getAllChallenges();
    return all.filter((c) => c.published);
  }

  async getChallengeBySlugOrId(identifier: string): Promise<Challenge | null> {
    const decoded = decodeURIComponent(identifier);
    const bySlug = await this.repo.getChallengeBySlug(decoded);
    if (bySlug) return bySlug;
    return this.repo.getChallengeById(decoded);
  }

  async createChallenge(input: ChallengeCreateInput): Promise<Challenge> {
    if (!input.title.trim()) {
      throw new Error('عنوان چالش الزامی است.');
    }
    if (!input.subject.trim()) {
      throw new Error('نام درس الزامی است.');
    }

    const htmlAsset = buildHtmlAsset(input.htmlFileName, input.htmlContent);
    const slug = await this.ensureUniqueSlug(input.slug || input.title);
    const now = new Date().toISOString();

    const challenge: Challenge = {
      id: generateId('ch'),
      title: input.title.trim(),
      slug,
      subject: input.subject.trim(),
      grade: input.grade.trim() || 'عمومی',
      field: input.field.trim() || 'عمومی',
      chapter: input.chapter.trim() || 'درس اول',
      description: input.description.trim(),
      designer: input.designer?.trim() || undefined,
      thumbnail: input.thumbnail?.trim() ?? '',
      coverPreset: input.coverPreset ?? 'emerald',
      difficulty: input.difficulty,
      questionCount:
        input.questionCount !== undefined && input.questionCount > 0
          ? Math.round(input.questionCount)
          : undefined,
      categoryIds: Array.from(new Set(input.categoryIds)),
      tags: input.tags.map((t) => t.trim()).filter(Boolean),
      htmlFile: htmlAsset,
      featured: Boolean(input.featured),
      isDemoInfrastructure: Boolean(input.isDemoInfrastructure),
      createdAt: now,
      updatedAt: now,
      published: input.published,
      version: 1,
    };

    await this.repo.saveChallenge(challenge);
    await this.logActivity(
      'challenge_created',
      challenge.title,
      challenge.id,
      `افزودن چالش جدید در درس «${challenge.subject}» (${challenge.published ? 'منتشرشده' : 'پیش‌نویس'})`
    );

    return challenge;
  }

  async updateChallenge(id: string, patch: ChallengeUpdateInput): Promise<Challenge> {
    const existing = await this.repo.getChallengeById(id);
    if (!existing) {
      throw new Error('چالش موردنظر یافت نشد.');
    }

    const nextTitle = patch.title !== undefined ? patch.title.trim() : existing.title;
    if (!nextTitle) {
      throw new Error('عنوان چالش نمی‌تواند خالی باشد.');
    }

    const nextSlug =
      patch.slug !== undefined && patch.slug.trim() !== existing.slug
        ? await this.ensureUniqueSlug(patch.slug, id)
        : existing.slug;

    const updated: Challenge = {
      ...existing,
      title: nextTitle,
      slug: nextSlug,
      subject: patch.subject !== undefined ? patch.subject.trim() : existing.subject,
      grade: patch.grade !== undefined ? patch.grade.trim() : existing.grade,
      field: patch.field !== undefined ? patch.field.trim() : existing.field,
      chapter: patch.chapter !== undefined ? patch.chapter.trim() : existing.chapter,
      description:
        patch.description !== undefined ? patch.description.trim() : existing.description,
      designer:
        patch.designer !== undefined ? patch.designer.trim() || undefined : existing.designer,
      thumbnail: patch.thumbnail !== undefined ? patch.thumbnail : existing.thumbnail,
      coverPreset: patch.coverPreset !== undefined ? patch.coverPreset : existing.coverPreset,
      difficulty: patch.difficulty !== undefined ? patch.difficulty : existing.difficulty,
      questionCount:
        patch.questionCount !== undefined
          ? patch.questionCount > 0
            ? Math.round(patch.questionCount)
            : undefined
          : existing.questionCount,
      categoryIds:
        patch.categoryIds !== undefined
          ? Array.from(new Set(patch.categoryIds))
          : existing.categoryIds,
      tags:
        patch.tags !== undefined
          ? patch.tags.map((t) => t.trim()).filter(Boolean)
          : existing.tags,
      published: patch.published !== undefined ? patch.published : existing.published,
      featured: patch.featured !== undefined ? patch.featured : existing.featured,
      updatedAt: new Date().toISOString(),
    };

    await this.repo.saveChallenge(updated);
    await this.logActivity(
      'challenge_updated',
      updated.title,
      updated.id,
      'اطلاعات شناسنامه‌ای و دسته‌بندی چالش ویرایش شد.'
    );

    return updated;
  }

  async replaceChallengeHtml(
    id: string,
    fileName: string,
    htmlContent: string
  ): Promise<Challenge> {
    const existing = await this.repo.getChallengeById(id);
    if (!existing) {
      throw new Error('چالش موردنظر برای جایگزینی فایل یافت نشد.');
    }

    const htmlAsset = buildHtmlAsset(fileName, htmlContent);
    const updated: Challenge = {
      ...existing,
      htmlFile: htmlAsset,
      version: existing.version + 1,
      updatedAt: new Date().toISOString(),
    };

    await this.repo.saveChallenge(updated);
    await this.logActivity(
      'html_replaced',
      updated.title,
      updated.id,
      `فایل HTML با «${htmlAsset.fileName}» جایگزین شد (ارتقا به نسخه ${updated.version}).`
    );

    return updated;
  }

  async setChallengePublished(id: string, published: boolean): Promise<Challenge> {
    const existing = await this.repo.getChallengeById(id);
    if (!existing) {
      throw new Error('چالش موردنظر یافت نشد.');
    }

    const updated: Challenge = {
      ...existing,
      published,
      updatedAt: new Date().toISOString(),
    };

    await this.repo.saveChallenge(updated);
    await this.logActivity(
      published ? 'challenge_published' : 'challenge_unpublished',
      updated.title,
      updated.id,
      published
        ? 'چالش منتشر شد و در صفحه اصلی قابل مشاهده است.'
        : 'چالش از حالت انتشار خارج و به پیش‌نویس منتقل شد.'
    );

    return updated;
  }

  async deleteChallenge(id: string): Promise<void> {
    const existing = await this.repo.getChallengeById(id);
    if (!existing) return;
    await this.repo.deleteChallenge(id);
    await this.logActivity(
      'challenge_deleted',
      existing.title,
      id,
      `چالش «${existing.title}» به‌صورت دائمی حذف شد.`
    );
  }

  // Categories
  async listCategories(): Promise<Category[]> {
    return this.repo.getAllCategories();
  }

  async createCategory(input: {
    name: string;
    group: CategoryGroup;
    description?: string;
    color?: CoverPreset;
  }): Promise<Category> {
    const trimmed = input.name.trim();
    if (!trimmed) {
      throw new Error('نام دسته‌بندی الزامی است.');
    }
    const existing = await this.repo.getAllCategories();
    if (existing.some((c) => c.name === trimmed)) {
      throw new Error('دسته‌بندی با همین نام از قبل وجود دارد.');
    }

    const maxOrder = existing.reduce((max, c) => Math.max(max, c.order), 0);
    const category: Category = {
      id: generateId('cat'),
      name: trimmed,
      slug: createSlug(trimmed, 'cat'),
      group: input.group,
      description: input.description?.trim() || 'دسته‌بندی سفارشی اضافه‌شده در پنل مدیریت',
      color: input.color ?? 'emerald',
      order: maxOrder + 1,
      isDefaultSeed: false,
      createdAt: new Date().toISOString(),
    };

    await this.repo.saveCategory(category);
    await this.logActivity(
      'category_created',
      category.name,
      category.id,
      `دسته‌بندی جدید «${category.name}» اضافه شد.`
    );
    return category;
  }

  async deleteCategory(id: string): Promise<void> {
    const categories = await this.repo.getAllCategories();
    const target = categories.find((c) => c.id === id);
    if (!target) return;

    await this.repo.deleteCategory(id);
    const challenges = await this.repo.getAllChallenges();
    for (const ch of challenges) {
      if (ch.categoryIds.includes(id)) {
        await this.repo.saveChallenge({
          ...ch,
          categoryIds: ch.categoryIds.filter((cid) => cid !== id),
        });
      }
    }

    await this.logActivity(
      'category_deleted',
      target.name,
      id,
      `دسته‌بندی «${target.name}» حذف شد.`
    );
  }

  // Guest Profile & Attempts
  async getGuestProfile(): Promise<GuestStudentProfile> {
    const existing = await this.repo.getGuestProfile();
    if (existing) return existing;
    const fallback: GuestStudentProfile = {
      id: 'guest-default',
      displayName: 'دانش‌آموز مهمان',
      grade: 'پایه دهم',
      field: 'علوم انسانی',
      mode: 'guest',
      badges: ['کاوشگر آغازین درس‌نگار'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveGuestProfile(fallback);
    return fallback;
  }

  async updateGuestProfile(patch: Partial<GuestStudentProfile>): Promise<GuestStudentProfile> {
    const current = await this.getGuestProfile();
    const updated: GuestStudentProfile = {
      ...current,
      displayName:
        patch.displayName !== undefined
          ? patch.displayName.trim() || 'دانش‌آموز مهمان'
          : current.displayName,
      grade: patch.grade !== undefined ? patch.grade.trim() : current.grade,
      field: patch.field !== undefined ? patch.field.trim() : current.field,
      schoolName: patch.schoolName !== undefined ? patch.schoolName.trim() : current.schoolName,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveGuestProfile(updated);
    return updated;
  }

  async listAttempts(): Promise<ChallengeAttemptRecord[]> {
    return this.repo.getAttempts();
  }

  async recordAttemptStart(challenge: Challenge): Promise<ChallengeAttemptRecord> {
    const attempt: ChallengeAttemptRecord = {
      id: generateId('att'),
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      subject: challenge.subject,
      startedAt: new Date().toISOString(),
      completedViaBridge: false,
    };
    await this.repo.saveAttempt(attempt);
    return attempt;
  }

  async recordAttemptCompletion(
    attemptId: string,
    payload: ChallengeCompletedPayload
  ): Promise<ChallengeAttemptRecord | null> {
    const attempts = await this.repo.getAttempts();
    const target = attempts.find((a) => a.id === attemptId);
    if (!target) return null;

    const updated: ChallengeAttemptRecord = {
      ...target,
      completedAt: new Date().toISOString(),
      score: payload.score,
      maxScore: payload.maxScore,
      correctCount: payload.correctCount,
      wrongCount: payload.wrongCount,
      unansweredCount: payload.unansweredCount,
      durationSeconds: payload.durationSeconds,
      completedViaBridge: true,
    };
    await this.repo.saveAttempt(updated);

    // Award guest milestone badges automatically
    const profile = await this.getGuestProfile();
    const nextBadges = new Set(profile.badges);
    nextBadges.add('تکمیل‌کننده نخستین چالش');
    if (payload.maxScore > 0 && payload.score / payload.maxScore >= 0.85) {
      nextBadges.add('عملکرد درخشان بالای ۸۵٪');
    }
    if (nextBadges.size !== profile.badges.length) {
      await this.repo.saveGuestProfile({
        ...profile,
        badges: Array.from(nextBadges),
        updatedAt: new Date().toISOString(),
      });
    }

    return updated;
  }

  async listActivityLogs(limit = 35): Promise<ActivityLogEntry[]> {
    return this.repo.getActivityLogs(limit);
  }

  async computeStorageStats(): Promise<StorageStats> {
    const [challenges, categories] = await Promise.all([
      this.repo.getAllChallenges(),
      this.repo.getAllCategories(),
    ]);

    const challengesBytes = challenges.reduce(
      (sum, c) => sum + (c.htmlFile?.sizeBytes || utf8ByteLength(c.htmlFile?.content || '')),
      0
    );
    const metadataApproxBytes = utf8ByteLength(JSON.stringify(categories)) + challenges.length * 900;
    let usedBytes = challengesBytes + metadataApproxBytes;
    let quotaBytes: number | null = null;

    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.estimate === 'function'
    ) {
      try {
        const est = await navigator.storage.estimate();
        if (typeof est.usage === 'number' && est.usage > 0) {
          usedBytes = Math.max(usedBytes, est.usage);
        }
        if (typeof est.quota === 'number' && est.quota > 0) {
          quotaBytes = est.quota;
        }
      } catch {
        // Ignore quota estimation errors in restricted contexts
      }
    }

    const publishedChallenges = challenges.filter((c) => c.published).length;
    const distinctSubjects = new Set(challenges.map((c) => c.subject.trim()).filter(Boolean)).size;

    return {
      usedBytes,
      quotaBytes,
      challengesBytes,
      totalChallenges: challenges.length,
      publishedChallenges,
      draftChallenges: challenges.length - publishedChallenges,
      distinctSubjects,
      totalCategories: categories.length,
    };
  }

  // Backup & Restore (Requirement 8)
  async exportBackupBundle(): Promise<DarsNegarBackupBundle> {
    const [challenges, categories, attempts, activityLogs] = await Promise.all([
      this.repo.getAllChallenges(),
      this.repo.getAllCategories(),
      this.repo.getAttempts(),
      this.repo.getActivityLogs(100),
    ]);

    await this.logActivity(
      'backup_exported',
      'پشتیبان کامل سامانه',
      undefined,
      `خروجی شامل ${challenges.length} چالش و ${categories.length} دسته‌بندی تهیه شد.`
    );

    return {
      schemaVersion: '1.0.0',
      platform: 'DarsNegar',
      exportedAt: new Date().toISOString(),
      challenges,
      categories,
      attempts,
      activityLogs,
    };
  }

  parseBackupBundle(jsonString: string): DarsNegarBackupBundle {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonString);
    } catch {
      throw new Error('فایل پشتیبان ساختار JSON معتبری ندارد.');
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('فرمت فایل پشتیبان نامعتبر است.');
    }

    const obj = parsed as Partial<DarsNegarBackupBundle>;
    if (obj.platform !== 'DarsNegar' || !Array.isArray(obj.challenges)) {
      throw new Error('این فایل متعلق به پشتیبان استاندارد درس‌نگار (DarsNegar) نیست.');
    }

    for (const ch of obj.challenges) {
      if (!ch || !ch.id || !ch.title || !ch.htmlFile || typeof ch.htmlFile.content !== 'string') {
        throw new Error('اطلاعات یکی از چالش‌های موجود در فایل پشتیبان ناقص یا آسیب‌دیده است.');
      }
      const check = validateHtmlChallenge(
        ch.htmlFile.fileName || 'challenge.html',
        ch.htmlFile.content
      );
      if (!check.isValid) {
        throw new Error(`فایل HTML چالش «${ch.title}» معتبر نیست: ${check.errors.join(' ')}`);
      }
    }

    return {
      schemaVersion: '1.0.0',
      platform: 'DarsNegar',
      exportedAt: obj.exportedAt || new Date().toISOString(),
      challenges: obj.challenges,
      categories: Array.isArray(obj.categories) ? obj.categories : [],
      attempts: Array.isArray(obj.attempts) ? obj.attempts : [],
      activityLogs: Array.isArray(obj.activityLogs) ? obj.activityLogs : [],
    };
  }

  async restoreBackupBundle(
    jsonString: string,
    mode: 'merge' | 'replace' = 'merge'
  ): Promise<{ restoredChallenges: number; restoredCategories: number }> {
    const bundle = this.parseBackupBundle(jsonString);

    if (mode === 'replace') {
      const nextCategories =
        bundle.categories.length > 0 ? bundle.categories : createSeedCategories();
      await this.repo.clearAndSaveCategories(nextCategories);
      await this.repo.clearAndSaveChallenges(bundle.challenges);
      if (bundle.attempts.length > 0) {
        await this.repo.clearAndSaveAttempts(bundle.attempts);
      }
      await this.logActivity(
        'backup_restored',
        'بازیابی کامل اطلاعات (جایگزینی)',
        undefined,
        `${bundle.challenges.length} چالش و ${nextCategories.length} دسته‌بندی جایگزین داده‌های قبلی شدند.`
      );
      return {
        restoredChallenges: bundle.challenges.length,
        restoredCategories: nextCategories.length,
      };
    }

    // Merge mode: preserves existing records and upserts incoming IDs safely
    const existingCats = await this.repo.getAllCategories();
    const catById = new Map(existingCats.map((c) => [c.id, c]));
    for (const cat of bundle.categories) {
      catById.set(cat.id, cat);
      await this.repo.saveCategory(cat);
    }

    const existingChallenges = await this.repo.getAllChallenges();
    const usedSlugs = new Set(existingChallenges.map((c) => c.slug));

    for (const ch of bundle.challenges) {
      const sameId = existingChallenges.find((e) => e.id === ch.id);
      let finalSlug = ch.slug;
      if (!sameId && usedSlugs.has(finalSlug)) {
        finalSlug = await this.ensureUniqueSlug(ch.slug, ch.id);
      }
      usedSlugs.add(finalSlug);
      await this.repo.saveChallenge({ ...ch, slug: finalSlug });
    }

    await this.logActivity(
      'backup_restored',
      'بازیابی اطلاعات (ادغام هوشمند)',
      undefined,
      `${bundle.challenges.length} چالش و ${bundle.categories.length} دسته‌بندی با داده‌های فعلی ادغام شدند.`
    );

    return {
      restoredChallenges: bundle.challenges.length,
      restoredCategories: bundle.categories.length,
    };
  }

  async resetToDefaultSeeds(): Promise<void> {
    const categories = createSeedCategories();
    const challenges = createSeedChallenges();
    await this.repo.clearAndSaveCategories(categories);
    await this.repo.clearAndSaveChallenges(challenges);
    await this.logActivity(
      'backup_restored',
      'بازنشانی داده‌های نمونه اولیه',
      undefined,
      'چالش‌ها و دسته‌بندی‌های پیش‌فرض سامانه بازگردانی شدند.'
    );
  }
}
