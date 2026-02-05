export const XP_PER_OBJECTIVE = 10;
export const XP_PER_LESSON = 50;

export function calculateLevel(xp: number): number {
    if (xp < 0) return 1;
    return Math.floor(Math.sqrt(xp / 100)) + 1;
}

export function calculateXpForLevel(level: number): number {
    if (level <= 1) return 0;
    return 100 * Math.pow(level - 1, 2);
}

export function calculateNextLevelXp(currentXp: number): number {
    const currentLevel = calculateLevel(currentXp);
    return calculateXpForLevel(currentLevel + 1);
}

export function calculateProgressToNextLevel(xp: number): number {
    const currentLevel = calculateLevel(xp);
    const currentLevelXp = calculateXpForLevel(currentLevel);
    const nextLevelXp = calculateXpForLevel(currentLevel + 1);

    const totalNeeded = nextLevelXp - currentLevelXp;
    const currentProgress = xp - currentLevelXp;

    if (totalNeeded === 0) return 100;

    return Math.min(100, Math.max(0, (currentProgress / totalNeeded) * 100));
}
