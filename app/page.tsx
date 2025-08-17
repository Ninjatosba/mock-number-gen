"use client";

import {
  useMiniKit,
  useAddFrame,
  useOpenUrl,
} from "@coinbase/onchainkit/minikit";
import {
  Name,
  Identity,
  Address,
  Avatar,
  EthBalance,
} from "@coinbase/onchainkit/identity";
import {
  ConnectWallet,
  Wallet,
  WalletDropdown,
  WalletDropdownDisconnect,
} from "@coinbase/onchainkit/wallet";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Button } from "./components/DemoComponents";
import { Icon } from "./components/DemoComponents";
import { Home } from "./components/DemoComponents";
import { Features } from "./components/DemoComponents";
import { NetworkSwitch } from "../components/NetworkSwitch";
import { useNetwork } from "./context/NetworkContext";
import ProofOfWork from "../components/ProofOfWork";
import { ProofOfWorkChallenge, ProofOfWorkSolution } from "../lib/proof-of-work";
import PrimeFactorizationGame from "../components/PrimeFactorizationGame";
import { PrimeGameChallenge, PrimeGameSolution } from "../lib/prime-factorization-game";

export default function App() {
  const { setFrameReady, isFrameReady, context } = useMiniKit();
  const { networkName } = useNetwork();
  const [frameAdded, setFrameAdded] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [currentChallenge, setCurrentChallenge] = useState<ProofOfWorkChallenge | null>(null);
  const [lastSolution, setLastSolution] = useState<ProofOfWorkSolution | null>(null);
  const [currentPrimeChallenge, setCurrentPrimeChallenge] = useState<PrimeGameChallenge | null>(null);
  const [lastPrimeSolution, setLastPrimeSolution] = useState<PrimeGameSolution | null>(null);

  const addFrame = useAddFrame();
  const openUrl = useOpenUrl();

  useEffect(() => {
    if (!isFrameReady) {
      setFrameReady();
    }
  }, [setFrameReady, isFrameReady]);

  const handleAddFrame = useCallback(async () => {
    const frameAdded = await addFrame();
    setFrameAdded(Boolean(frameAdded));
  }, [addFrame]);

  const handleChallengeGenerated = useCallback((challenge: ProofOfWorkChallenge) => {
    setCurrentChallenge(challenge);
    console.log("New PoW challenge generated:", challenge);
  }, []);

  const handleSolutionFound = useCallback((solution: ProofOfWorkSolution) => {
    setLastSolution(solution);
    console.log("PoW solution found:", solution);
  }, []);

  const handlePrimeChallengeGenerated = useCallback((challenge: PrimeGameChallenge) => {
    setCurrentPrimeChallenge(challenge);
    console.log("New prime challenge generated:", challenge);
  }, []);

  const handlePrimeSolutionFound = useCallback((solution: PrimeGameSolution) => {
    setLastPrimeSolution(solution);
    console.log("Prime solution found:", solution);
  }, []);

  const saveFrameButton = useMemo(() => {
    if (context && !context.client.added) {
      return (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleAddFrame}
          className="text-[var(--app-accent)] p-4"
          icon={<Icon name="plus" size="sm" />}
        >
          Save Frame
        </Button>
      );
    }

    if (frameAdded) {
      return (
        <div className="flex items-center space-x-1 text-sm font-medium text-[#0052FF] animate-fade-out">
          <Icon name="check" size="sm" className="text-[#0052FF]" />
          <span>Saved</span>
        </div>
      );
    }

    return null;
  }, [context, frameAdded, handleAddFrame]);

  return (
    <div className="flex flex-col min-h-screen font-sans text-[var(--app-foreground)] mini-app-theme from-[var(--app-background)] to-[var(--app-gray)]">
      <div className="w-full max-w-md mx-auto px-4 py-3">
        <header className="flex flex-col space-y-3 mb-4">
          <div className="flex justify-between items-center h-11">
            <div>
              <div className="flex items-center space-x-2">
                <Wallet className="z-10">
                  <ConnectWallet>
                    <Name className="text-inherit" />
                  </ConnectWallet>
                  <WalletDropdown>
                    <Identity className="px-4 pt-3 pb-2" hasCopyAddressOnClick>
                      <Avatar />
                      <Name />
                      <Address />
                      <EthBalance />
                    </Identity>
                    <WalletDropdownDisconnect />
                  </WalletDropdown>
                </Wallet>
              </div>
            </div>
            <div>{saveFrameButton}</div>
          </div>
          
          <div className="flex flex-col items-center space-y-2">
            <div className="text-xs text-center text-gray-600 dark:text-gray-400">
              Current: {networkName}
            </div>
            <NetworkSwitch 
              className="bg-white/10 backdrop-blur-sm rounded-lg p-3 border border-white/20"
            />
          </div>
        </header>

        <main className="flex-1">
          {activeTab === "home" && <Home setActiveTab={setActiveTab} />}
          {activeTab === "features" && <Features setActiveTab={setActiveTab} />}
          {activeTab === "pow" && (
            <div className="space-y-4 animate-fade-in">
              <ProofOfWork
                difficulty={4}
                onChallengeGenerated={handleChallengeGenerated}
                onSolutionFound={handleSolutionFound}
              />
              
              {lastSolution && (
                <div className="bg-[var(--app-background-secondary)] p-4 rounded-lg">
                  <h4 className="font-semibold text-[var(--app-foreground)] mb-2">
                    Latest Solution
                  </h4>
                  <p className="text-sm text-[var(--app-foreground-muted)]">
                    Challenge: {lastSolution.challengeId.slice(0, 8)}...
                  </p>
                  <p className="text-sm text-[var(--app-foreground-muted)]">
                    Nonce: {lastSolution.nonce.toLocaleString()}
                  </p>
                  <p className="text-xs font-mono text-green-500 break-all">
                    {lastSolution.hash}
                  </p>
                </div>
              )}
            </div>
          )}
          {activeTab === "prime-game" && (
            <div className="space-y-4 animate-fade-in">
              <PrimeFactorizationGame
                difficulty={4}
                onChallengeGenerated={handlePrimeChallengeGenerated}
                onSolutionFound={handlePrimeSolutionFound}
              />
              
              {lastPrimeSolution && (
                <div className="bg-[var(--app-background-secondary)] p-4 rounded-lg">
                  <h4 className="font-semibold text-[var(--app-foreground)] mb-2">
                    Latest Game Result
                  </h4>
                  <p className="text-sm text-[var(--app-foreground-muted)]">
                    Factors: [{lastPrimeSolution.factors.join(', ')}]
                  </p>
                  <p className="text-sm text-[var(--app-foreground-muted)]">
                    Attempts: {lastPrimeSolution.attempts.toLocaleString()}
                  </p>
                  {lastPrimeSolution.solutionTime > 0 && (
                    <p className="text-sm text-[var(--app-foreground-muted)]">
                      Time: {lastPrimeSolution.solutionTime}ms
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </main>

        <footer className="mt-2 pt-4 flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            className="text-[var(--ock-text-foreground-muted)] text-xs"
            onClick={() => openUrl("https://base.org/builders/minikit")}
          >
            Built on Base with MiniKit
          </Button>
        </footer>
      </div>
    </div>
  );
}
