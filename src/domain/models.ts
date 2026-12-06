/**
 * Core Domain Models for DarsNegar (درس‌نگار)
 * Designed for modularity, separation of metadata vs. standalone HTML files,
 * and seamless future migration to a multi-user cloud backend & question bank.
 */

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type CategoryGroup = 'level' | 'field' | 'subject' | 'custom';

export type CoverPreset =
  | 'mediterranean'
  | 'sociology'
  | 'economics'
  | 'emerald'
  | 'amber'
  | 'indigo'
  | 'rose'
  | 'slate';

export interface HtmlChallengeAsset {
  /** Original uploaded or seeded file name (e.g. history-10-lesson-6.html) */
  fileName: string;
  /** Complete standalone HTML source stored independently of core app code */
  content: string;
  /** Size in UTF-8 bytes */
  sizeBytes: number;
  /** MIME type, always text/html */
  mimeType: string;
  /** Deterministic content hash for integrity & change detection */
  checksum: string;
  /** Whether the HTML declares or implements darsnegar-bridge v1.0 */
  supportsBridgeV1: boolean;
}

/**
 * Future-ready Question Bank reference metadata (Requirement 10)
 * Enables linking a standalone challenge to centralized or thousand-item question banks later.
 */
export interface QuestionBankLink {
  bankId?: string;
  estimatedQuestions?: number;
  topics?: string[];
  supportsCentralAnalytics?: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  slug: string;
  subject: string;
  grade: string;
  field: string;
  chapter: string;
  description: string;
  designer?: string;
  /** Data URL or external URL if custom image uploaded; empty string when using coverPreset */
  thumbnail: string;
  coverPreset: CoverPreset;
  difficulty: DifficultyLevel;
  /** Optional number of questions in the challenge / internal bank */
  questionCount?: number;
  questionBank?: QuestionBankLink;
  /** Linked extensible category IDs */
  categoryIds: string[];
  tags: string[];
  /** Standalone HTML payload kept isolated from platform core */
  htmlFile: HtmlChallengeAsset;
  /** Highlighted in Recommended Challenges section */
  featured: boolean;
  /** Marks initial test/infrastructure challenges so they aren't confused with real curriculum */
  isDemoInfrastructure?: boolean;
  createdAt: string;
  updatedAt: string;
  published: boolean;
  version: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  group: CategoryGroup;
  description: string;
  color: CoverPreset;
  order: number;
  isDefaultSeed?: boolean;
  createdAt: string;
}

export type ActivityAction =
  | 'challenge_created'
  | 'challenge_updated'
  | 'html_replaced'
  | 'challenge_published'
  | 'challenge_unpublished'
  | 'challenge_deleted'
  | 'category_created'
  | 'category_deleted'
  | 'backup_exported'
  | 'backup_restored';

export interface ActivityLogEntry {
  id: string;
  action: ActivityAction;
  targetTitle: string;
  targetId?: string;
  details: string;
  timestamp: string;
}

/**
 * Guest Student Profile & History (Requirement 9)
 * Prepared for future online Student Accounts, Exam History, Badges, and Leaderboards.
 */
export interface GuestStudentProfile {
  id: string;
  displayName: string;
  grade: string;
  field: string;
  schoolName?: string;
  mode: 'guest' | 'authenticated_future';
  badges: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ChallengeAttemptRecord {
  id: string;
  challengeId: string;
  challengeTitle: string;
  subject: string;
  startedAt: string;
  completedAt?: string;
  score?: number;
  maxScore?: number;
  correctCount?: number;
  wrongCount?: number;
  unansweredCount?: number;
  durationSeconds?: number;
  completedViaBridge: boolean;
}

export interface StorageStats {
  usedBytes: number;
  quotaBytes: number | null;
  challengesBytes: number;
  totalChallenges: number;
  publishedChallenges: number;
  draftChallenges: number;
  distinctSubjects: number;
  totalCategories: number;
}

export interface DarsNegarBackupBundle {
  schemaVersion: '1.0.0';
  platform: 'DarsNegar';
  exportedAt: string;
  challenges: Challenge[];
  categories: Category[];
  attempts: ChallengeAttemptRecord[];
  activityLogs: ActivityLogEntry[];
}

export interface ChallengeCreateInput {
  title: string;
  slug?: string;
  subject: string;
  grade: string;
  field: string;
  chapter: string;
  description: string;
  designer?: string;
  thumbnail?: string;
  coverPreset?: CoverPreset;
  difficulty: DifficultyLevel;
  questionCount?: number;
  categoryIds: string[];
  tags: string[];
  published: boolean;
  featured?: boolean;
  isDemoInfrastructure?: boolean;
  htmlFileName: string;
  htmlContent: string;
}

export interface ChallengeUpdateInput {
  title?: string;
  slug?: string;
  subject?: string;
  grade?: string;
  field?: string;
  chapter?: string;
  description?: string;
  designer?: string;
  thumbnail?: string;
  coverPreset?: CoverPreset;
  difficulty?: DifficultyLevel;
  questionCount?: number;
  categoryIds?: string[];
  tags?: string[];
  published?: boolean;
  featured?: boolean;
}
