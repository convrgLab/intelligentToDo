import { createContext, useContext, useState, ReactNode } from 'react';

interface AppContextType {
  showTaskDialog: boolean;
  setShowTaskDialog: (show: boolean) => void;
  showImportDialog: boolean;
  setShowImportDialog: (show: boolean) => void;
  showAIInsights: boolean;
  setShowAIInsights: (show: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showAIInsights, setShowAIInsights] = useState(false);

  return (
    <AppContext.Provider value={{
      showTaskDialog,
      setShowTaskDialog,
      showImportDialog,
      setShowImportDialog,
      showAIInsights,
      setShowAIInsights,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
