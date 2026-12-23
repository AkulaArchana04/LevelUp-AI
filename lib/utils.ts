import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatXP(xp: number): string {
  if (xp >= 1000000) return `${(xp / 1000000).toFixed(1)}M`;
  if (xp >= 1000) return `${(xp / 1000).toFixed(1)}K`;
  return xp.toString();
}

export function getLevelProgress(xp: number, currentLevel: number): number {
  const levelThresholds = [0, 500, 1500, 3500, 7000, 13000, 23000, 38000, 60000, 90000];
  const min = levelThresholds[currentLevel - 1] ?? 0;
  const max = levelThresholds[currentLevel] ?? 999999;
  return Math.min(((xp - min) / (max - min)) * 100, 100);
}

export function getXPForNextLevel(xp: number, currentLevel: number): number {
  const levelThresholds = [0, 500, 1500, 3500, 7000, 13000, 23000, 38000, 60000, 90000];
  return (levelThresholds[currentLevel] ?? 999999) - xp;
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatRelativeTime(date: string): string {
  const now = new Date();
  const then = new Date(date);
  const diff = now.getTime() - then.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatDate(date);
}

export function getRarityColor(rarity: string): string {
  const colors: Record<string, string> = {
    common: '#94a3b8',
    uncommon: '#22c55e',
    rare: '#3b82f6',
    epic: '#8b5cf6',
    legendary: '#f59e0b',
  };
  return colors[rarity] ?? '#94a3b8';
}

export function getRarityGradient(rarity: string): string {
  const gradients: Record<string, string> = {
    common: 'from-slate-500/20 to-slate-600/20',
    uncommon: 'from-green-500/20 to-emerald-600/20',
    rare: 'from-blue-500/20 to-blue-600/20',
    epic: 'from-violet-500/20 to-purple-600/20',
    legendary: 'from-amber-500/20 to-yellow-600/20',
  };
  return gradients[rarity] ?? 'from-slate-500/20 to-slate-600/20';
}

export function getReadinessColor(score: number): string {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#f59e0b';
  if (score >= 40) return '#f97316';
  return '#ef4444';
}

export function getReadinessLabel(score: number): string {
  if (score >= 80) return 'Industry Ready';
  if (score >= 60) return 'Almost Ready';
  if (score >= 40) return 'In Progress';
  return 'Getting Started';
}

export function truncate(str: string, length: number): string {
  return str.length > length ? str.slice(0, length) + '...' : str;
}

export function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function slugify(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
