"use client";

import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { getBaseChain } from "@/lib/chains";
import type { Chain } from "viem";

interface NetworkContextType {
  isTestnet: boolean;
  setIsTestnet: (testnet: boolean) => void;
  currentChain: Chain;
  networkName: string;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [isTestnet, setIsTestnet] = useState(false);

  useEffect(() => {
    // Initialize with environment setting
    const initialTestnet = process.env.NEXT_PUBLIC_USE_TESTNET === "true";
    setIsTestnet(initialTestnet);
  }, []);

  const currentChain = getBaseChain(isTestnet);
  const networkName = isTestnet ? "Base Sepolia Testnet" : "Base Mainnet";

  const value = {
    isTestnet,
    setIsTestnet,
    currentChain,
    networkName,
  };

  return (
    <NetworkContext.Provider value={value}>
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  const context = useContext(NetworkContext);
  if (context === undefined) {
    throw new Error("useNetwork must be used within a NetworkProvider");
  }
  return context;
}
