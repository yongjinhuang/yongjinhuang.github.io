'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

export interface CodeBlockPrefsValue {
  readonly codeWrap: boolean;
  readonly codeLineNumbers: boolean;
}

const CodeBlockPrefsContext = createContext<CodeBlockPrefsValue>({
  codeWrap: false,
  codeLineNumbers: false,
});

export function CodeBlockPrefsProvider({
  codeWrap,
  codeLineNumbers,
  children,
}: CodeBlockPrefsValue & { readonly children: ReactNode }) {
  const value = useMemo(
    () => ({ codeWrap, codeLineNumbers }),
    [codeWrap, codeLineNumbers]
  );

  return (
    <CodeBlockPrefsContext.Provider value={value}>
      {children}
    </CodeBlockPrefsContext.Provider>
  );
}

export function useCodeBlockPrefs(): CodeBlockPrefsValue {
  return useContext(CodeBlockPrefsContext);
}
