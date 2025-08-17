"use client";

import { useNetwork } from "@/app/context/NetworkContext";

interface NetworkSwitchProps {
  className?: string;
}

export function NetworkSwitch({ className = "" }: NetworkSwitchProps) {
  const { isTestnet, setIsTestnet } = useNetwork();

  const handleToggle = () => {
    const newTestnetState = !isTestnet;
    setIsTestnet(newTestnetState);
  };

  const currentNetwork = isTestnet ? "Base Sepolia Testnet" : "Base Mainnet";
  const switchToNetwork = isTestnet ? "Base Mainnet" : "Base Sepolia Testnet";

  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      <div className="flex flex-col text-sm">
        <span className="font-medium text-gray-900 dark:text-gray-100">
          Network: {currentNetwork}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          Click to switch to {switchToNetwork}
        </span>
      </div>
      
      <button
        onClick={handleToggle}
        className={`
          relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          ${isTestnet 
            ? 'bg-orange-500 hover:bg-orange-600' 
            : 'bg-blue-600 hover:bg-blue-700'
          }
        `}
        role="switch"
        aria-checked={isTestnet}
        aria-label={`Switch to ${switchToNetwork}`}
      >
        <span
          className={`
            inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ease-in-out
            ${isTestnet ? 'translate-x-6' : 'translate-x-1'}
          `}
        />
      </button>
      
      <div className="flex flex-col text-xs">
        <span className={`font-medium ${!isTestnet ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>
          Mainnet
        </span>
        <span className={`font-medium ${isTestnet ? 'text-orange-500 dark:text-orange-400' : 'text-gray-400'}`}>
          Testnet
        </span>
      </div>
    </div>
  );
}

export function NetworkIndicator({ className = "" }: { className?: string }) {
  const [networkName, setNetworkName] = useState("Base Mainnet");
  const [isTestnet, setIsTestnet] = useState(false);

  useEffect(() => {
    const testnet = process.env.NEXT_PUBLIC_USE_TESTNET === "true";
    setIsTestnet(testnet);
    setNetworkName(testnet ? "Base Sepolia Testnet" : "Base Mainnet");
  }, []);

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div
        className={`h-2 w-2 rounded-full ${
          isTestnet ? "bg-orange-500" : "bg-green-500"
        }`}
      />
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {networkName}
      </span>
    </div>
  );
}
