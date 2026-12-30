export type CreationArchetype =
  | 'playable-toy'
  | 'micro-tool'
  | 'simulator'
  | 'visual-story'
  | 'product-mvp'
  | 'decision-sandbox'
  | 'audio-visual'
  | 'action-kit'
  | 'wildcard';

export interface IssueIndexEntry {
  date: string;
  issueNumber: number;
  headline: string;
  top3Titles: string[];
  coverImage: string;
}

export interface IssueIndex {
  latest: string;
  issues: IssueIndexEntry[];
}

export interface Top10Item {
  rank: number;
  title: string;
  category: string;
  region: string;
  summary: string;
  sparkQuestion: string;
  sourceName: string;
  sourceUrl: string;
  creationId?: string;
}

export interface CreationItem {
  id: string;
  fromRank: number;
  title: string;
  archetype: CreationArchetype;
  archetypeLabel: string;
  pitch: string;
  entryPath: string;
  coverPath: string;
  highlights?: string[];
}

export interface DailyIssue {
  date: string;
  issueNumber: number;
  headline: string;
  editorNote: string;
  top10: Top10Item[];
  top3Creations: CreationItem[];
}

export interface SparkNote {
  id: string;
  issueDate: string;
  targetType: 'creation' | 'top10' | 'general';
  targetTitle: string;
  content: string;
  createdAt: string;
}

export const ARCHETYPE_META: Record<
  CreationArchetype,
  { emoji: string; label: string; badgeBg: string; badgeText: string }
> = {
  'playable-toy': {
    emoji: '🕹️',
    label: '交互小玩具',
    badgeBg: 'bg-[#FFE5DF]',
    badgeText: 'text-[#B42914]',
  },
  'micro-tool': {
    emoji: '🛠️',
    label: '即开微工具',
    badgeBg: 'bg-[#E1EAFF]',
    badgeText: 'text-[#183BB5]',
  },
  simulator: {
    emoji: '🧪',
    label: '交互模拟器',
    badgeBg: 'bg-[#EAF8BA]',
    badgeText: 'text-[#395408]',
  },
  'visual-story': {
    emoji: '🎨',
    label: '互动图解',
    badgeBg: 'bg-[#F3E6FF]',
    badgeText: 'text-[#6223A8]',
  },
  'product-mvp': {
    emoji: '🚀',
    label: '产品 MVP',
    badgeBg: 'bg-[#FFF0CC]',
    badgeText: 'text-[#8C5300]',
  },
  'decision-sandbox': {
    emoji: '🎭',
    label: '思辨沙盘',
    badgeBg: 'bg-[#FFE3F0]',
    badgeText: 'text-[#9E1955]',
  },
  'audio-visual': {
    emoji: '🎵',
    label: '声画实验',
    badgeBg: 'bg-[#DDF7F5]',
    badgeText: 'text-[#0E5E59]',
  },
  'action-kit': {
    emoji: '📦',
    label: '行动套件',
    badgeBg: 'bg-[#ECEAE4]',
    badgeText: 'text-[#2B2A27]',
  },
  wildcard: {
    emoji: '✨',
    label: '自由整活',
    badgeBg: 'bg-[#C9F04B]',
    badgeText: 'text-[#141413]',
  },
};
