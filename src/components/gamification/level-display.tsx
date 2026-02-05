'use client';

import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

type GamificationStats = {
    xp: number;
    level: number;
    nextLevelXp: number;
    progress: number;
};

async function fetchGamificationStats(): Promise<GamificationStats> {
    const res = await fetch('/api/gamification');
    if (!res.ok) {
        throw new Error('Failed to fetch gamification stats');
    }
    return res.json();
}

export function LevelDisplay({ className }: { className?: string }) {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['gamification'],
        queryFn: fetchGamificationStats,
    });

    if (isLoading) {
        return (
            <div className={cn("flex items-center gap-3", className)}>
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-1">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-2 w-24" />
                </div>
            </div>
        );
    }

    if (isError || !data) {
        return null;
    }

    return (
        <div className={cn("flex items-center gap-3 rounded-lg border border-token bg-[var(--color-surface)] p-3 shadow-sm", className)}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-white font-bold shadow-sm">
                {data.level}
            </div>
            <div className="flex-1 min-w-[120px]">
                <div className="flex justify-between text-xs font-medium text-foreground/80">
                    <span>Level {data.level}</span>
                    <span>{data.xp} XP</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                        className="h-full rounded-full bg-[var(--color-accent)] transition-all duration-500 ease-out"
                        style={{ width: `${data.progress}%` }}
                    />
                </div>
                <div className="mt-1 text-[10px] text-foreground/50 text-right">
                    Next: {data.nextLevelXp} XP
                </div>
            </div>
        </div>
    );
}
