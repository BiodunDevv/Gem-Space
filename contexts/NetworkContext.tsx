import React, { createContext, useContext, useEffect, useState } from "react";
import NetInfo from "@react-native-community/netinfo";

interface NetworkContextType {
  isConnected: boolean | null;
  lastChecked: Date | null;
  checkConnection: () => Promise<boolean | null>;
}

const NetworkContext = createContext<NetworkContextType>({
  isConnected: true,
  lastChecked: null,
  checkConnection: async () => true,
});

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected);
      setLastChecked(new Date());
    });

    // Initial check
    checkConnection();

    return () => unsubscribe();
  }, []);

  const checkConnection = async () => {
    const state = await NetInfo.fetch();
    setIsConnected(state.isConnected);
    setLastChecked(new Date());
    return state.isConnected;
  };

  return (
    <NetworkContext.Provider
      value={{ isConnected, lastChecked, checkConnection }}
    >
      {children}
    </NetworkContext.Provider>
  );
};

export const useNetwork = () => useContext(NetworkContext);
