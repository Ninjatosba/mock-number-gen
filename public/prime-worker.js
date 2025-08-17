/**
 * Web Worker for Prime Factorization
 * Runs in background thread to avoid blocking UI
 */

// Store the current factorization state
let isRunning = false;
let shouldCancel = false;

self.onmessage = function (e)
{
    const { type, data } = e.data;

    switch (type) {
        case 'START_FACTORIZATION':
            startFactorization(data);
            break;
        case 'CANCEL':
            shouldCancel = true;
            break;
        default:
            console.warn('Unknown message type:', type);
    }
};

function startFactorization({ target, challengeId })
{
    if (isRunning) {
        self.postMessage({
            type: 'ERROR',
            data: { message: 'Factorization already running' }
        });
        return;
    }

    isRunning = true;
    shouldCancel = false;

    const startTime = Date.now();
    let attempts = 0;
    let lastProgressUpdate = 0;

    self.postMessage({
        type: 'STARTED',
        data: { challengeId, target, startTime }
    });

    const factors = [];
    let n = target;
    let divisor = 2;

    // Handle 2 separately
    while (n % 2 === 0) {
        factors.push(2);
        n = n / 2;
        attempts++;

        if (shouldCancel) {
            cleanup();
            return;
        }
    }

    // Check odd numbers from 3
    divisor = 3;
    while (divisor * divisor <= n) {
        if (shouldCancel) {
            self.postMessage({
                type: 'CANCELLED',
                data: { message: 'Factorization was cancelled' }
            });
            cleanup();
            return;
        }

        attempts++;

        // Progress reporting every 10,000 attempts or 500ms
        const now = Date.now();
        if (attempts % 10000 === 0 || now - lastProgressUpdate > 500) {
            const progress = (divisor * divisor) / n;
            const timeElapsed = now - startTime;

            self.postMessage({
                type: 'PROGRESS',
                data: {
                    attempts,
                    currentDivisor: divisor,
                    timeElapsed,
                    progress: Math.min(progress, 1),
                    remainingNumber: n
                }
            });
            lastProgressUpdate = now;
        }

        while (n % divisor === 0) {
            factors.push(divisor);
            n = n / divisor;

            if (shouldCancel) {
                cleanup();
                return;
            }
        }

        divisor += 2; // Only odd numbers
    }

    // If n is still > 1, it's a prime
    if (n > 1) {
        factors.push(n);
    }

    const solutionTime = Date.now() - startTime;

    self.postMessage({
        type: 'COMPLETED',
        data: {
            challengeId,
            factors,
            attempts,
            solutionTime,
            target
        }
    });

    cleanup();
}

function cleanup()
{
    isRunning = false;
    shouldCancel = false;
}
