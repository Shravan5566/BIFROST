import { motion } from 'framer-motion';

export function TopographicBg({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden opacity-30 ${className}`}
    >
      <motion.svg
        viewBox="0 0 1200 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full object-cover"
        initial={{ opacity: 0.7 }}
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M-60 320 C 140 240, 290 360, 480 280 C 670 200, 820 310, 1020 220 C 1120 175, 1180 190, 1260 160"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        <path
          d="M-60 270 C 160 190, 310 300, 500 225 C 690 150, 850 250, 1040 170 C 1130 130, 1190 140, 1260 110"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        <path
          d="M-60 220 C 180 140, 340 245, 530 170 C 720 95, 870 195, 1060 115 C 1140 80, 1200 90, 1260 65"
          stroke="#CBD5E1"
          strokeWidth="1.1"
        />
        <path
          d="M-60 370 C 130 300, 280 410, 470 330 C 660 250, 810 365, 1010 275 C 1110 230, 1180 245, 1260 215"
          stroke="#CBD5E1"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
      </motion.svg>
    </div>
  );
}
