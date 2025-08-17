/**
 * Prime Number Factorization Game
 * 
 * Game Logic:
 * 1. Generate 2-4 prime numbers based on difficulty
 * 2. Multiply them to create the puzzle target
 * 3. Player must find the prime factors
 * 4. Verification checks if the factors multiply to the target
 */

import * as bigintCryptoUtils from 'bigint-crypto-utils';

export interface PrimeGameChallenge {
    challengeId: string;
    difficulty: number;
    target: string; // BigInt as string for serialization
    targetBigInt?: bigint; // For internal use
    timestamp: number;
    hints?: {
        numFactors: number;
        largestFactor?: string;
        smallestFactor?: string;
    };
}

export interface PrimeGameSolution {
    challengeId: string;
    factors: string[]; // BigInt factors as strings
    factorsBigInt?: bigint[]; // For internal use
    attempts: number;
    solutionTime: number;
}

export interface DifficultyConfig {
    numPrimes: number;
    primeBits: number; // Bit length for prime generation
    description: string;
}

const DIFFICULTY_CONFIGS: Record<number, DifficultyConfig> = {
    2: {
        numPrimes: 2,
        primeBits: 64,
        description: "Easy: 2 primes (64-bit) - ~30 seconds"
    },
    3: {
        numPrimes: 2,
        primeBits: 128,
        description: "Medium: 2 large primes (128-bit) - ~5 minutes"
    },
    4: {
        numPrimes: 3,
        primeBits: 128,
        description: "Hard: 3 huge primes (128-bit) - ~20 minutes"
    },
    5: {
        numPrimes: 4,
        primeBits: 128,
        description: "Extreme: 4 massive primes (128-bit) - ~2 hours"
    },
    6: {
        numPrimes: 5,
        primeBits: 256,
        description: "Insane: 5 enormous primes (256-bit) - ~24+ hours"
    },
    7: {
        numPrimes: 6,
        primeBits: 512,
        description: "Nightmare: 6 massive primes (512-bit) - days/weeks"
    }
};

/**
 * Generates a challenge - LIGHTWEIGHT operation
 * Only creates the puzzle, doesn't solve it
 */
