import { createHash } from 'crypto';

export interface ProofOfWorkChallenge {
    challengeId: string;
    difficulty: number;
    timestamp: number;
    target: string;
}

export interface ProofOfWorkSolution {
    challengeId: string;
    nonce: number;
    hash: string;
}

/**
 * Generates a new proof of work challenge
 * This runs on the frontend but doesn't consume processing power
 */
export function generateChallenge(difficulty: number = 4): ProofOfWorkChallenge {
    const challengeId = generateRandomString(32);
    const timestamp = Date.now();

    // Target is the required number of leading zeros
    const target = '0'.repeat(difficulty);

    return {
        challengeId,
        difficulty,
        timestamp,
        target,
    };
}

/**
 * Verifies a proof of work solution
 * This is lightweight verification that runs on frontend
 */
export function verifySolution(
    challenge: ProofOfWorkChallenge,
    solution: ProofOfWorkSolution
): boolean {
    // Check if challenge IDs match
    if (challenge.challengeId !== solution.challengeId) {
        return false;
    }

    // Check if the solution is still valid (not expired)
    const now = Date.now();
    const maxAge = 10 * 60 * 1000; // 10 minutes
    if (now - challenge.timestamp > maxAge) {
        return false;
    }

    // Verify the hash
    const expectedHash = computeHash(challenge.challengeId, solution.nonce);
    if (expectedHash !== solution.hash) {
        return false;
    }

    // Check if hash meets difficulty requirement
    return solution.hash.startsWith(challenge.target);
}

/**
 * Computes hash for verification (lightweight operation)
 */
export function computeHash(challengeId: string, nonce: number): string {
    const data = `${challengeId}:${nonce}`;
    return createHash('sha256').update(data).digest('hex');
}

/**
 * This function would be used by the client to solve the puzzle
 * It's intentionally separate so frontend doesn't run it automatically
 */
export function solvePuzzle(challenge: ProofOfWorkChallenge): Promise<ProofOfWorkSolution> {
    return new Promise((resolve) => {
        let nonce = 0;

        const findSolution = () => {
            const hash = computeHash(challenge.challengeId, nonce);

            if (hash.startsWith(challenge.target)) {
                resolve({
                    challengeId: challenge.challengeId,
                    nonce,
                    hash,
                });
                return;
            }

            nonce++;

            // Use setTimeout to prevent blocking the UI thread
            // and allow for cancellation
            setTimeout(findSolution, 0);
        };

        findSolution();
    });
}

/**
 * Estimates the difficulty of solving a puzzle
 */
export function estimateDifficulty(difficulty: number): {
    avgAttempts: number;
    description: string;
} {
    const avgAttempts = Math.pow(16, difficulty);

    let description: string;
    if (difficulty <= 2) {
        description = "Very Easy (instant)";
    } else if (difficulty <= 3) {
        description = "Easy (few seconds)";
    } else if (difficulty <= 4) {
        description = "Medium (10-30 seconds)";
    } else if (difficulty <= 5) {
        description = "Hard (1-5 minutes)";
    } else {
        description = "Very Hard (5+ minutes)";
    }

    return { avgAttempts, description };
}

/**
 * Generates a random string for challenge IDs
 */
function generateRandomString(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';

    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return result;
}

/**
 * Formats hash for display with highlighted target portion
 */
export function formatHashForDisplay(hash: string, difficulty: number): {
    target: string;
    rest: string;
} {
    return {
        target: hash.slice(0, difficulty),
        rest: hash.slice(difficulty),
    };
}
