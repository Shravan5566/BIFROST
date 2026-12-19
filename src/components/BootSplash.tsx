import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';

export function BootSplash() {
  const { ledgersReady } = useApp();
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMinElapsed(true), 550);
    return () => window.clearTimeout(timer);
  }, []);

  const show = !(ledgersReady && minElapsed);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="bifrost-boot-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white"
        >
          <div className="h-[3px] w-full bifrost-spectral-bar fixed top-0 left-0" />

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center gap-5 px-6 text-center"
          >
            <img
              src="/bifrost-logo.png"
              alt="BIFROST"
              className="h-12 w-auto object-contain"
            />

            <div className="w-56 h-1.5 rounded-full bg-slate-100 overflow-hidden border border-[#E2E8F0]">
              <motion.div
                initial={{ width: '15%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.52, ease: 'easeInOut' }}
                className="h-full bifrost-spectral-bar rounded-full"
              />
            </div>

            <div className="font-mono text-[11px] uppercase tracking-widest text-[#475569]">
              Initializing FH-3 Evidence Engine &amp; SHA-256 Chains
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
