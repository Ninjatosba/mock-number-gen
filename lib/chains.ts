import { base, baseSepolia } from "wagmi/chains";

/**
 * Get the appropriate Base chain based on environment configuration
 * Set NEXT_PUBLIC_USE_TESTNET=true to use Base Sepolia testnet
 * Set NEXT_PUBLIC_USE_TESTNET=false or omit to use Base mainnet
 */
export const getBaseChain = () => {
    const useTestnet = process.env.NEXT_PUBLIC_USE_TESTNET === "true";
    return useTestnet ? baseSepolia : base;
};

/**
 * Check if currently using testnet
 */
export const isTestnet = () => {
    return process.env.NEXT_PUBLIC_USE_TESTNET === "true";
};

/**
 * Get network name for display purposes
 */
export const getNetworkName = () => {
    return isTestnet() ? "Base Sepolia Testnet" : "Base Mainnet";
};

/**
 * Available Base networks
 */
export const baseNetworks = {
    mainnet: base,
    testnet: baseSepolia,
} as const;
