"use client";

import { type ReactNode } from "react";
import { MiniKitProvider } from "@coinbase/onchainkit/minikit";
import { NetworkProvider, useNetwork } from "./context/NetworkContext";

function MiniKitWrapper({ children }: { children: ReactNode }) {
  const { currentChain } = useNetwork();
  
  return (
    <MiniKitProvider
      apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
      chain={currentChain}
      config={{
        appearance: {
          mode: "auto",
          theme: "mini-app-theme",
          name: process.env.NEXT_PUBLIC_ONCHAINKIT_PROJECT_NAME,
          logo: process.env.NEXT_PUBLIC_ICON_URL,
        },
      }}
    >
      {children}
    </MiniKitProvider>
  );
}

export function Providers(props: { children: ReactNode }) {
  return (
    <NetworkProvider>
      <MiniKitWrapper>
        {props.children}
      </MiniKitWrapper>
    </NetworkProvider>
  );
}