export async function generatePrimeChallenge(difficulty: number = 2): Promise<PrimeGameChallenge> {
    const config = DIFFICULTY_CONFIGS[difficulty];
    if (!config) {
        throw new Error(`Invalid difficulty: ${difficulty}. Use 2, 3, 4, 5, 6, or 7.`);
    }

    // Generate cryptographically strong primes using BigInt
    const selectedPrimes: bigint[] = [];

    for (let i = 0; i < config.numPrimes; i++) {
        const primeNumber = await bigintCryptoUtils.prime(config.primeBits);
        selectedPrimes.push(primeNumber);
    }

    // Sort for consistent display
    selectedPrimes.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);

    // Calculate the target (product of selected primes)
    const target = selectedPrimes.reduce((product, prime) => product * prime, 1n);

    // Generate challenge ID
    const challengeId = `prime_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return {
        challengeId,
        difficulty,
        target: target.toString(),
        targetBigInt: target,
        timestamp: Date.now(),
        hints: {
            numFactors: selectedPrimes.length,
            largestFactor: selectedPrimes[selectedPrimes.length - 1].toString(),
            smallestFactor: selectedPrimes[0].toString(),
        },
        // Store the expected solution for verification
        _expectedFactors: selectedPrimes.map(p => p.toString())
    } as PrimeGameChallenge & { _expectedFactors: string[] };
}

/**
 * Solves the prime factorization puzzle using BigInt
 * This is the CPU-intensive part that only runs when requested
 */
export function solvePrimeChallenge(
    challenge: PrimeGameChallenge,
    onProgress?: (progress: { attempts: number; currentDivisor: string; timeElapsed: number }) => void
): Promise<PrimeGameSolution> {
    return new Promise((resolve) => {
        const startTime = Date.now();
        let attempts = 0;

        const findPrimeFactors = (n: bigint): bigint[] => {
            const factors: bigint[] = [];
            let divisor = 2n;
            let lastProgressUpdate = 0;

            // Check 2 separately to handle even numbers quickly
            while (n % 2n === 0n) {
                factors.push(2n);
                n = n / 2n;
                attempts++;
            }

            // Check odd numbers from 3 onwards
            divisor = 3n;
            while (divisor * divisor <= n) {
                attempts++;

                // Progress reporting every 1000 attempts or 100ms
                const now = Date.now();
                if (onProgress && (attempts % 1000 === 0 || now - lastProgressUpdate > 100)) {
                    onProgress({
                        attempts,
                        currentDivisor: divisor.toString(),
                        timeElapsed: now - startTime
                    });
                    lastProgressUpdate = now;
                }

                while (n % divisor === 0n) {
                    factors.push(divisor);
                    n = n / divisor;
                }

                divisor += 2n; // Only check odd numbers after 2
            }

            // If n is still greater than 1, then it's a prime
            if (n > 1n) {
                factors.push(n);
            }

            return factors;
        };

        // Use setTimeout to not block the UI thread
        setTimeout(() => {
            const targetBigInt = BigInt(challenge.target);
            const factors = findPrimeFactors(targetBigInt);
            const solutionTime = Date.now() - startTime;

            resolve({
                challengeId: challenge.challengeId,
                factors: factors.map(f => f.toString()),
                factorsBigInt: factors,
                attempts,
                solutionTime
            });
        }, 0);
    });
}

/**
 * Verifies a player's solution - LIGHTWEIGHT operation
 */
export async function verifyPrimeSolution(
    challenge: PrimeGameChallenge,
    playerFactors: string[]
): Promise<{
    isCorrect: boolean;
    errors: string[];
    product: string;
    expectedFactors?: string[];
}> {
    const errors: string[] = [];
    const challengeWithExpected = challenge as PrimeGameChallenge & { _expectedFactors?: string[] };

    // Check if challenge is still valid (10 minutes)
    const now = Date.now();
    const maxAge = 10 * 60 * 1000;
    if (now - challenge.timestamp > maxAge) {
        errors.push("Challenge has expired");
    }

    // Convert to BigInt for calculations
    let playerFactorsBigInt: bigint[];
    try {
        playerFactorsBigInt = playerFactors.map(f => BigInt(f));
    } catch (error) {
        errors.push("Invalid number format in factors");
        return {
            isCorrect: false,
            errors,
            product: "0",
            expectedFactors: challengeWithExpected._expectedFactors
        };
    }

    // Check if all factors are prime using BigInt crypto utils
    for (let i = 0; i < playerFactorsBigInt.length; i++) {
        const factor = playerFactorsBigInt[i];
        const isFactorPrime = await bigintCryptoUtils.isProbablyPrime(factor);
        if (!isFactorPrime) {
            errors.push(`${playerFactors[i]} is not a prime number`);
        }
    }

    // Check if factors multiply to target
    const product = playerFactorsBigInt.reduce((prod, factor) => prod * factor, 1n);
    const targetBigInt = BigInt(challenge.target);
    if (product !== targetBigInt) {
        errors.push(`Factors multiply to ${product.toString()}, but target is ${challenge.target}`);
    }

    return {
        isCorrect: errors.length === 0,
        errors,
        product: product.toString(),
        expectedFactors: challengeWithExpected._expectedFactors
    };
}

/**
 * Get difficulty configuration for display
 */
export function getDifficultyConfig(difficulty: number): DifficultyConfig {
    return DIFFICULTY_CONFIGS[difficulty] || DIFFICULTY_CONFIGS[2];
}

/**
 * Estimate solving difficulty for UI
 */
export function estimateSolvingTime(challenge: PrimeGameChallenge): {
    estimatedSeconds: number;
    description: string;
} {
    const digits = challenge.target.length;

    let estimatedSeconds: number;
    let description: string;

    if (digits <= 20) {
        estimatedSeconds = 30;
        description = "Easy (10-60 seconds)";
    } else if (digits <= 40) {
        estimatedSeconds = 300;
        description = "Medium (2-10 minutes)";
    } else if (digits <= 80) {
        estimatedSeconds = 1200;
        description = "Hard (10-30 minutes)";
    } else if (digits <= 120) {
        estimatedSeconds = 7200;
        description = "Extreme (1-4 hours)";
    } else if (digits <= 160) {
        estimatedSeconds = 86400;
        description = "Insane (4-24+ hours)";
    } else {
        estimatedSeconds = 604800;
        description = "Nightmare (days to weeks)";
    }

    return { estimatedSeconds, description };
}

/**
 * Generate hint for player
 */
export function generateHint(challenge: PrimeGameChallenge, hintLevel: number): string {
    const { hints } = challenge;
    if (!hints) return "No hints available";

    switch (hintLevel) {
        case 1:
            return `This number has ${hints.numFactors} prime factors`;
        case 2:
            return `The smallest prime factor starts with ${hints.smallestFactor?.slice(0, 3)}...`;
        case 3:
            return `The largest prime factor starts with ${hints.largestFactor?.slice(0, 3)}...`;
        default:
            return "No more hints available";
    }
}


