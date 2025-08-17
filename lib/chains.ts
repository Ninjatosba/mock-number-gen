import { base, baseSepolia } from "wagmi/chains";

/**
 * Get the appropriate Base chain based on runtime configuration
 * @param useTestnet - Override environment setting with runtime value
 */
export const getBaseChain = (useTestnet?: boolean) => {
    const shouldUseTestnet = useTestnet ?? (process.env.NEXT_PUBLIC_USE_TESTNET === "true");
    return shouldUseTestnet ? baseSepolia : base;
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
