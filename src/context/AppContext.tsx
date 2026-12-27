import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppView = 'queues' | 'claim' | 'intake' | 'attest' | 'verify';
export type Language = 'en' | 'mr';
export type FontScale = 'sm' | 'md' | 'lg';

interface ParsedLocation {
  view: AppView;
  claimId: string | null;
  attestToken: string | null;
  packetId: string | null;
}

function parsePathname(pathname: string): ParsedLocation {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/queues') {
    return { view: 'queues', claimId: null, attestToken: null, packetId: null };
  }
  if (clean.startsWith('/claims')) {
    const rest = clean.slice('/claims'.length).replace(/^\/+/, '');
    return { view: 'claim', claimId: rest || null, attestToken: null, packetId: null };
  }
  if (clean === '/intake') {
    return { view: 'intake', claimId: null, attestToken: null, packetId: null };
  }
  if (clean.startsWith('/attest')) {
    const rest = clean.slice('/attest'.length).replace(/^\/+/, '');
    return { view: 'attest', claimId: null, attestToken: rest || null, packetId: null };
  }
  if (clean.startsWith('/verify')) {
    const rest = clean.slice('/verify'.length).replace(/^\/+/, '');
    return { view: 'verify', claimId: null, attestToken: null, packetId: rest || null };
  }
  return { view: 'queues', claimId: null, attestToken: null, packetId: null };
}

interface AppContextValue {
  view: AppView;
  selectedClaimId: string | null;
  attestToken: string | null;
  packetId: string | null;
  language: Language;
  fontScale: FontScale;
  setLanguage: (lang: Language) => void;
  setFontScale: (scale: FontScale) => void;
  navigateTo: (path: string) => void;
  openQueues: () => void;
  openClaim: (claimId?: string | null) => void;
  openIntake: () => void;
  openAttest: (token?: string | null) => void;
  openVerify: (packetId?: string | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initial = parsePathname(window.location.pathname);

  const [view, setView] = useState<AppView>(initial.view);
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(initial.claimId);
  const [attestToken, setAttestToken] = useState<string | null>(initial.attestToken);
  const [packetId, setPacketId] = useState<string | null>(initial.packetId);
  const [language, setLanguage] = useState<Language>('en');
  const [fontScale, setFontScale] = useState<FontScale>('md');

  useEffect(() => {
    const px = fontScale === 'sm' ? '14px' : fontScale === 'lg' ? '18px' : '16px';
    document.documentElement.style.fontSize = px;
  }, [fontScale]);

  const syncFromUrl = useCallback(() => {
    const parsed = parsePathname(window.location.pathname);
    setView(parsed.view);
    if (parsed.claimId) setSelectedClaimId(parsed.claimId);
    if (parsed.attestToken) setAttestToken(parsed.attestToken);
    if (parsed.packetId) setPacketId(parsed.packetId);
  }, []);

  useEffect(() => {
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [syncFromUrl]);

  const navigateTo = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    const parsed = parsePathname(path);
    setView(parsed.view);
    if (parsed.claimId !== null) setSelectedClaimId(parsed.claimId);
    if (parsed.attestToken !== null) setAttestToken(parsed.attestToken);
    if (parsed.packetId !== null) setPacketId(parsed.packetId);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openQueues = useCallback(() => navigateTo('/'), [navigateTo]);

  const openClaim = useCallback(
    (claimId?: string | null) => {
      const target = claimId ?? selectedClaimId;
      if (target) {
        setSelectedClaimId(target);
        navigateTo(`/claims/${encodeURIComponent(target)}`);
      } else {
        navigateTo('/claims');
      }
    },
    [navigateTo, selectedClaimId]
  );

  const openIntake = useCallback(() => navigateTo('/intake'), [navigateTo]);

  const openAttest = useCallback(
    (token?: string | null) => {
      const target = token ?? attestToken;
      if (target) {
        setAttestToken(target);
        navigateTo(`/attest/${encodeURIComponent(target)}`);
      } else {
        navigateTo('/attest');
      }
    },
    [navigateTo, attestToken]
  );

  const openVerify = useCallback(
    (pid?: string | null) => {
      const target = pid ?? packetId;
      if (target) {
        setPacketId(target);
        navigateTo(`/verify/${encodeURIComponent(target)}`);
      } else {
        navigateTo('/verify');
      }
    },
    [navigateTo, packetId]
  );

  return (
    <AppContext.Provider
      value={{
        view,
        selectedClaimId,
        attestToken,
        packetId,
        language,
        fontScale,
        setLanguage,
        setFontScale,
        navigateTo,
        openQueues,
        openClaim,
        openIntake,
        openAttest,
        openVerify,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
