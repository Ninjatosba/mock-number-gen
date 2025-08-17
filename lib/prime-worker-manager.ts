/**
 * Web Worker Manager for Prime Factorization
 * Handles worker lifecycle and communication
 */

export interface WorkerProgress {
    attempts: number;
    currentDivisor: number;
    timeElapsed: number;
    progress: number;
    remainingNumber: number;
}

export interface WorkerSolution {
    challengeId: string;
    factors: number[];
    attempts: number;
    solutionTime: number;
    target: number;
}

export class PrimeWorkerManager {
    private worker: Worker | null = null;
    private isRunning = false;

    constructor(
        private onProgress?: (progress: WorkerProgress) => void,
        private onComplete?: (solution: WorkerSolution) => void,
        private onError?: (error: string) => void
    ) { }

    async startFactorization(target: number, challengeId: string): Promise<void> {
        if (this.isRunning) {
            throw new Error('Factorization already running');
        }

        // Create worker if it doesn't exist
        if (!this.worker) {
            this.worker = new Worker('/prime-worker.js');
            this.setupWorkerListeners();
        }

        this.isRunning = true;

        // Send start message to worker
        this.worker.postMessage({
            type: 'START_FACTORIZATION',
            data: { target, challengeId }
        });
    }

    cancel(): void {
        if (this.worker && this.isRunning) {
            this.worker.postMessage({ type: 'CANCEL' });
            this.isRunning = false;
        }
    }

    terminate(): void {
        if (this.worker) {
            this.worker.terminate();
            this.worker = null;
            this.isRunning = false;
        }
    }

    private setupWorkerListeners(): void {
        if (!this.worker) return;

        this.worker.onmessage = (e) => {
            const { type, data } = e.data;

            switch (type) {
                case 'STARTED':
                    console.log('Worker started factorization:', data);
                    break;

                case 'PROGRESS':
                    this.onProgress?.(data as WorkerProgress);
                    break;

                case 'COMPLETED':
                    this.isRunning = false;
                    this.onComplete?.(data as WorkerSolution);
                    break;

                case 'ERROR':
                    this.isRunning = false;
                    this.onError?.(data.message);
                    break;

                case 'CANCELLED':
                    this.isRunning = false;
                    console.log('Factorization cancelled');
                    break;

                default:
                    console.warn('Unknown worker message type:', type);
            }
        };

        this.worker.onerror = (error) => {
            this.isRunning = false;
            this.onError?.(`Worker error: ${error.message}`);
        };
    }

    getIsRunning(): boolean {
        return this.isRunning;
    }
}

// Singleton instance for the app
let workerManagerInstance: PrimeWorkerManager | null = null;

export function createWorkerManager(
    onProgress?: (progress: WorkerProgress) => void,
    onComplete?: (solution: WorkerSolution) => void,
    onError?: (error: string) => void
): PrimeWorkerManager {
    // Terminate existing instance if any
    if (workerManagerInstance) {
        workerManagerInstance.terminate();
    }

    workerManagerInstance = new PrimeWorkerManager(onProgress, onComplete, onError);
    return workerManagerInstance;
}

export function getWorkerManager(): PrimeWorkerManager | null {
    return workerManagerInstance;
}
