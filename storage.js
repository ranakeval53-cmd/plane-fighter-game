/**
 * Storage Manager - Handles LocalStorage persistence for High Scores, Settings, & Stats
 */
class StorageManager {
    constructor() {
        this.STORAGE_KEY_BEST_SCORE = 'fighter_game_best_score';
        this.STORAGE_KEY_STATS = 'fighter_game_stats';
        this.STORAGE_KEY_SETTINGS = 'fighter_game_settings';

        this.initDefaults();
    }

    initDefaults() {
        if (localStorage.getItem(this.STORAGE_KEY_BEST_SCORE) === null) {
            localStorage.setItem(this.STORAGE_KEY_BEST_SCORE, '0');
        }

        if (localStorage.getItem(this.STORAGE_KEY_STATS) === null) {
            const defaultStats = {
                totalKills: 0,
                totalTime: 0,
                totalCoins: 0,
                gamesPlayed: 0,
                bossesDefeated: 0
            };
            localStorage.setItem(this.STORAGE_KEY_STATS, JSON.stringify(defaultStats));
        }

        if (localStorage.getItem(this.STORAGE_KEY_SETTINGS) === null) {
            const defaultSettings = {
                sfxVolume: 0.8,
                bgmVolume: 0.5,
                muted: false,
                showFps: true,
                touchControls: false,
                controlMode: 'keyboard'
            };
            localStorage.setItem(this.STORAGE_KEY_SETTINGS, JSON.stringify(defaultSettings));
        }
    }

    getBestScore() {
        return parseInt(localStorage.getItem(this.STORAGE_KEY_BEST_SCORE) || '0', 10);
    }

    saveScore(currentScore, timeSurvivedSeconds, coinsCollected = 0) {
        const currentBest = this.getBestScore();
        let isNewRecord = false;

        if (currentScore > currentBest) {
            localStorage.setItem(this.STORAGE_KEY_BEST_SCORE, currentScore.toString());
            isNewRecord = true;
        }

        // Update overall stats
        const stats = this.getStats();
        stats.totalKills += Math.floor(currentScore / 10);
        stats.totalTime += Math.floor(timeSurvivedSeconds);
        stats.totalCoins += coinsCollected;
        stats.gamesPlayed += 1;
        localStorage.setItem(this.STORAGE_KEY_STATS, JSON.stringify(stats));

        return {
            isNewRecord,
            bestScore: Math.max(currentBest, currentScore)
        };
    }

    recordBossDefeat() {
        const stats = this.getStats();
        stats.bossesDefeated = (stats.bossesDefeated || 0) + 1;
        localStorage.setItem(this.STORAGE_KEY_STATS, JSON.stringify(stats));
    }

    getStats() {
        try {
            return JSON.parse(localStorage.getItem(this.STORAGE_KEY_STATS)) || {
                totalKills: 0, totalTime: 0, totalCoins: 0, gamesPlayed: 0, bossesDefeated: 0
            };
        } catch (e) {
            return { totalKills: 0, totalTime: 0, totalCoins: 0, gamesPlayed: 0, bossesDefeated: 0 };
        }
    }

    getSettings() {
        try {
            return JSON.parse(localStorage.getItem(this.STORAGE_KEY_SETTINGS)) || {
                sfxVolume: 0.8, bgmVolume: 0.5, muted: false, showFps: true
            };
        } catch (e) {
            return { sfxVolume: 0.8, bgmVolume: 0.5, muted: false, showFps: true };
        }
    }

    saveSettings(settings) {
        localStorage.setItem(this.STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    }
}

// Global instance export
window.storageManager = new StorageManager();
