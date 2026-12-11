import { useEffect, useState } from 'react';
import { animate, useMotionValue } from 'framer-motion';

interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

export function CountUp({
  to,
  from = 0,
  duration = 0.9,
  decimals = 0,
  suffix = '',
  prefix = '',
  className = '',
}: CountUpProps) {
  const motionVal = useMotionValue(from);
  const [display, setDisplay] = useState<string>(from.toFixed(decimals));

  useEffect(() => {
    const controls = animate(motionVal, to, {
      type: 'spring',
      stiffness: 90,
      damping: 20,
      duration,
      onUpdate: (latest) => {
        setDisplay(latest.toFixed(decimals));
      },
    });
    return () => controls.stop();
  }, [to, decimals, duration, motionVal]);

  return (
    <span className={className}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
