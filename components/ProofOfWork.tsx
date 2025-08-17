"use client";

import { useState, useCallback, useEffect } from 'react';
import {
  ProofOfWorkChallenge,
  ProofOfWorkSolution,
  generateChallenge,
  verifySolution,
  solvePuzzle,
  estimateDifficulty,
  formatHashForDisplay,
} from '../lib/proof-of-work';

interface ProofOfWorkProps {
  difficulty?: number;
  onSolutionFound?: (solution: ProofOfWorkSolution) => void;
  onChallengeGenerated?: (challenge: ProofOfWorkChallenge) => void;
}

export function ProofOfWork({
  difficulty = 4,
  onSolutionFound,
  onChallengeGenerated,
}: ProofOfWorkProps) {
  const [challenge, setChallenge] = useState<ProofOfWorkChallenge | null>(null);
  const [solution, setSolution] = useState<ProofOfWorkSolution | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [solveTime, setSolveTime] = useState<number | null>(null);

  const difficultyInfo = estimateDifficulty(difficulty);

  const generateNewChallenge = useCallback(() => {
    const newChallenge = generateChallenge(difficulty);
    setChallenge(newChallenge);
    setSolution(null);
    setAttempts(0);
    setSolveTime(null);
    onChallengeGenerated?.(newChallenge);
  }, [difficulty, onChallengeGenerated]);

  const startSolving = useCallback(async () => {
    if (!challenge || isSolving) return;

    setIsSolving(true);
    setStartTime(Date.now());
    setAttempts(0);

    try {
      // This is where the actual computational work happens
      // It runs in the browser but doesn't block the UI
      const sol = await solvePuzzle(challenge);
      
      const endTime = Date.now();
      const elapsed = startTime ? endTime - startTime : 0;
      
      setSolution(sol);
      setSolveTime(elapsed);
      setIsSolving(false);
      onSolutionFound?.(sol);
    } catch (error) {
      console.error('Error solving puzzle:', error);
      setIsSolving(false);
    }
  }, [challenge, isSolving, startTime, onSolutionFound]);

  const stopSolving = useCallback(() => {
    setIsSolving(false);
    setStartTime(null);
  }, []);

  // Generate initial challenge
  useEffect(() => {
    generateNewChallenge();
  }, [generateNewChallenge]);

  // Simulate attempts counter for UI feedback
  useEffect(() => {
    if (!isSolving) return;

    const interval = setInterval(() => {
      setAttempts(prev => prev + Math.floor(Math.random() * 1000) + 500);
    }, 100);

    return () => clearInterval(interval);
  }, [isSolving]);

  const isVerified = solution && challenge && verifySolution(challenge, solution);

  return (
    <div className="bg-[var(--app-background)] p-6 rounded-lg border border-[var(--app-border)] space-y-4">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-[var(--app-foreground)]">
          Proof of Work Challenge
        </h3>
        <p className="text-sm text-[var(--app-foreground-muted)]">
          Difficulty: {difficulty} zeros ({difficultyInfo.description})
        </p>
      </div>

      {challenge && (
        <div className="space-y-3">
          <div className="bg-[var(--app-background-secondary)] p-3 rounded font-mono text-xs">
            <div className="grid grid-cols-1 gap-2">
              <div>
                <span className="text-[var(--app-foreground-muted)]">Challenge ID:</span>
                <br />
                <span className="text-[var(--app-foreground)] break-all">
                  {challenge.challengeId}
                </span>
              </div>
              <div>
                <span className="text-[var(--app-foreground-muted)]">Target:</span>
                <br />
                <span className="text-green-500 font-bold">{challenge.target}</span>
                <span className="text-[var(--app-foreground-muted)]">{'x'.repeat(64 - challenge.target.length)}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={generateNewChallenge}
              disabled={isSolving}
              className="px-4 py-2 bg-[var(--app-accent)] text-white rounded hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              New Challenge
            </button>
            
            {!isSolving ? (
              <button
                onClick={startSolving}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Start Mining
              </button>
            ) : (
              <button
                onClick={stopSolving}
                className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
              >
                Stop Mining
              </button>
            )}
          </div>

          {isSolving && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                <span className="text-[var(--app-foreground)]">Mining...</span>
              </div>
              <p className="text-sm text-[var(--app-foreground-muted)]">
                Attempts: {attempts.toLocaleString()}
              </p>
              <p className="text-xs text-[var(--app-foreground-muted)]">
                Estimated: ~{difficultyInfo.avgAttempts.toLocaleString()} attempts needed
              </p>
            </div>
          )}

          {solution && !isSolving && (
            <div className="space-y-3 bg-green-50 dark:bg-green-900/20 p-3 rounded">
              <div className="flex items-center gap-2">
                {isVerified ? (
                  <>
                    <div className="h-4 w-4 bg-green-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                    <span className="text-green-700 dark:text-green-300 font-semibold">
                      Solution Found & Verified!
                    </span>
                  </>
                ) : (
                  <>
                    <div className="h-4 w-4 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✗</span>
                    </div>
                    <span className="text-red-700 dark:text-red-300 font-semibold">
                      Invalid Solution
                    </span>
                  </>
                )}
              </div>

              <div className="font-mono text-xs space-y-2">
                <div>
                  <span className="text-[var(--app-foreground-muted)]">Nonce:</span>
                  <br />
                  <span className="text-[var(--app-foreground)]">{solution.nonce.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[var(--app-foreground-muted)]">Hash:</span>
                  <br />
                  <span className="text-green-500 font-bold">
                    {formatHashForDisplay(solution.hash, difficulty).target}
                  </span>
                  <span className="text-[var(--app-foreground)]">
                    {formatHashForDisplay(solution.hash, difficulty).rest}
                  </span>
                </div>
                {solveTime && (
                  <div>
                    <span className="text-[var(--app-foreground-muted)]">Time:</span>
                    <br />
                    <span className="text-[var(--app-foreground)]">
                      {(solveTime / 1000).toFixed(2)}s
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-[var(--app-foreground-muted)] space-y-1">
        <p>• The frontend generates puzzles without consuming processing power</p>
        <p>• Clicking "Start Mining" begins the computational work</p>
        <p>• Solutions are verified locally before submission</p>
      </div>
    </div>
  );
}

export default ProofOfWork;
