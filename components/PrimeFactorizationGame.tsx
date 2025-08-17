"use client";

import { useState, useCallback, useEffect } from 'react';
import {
  PrimeGameChallenge,
  PrimeGameSolution,
  generatePrimeChallenge,
  solvePrimeChallenge,
  verifyPrimeSolution,
  getDifficultyConfig,
  estimateSolvingTime,
  generateHint,
} from '../lib/prime-factorization-game';
import { createWorkerManager, WorkerProgress, WorkerSolution } from '../lib/prime-worker-manager';

interface PrimeFactorizationGameProps {
  difficulty?: number;
  onChallengeGenerated?: (challenge: PrimeGameChallenge) => void;
  onSolutionFound?: (solution: PrimeGameSolution) => void;
}

export function PrimeFactorizationGame({
  difficulty = 3,
  onChallengeGenerated,
  onSolutionFound,
}: PrimeFactorizationGameProps) {
  const [selectedDifficulty, setSelectedDifficulty] = useState(difficulty);
  const [challenge, setChallenge] = useState<PrimeGameChallenge | null>(null);
  const [solution, setSolution] = useState<PrimeGameSolution | null>(null);
  const [playerInput, setPlayerInput] = useState('');
  const [playerFactors, setPlayerFactors] = useState<number[]>([]);
  const [verification, setVerification] = useState<any>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [solvingProgress, setSolvingProgress] = useState<WorkerProgress | null>(null);
  const [useWebWorker, setUseWebWorker] = useState(true);
  const [workerManager, setWorkerManager] = useState<any>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const difficultyConfig = getDifficultyConfig(selectedDifficulty);

  const generateNewChallenge = useCallback(async () => {
    try {
      const newChallenge = await generatePrimeChallenge(selectedDifficulty);
      setChallenge(newChallenge);
      setSolution(null);
      setPlayerInput('');
      setPlayerFactors([]);
      setVerification(null);
      setHintLevel(0);
      setShowHint(false);
      onChallengeGenerated?.(newChallenge);
    } catch (error) {
      console.error('Error generating challenge:', error);
    }
  }, [selectedDifficulty, onChallengeGenerated]);

  const autoSolve = useCallback(async () => {
    if (!challenge || isSolving) return;

    setIsSolving(true);
    setSolvingProgress(null);
    
    if (useWebWorker) {
      // Use Web Worker for background processing
      const manager = createWorkerManager(
        (progress: WorkerProgress) => {
          setSolvingProgress(progress);
        },
        (solution: WorkerSolution) => {
          const sol: PrimeGameSolution = {
            challengeId: solution.challengeId,
            factors: solution.factors,
            attempts: solution.attempts,
            solutionTime: solution.solutionTime
          };
          setSolution(sol);
          setIsSolving(false);
          setSolvingProgress(null);
          onSolutionFound?.(sol);
        },
        (error: string) => {
          setIsSolving(false);
          setSolvingProgress(null);
        }
      );
      
      setWorkerManager(manager);
      
      try {
        await manager.startFactorization(challenge.target, challenge.challengeId);
      } catch (error) {
        setIsSolving(false);
        setSolvingProgress(null);
      }
    } else {
      // Use main thread (legacy mode)
      try {
        const sol = await solvePrimeChallenge(challenge, (progress) => {
          setSolvingProgress({
            attempts: progress.attempts,
            currentDivisor: progress.currentDivisor,
            timeElapsed: progress.timeElapsed,
            progress: 0,
            remainingNumber: challenge.target
          });
        });
        
        setSolution(sol);
        setIsSolving(false);
        setSolvingProgress(null);
        onSolutionFound?.(sol);
      } catch (error) {
        setIsSolving(false);
        setSolvingProgress(null);
      }
    }
  }, [challenge, isSolving, useWebWorker, onSolutionFound]);

  const cancelSolving = useCallback(() => {
    if (workerManager) {
      workerManager.cancel();
    }
    setIsSolving(false);
    setSolvingProgress(null);
    setWorkerManager(null);
  }, [workerManager]);

  const handlePlayerSubmit = useCallback(async () => {
    if (!challenge) return;

    // Parse player input - keep as strings for BigInt
    const factors = playerInput
      .split(/[,\s]+/)
      .filter(s => s.length > 0)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    setPlayerFactors(factors);

    try {
      // Verify solution with async BigInt verification
      const result = await verifyPrimeSolution(challenge, factors);
      setVerification(result);

      if (result.isCorrect) {
        const playerSolution: PrimeGameSolution = {
          challengeId: challenge.challengeId,
          factors,
          attempts: 1, // Player manual attempts
          solutionTime: 0, // Manual solving
        };
        onSolutionFound?.(playerSolution);
      }
    } catch (error) {
      console.error('Error verifying solution:', error);
      setVerification({
        isCorrect: false,
        errors: ['Error verifying solution'],
        product: '0'
      });
    }
  }, [challenge, playerInput, onSolutionFound]);

  const getHint = useCallback(() => {
    if (!challenge) return;
    setHintLevel(prev => prev + 1);
    setShowHint(true);
  }, [challenge]);

  // Generate initial challenge
  useEffect(() => {
    generateNewChallenge();
  }, [generateNewChallenge]);

  const estimate = challenge ? estimateSolvingTime(challenge) : null;
  const hint = challenge && showHint ? generateHint(challenge, hintLevel) : '';

  return (
    <div className="bg-[var(--app-background)] p-6 rounded-lg border border-[var(--app-border)] space-y-4">
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-[var(--app-foreground)]">
          Prime Factorization Game
        </h3>
        
        <div className="space-y-2">
          <label className="block text-sm font-medium text-[var(--app-foreground)]">
            Difficulty Level:
          </label>
          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(Number(e.target.value))}
            className="px-3 py-2 border border-[var(--app-border)] rounded bg-[var(--app-background)] text-[var(--app-foreground)] focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={2}>Level 2: Easy (2×64-bit primes)</option>
            <option value={3}>Level 3: Medium (2×128-bit primes)</option>
            <option value={4}>Level 4: Hard (3×128-bit primes)</option>
            <option value={5}>Level 5: Extreme (4×128-bit primes)</option>
            <option value={6}>Level 6: Insane (5×256-bit primes)</option>
            <option value={7}>Level 7: Nightmare (6×512-bit primes)</option>
          </select>
          <p className="text-sm text-[var(--app-foreground-muted)]">
            {difficultyConfig.description}
          </p>
          
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="useWebWorker"
              checked={useWebWorker}
              onChange={(e) => setUseWebWorker(e.target.checked)}
              className="rounded"
            />
            <label htmlFor="useWebWorker" className="text-sm text-[var(--app-foreground)]">
              Use Web Worker (background processing)
            </label>
          </div>
        </div>
      </div>

      {challenge && (
        <div className="space-y-4">
          {/* Challenge Display */}
          <div className="bg-[var(--app-background-secondary)] p-4 rounded">
            <div className="text-center">
              <h4 className="text-sm text-[var(--app-foreground-muted)] mb-2">
                Find the prime factors of:
              </h4>
              <div className="text-lg font-bold text-[var(--app-foreground)] font-mono break-all">
                {challenge.target}
              </div>
              <div className="text-xs text-[var(--app-foreground-muted)] mt-2 space-y-1">
                <p>Target size: {challenge.target.length} digits</p>
                {estimate && (
                  <p>Estimated solve time: {estimate.description}</p>
                )}
                <p>Prime bits: {difficultyConfig.primeBits}-bit primes</p>
              </div>
            </div>
          </div>

          {/* Hints */}
          {challenge.hints && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                  Game Hints
                </span>
                <button
                  onClick={getHint}
                  disabled={hintLevel >= 3}
                  className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                >
                  Get Hint ({hintLevel}/3)
                </button>
              </div>
              {hint && (
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  💡 {hint}
                </p>
              )}
            </div>
          )}

          {/* Player Input */}
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-[var(--app-foreground)] mb-2">
                Enter prime factors (separated by commas or spaces):
              </label>
              <input
                type="text"
                value={playerInput}
                onChange={(e) => setPlayerInput(e.target.value)}
                placeholder="e.g., 7, 23, 41"
                className="w-full px-3 py-2 border border-[var(--app-border)] rounded bg-[var(--app-background)] text-[var(--app-foreground)] focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={handlePlayerSubmit}
                disabled={!playerInput.trim()}
                className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Check Answer
              </button>
              
              <button
                onClick={generateNewChallenge}
                className="px-4 py-2 bg-[var(--app-accent)] text-white rounded hover:opacity-80"
              >
                New Challenge
              </button>

              {!isSolving ? (
                <button
                  onClick={autoSolve}
                  className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
                >
                  {useWebWorker ? 'Start Worker' : 'Auto-Solve'}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 px-4 py-2">
                    <div className="animate-spin h-4 w-4 border-2 border-orange-500 border-t-transparent rounded-full"></div>
                    <span className="text-orange-500">
                      {useWebWorker ? 'Worker Running...' : 'Factorizing...'}
                    </span>
                  </div>
                  <button
                    onClick={cancelSolving}
                    className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Progress indicator during auto-solving */}
            {isSolving && solvingProgress && (
              <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded space-y-2">
                <h4 className="font-semibold text-orange-700 dark:text-orange-300 text-sm">
                  Factorization Progress:
                </h4>
                <div className="text-xs text-orange-600 dark:text-orange-400 space-y-1">
                  <p>Attempts: {solvingProgress.attempts.toLocaleString()}</p>
                  <p>Current divisor: {solvingProgress.currentDivisor}</p>
                  <p>Time elapsed: {(solvingProgress.timeElapsed / 1000).toFixed(1)}s</p>
                  {solvingProgress.progress > 0 && (
                    <div className="space-y-1">
                      <p>Progress: {(solvingProgress.progress * 100).toFixed(2)}%</p>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(solvingProgress.progress * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  <p>Current divisor: {solvingProgress.currentDivisor || 'Unknown'}</p>
                </div>
              </div>
            )}
          </div>

          {/* Verification Results */}
          {verification && (
            <div className={`p-3 rounded ${
              verification.isCorrect 
                ? 'bg-green-50 dark:bg-green-900/20' 
                : 'bg-red-50 dark:bg-red-900/20'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {verification.isCorrect ? (
                  <>
                    <div className="h-4 w-4 bg-green-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                    <span className="text-green-700 dark:text-green-300 font-semibold">
                      Correct! Well done!
                    </span>
                  </>
                ) : (
                  <>
                    <div className="h-4 w-4 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✗</span>
                    </div>
                    <span className="text-red-700 dark:text-red-300 font-semibold">
                      Incorrect
                    </span>
                  </>
                )}
              </div>

              <div className="text-sm space-y-1">
                <p className="text-[var(--app-foreground-muted)]">
                  Your factors: [{playerFactors.join(', ')}]
                </p>
                <p className="text-[var(--app-foreground-muted)] break-all">
                  Product: {verification.product}
                </p>

                {verification.errors.length > 0 && (
                  <ul className="text-red-600 dark:text-red-400 text-xs space-y-1">
                    {verification.errors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Auto-solve Solution */}
          {solution && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded">
              <h4 className="font-semibold text-yellow-700 dark:text-yellow-300 mb-2">
                Auto-solve Result:
              </h4>
              <div className="text-sm space-y-1">
                <p className="text-[var(--app-foreground-muted)]">
                  Prime factors: [{solution.factors.join(' × ')}]
                </p>
                <p className="text-[var(--app-foreground-muted)]">
                  Factorization attempts: {solution.attempts.toLocaleString()}
                </p>
                <p className="text-[var(--app-foreground-muted)]">
                  Solve time: {(solution.solutionTime / 1000).toFixed(2)} seconds
                </p>
                <p className="text-xs text-green-600 dark:text-green-400 font-mono">
                  Verification: {solution.factors.join(' × ')} = {challenge.target}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-[var(--app-foreground-muted)] space-y-1">
        <p>• Challenge generation is instant (no processing power)</p>
        <p>• Manual solving: Enter factors and check your answer</p>
        <p>• Auto-solve: Let the algorithm factorize (CPU intensive)</p>
        <p>• Use hints if you get stuck!</p>
      </div>
    </div>
  );
}

export default PrimeFactorizationGame;
