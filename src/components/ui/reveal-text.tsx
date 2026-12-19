"use client";

import { motion } from "framer-motion";
import { useState, useEffect } from "react";

interface RevealTextProps {
  text?: string;
  textColor?: string;
  overlayColor?: string;
  fontSize?: string;
  letterDelay?: number;
  overlayDelay?: number;
  overlayDuration?: number;
  springDuration?: number;
  letterImages?: string[];
}

const BIFROST_SPECTRAL_CLASSES = [
  "text-[#059669]",
  "text-[#059669]",
  "text-[#0284C7]",
  "text-[#0284C7]",
  "text-[#0284C7]",
  "text-[#D97706]",
  "text-[#F59E0B]",
];

export function RevealText({
  text = "BIFROST",
  textColor = "text-[#0F172A]",
  overlayColor = "spectral",
  fontSize = "text-5xl sm:text-7xl md:text-8xl",
  letterDelay = 0.08,
  overlayDelay = 0.05,
  overlayDuration = 0.4,
  springDuration = 600,
  letterImages = [
    "https://cdn.21st.dev/assets/mirror/0b/0b9ef6fff23ee3255a419d5ad0e5c6610d9a4e54a3441136e15f01b255594567.jpg",
    "https://cdn.21st.dev/assets/mirror/44/4481032f50f8d688268b28e49f0c1944bc9d46a9be1d8744f318483251fb4ca5.jpg",
    "https://cdn.21st.dev/assets/mirror/dc/dce249444517cd0fbadad8db875f59fd1730bd60dbd0fa1a49e4a23b58a19fd6.jpg",
    "https://cdn.21st.dev/assets/mirror/75/75be0ee67518d0db10eeea6afedad0aa6d6036fff0a3938dc2bda35f4e4333ff.jpg",
    "https://cdn.21st.dev/assets/mirror/4c/4c974d71baca0cabdb22ce7f26d11119c71be54d10a943ae94822a1ab21026ca.jpg",
    "https://cdn.21st.dev/assets/mirror/cc/ccf3cb0926c7d42b41a8bfc4ff63bd97a73ee71d667a1af7d2a1999b062b53.jpg",
    "https://cdn.21st.dev/assets/mirror/c5/c57bcf57be1f52e138b02dab40ba18a6a42823d9068172020eea1ac645068626.jpg",
    "https://cdn.21st.dev/assets/mirror/f4/f490732d34c74d72126780e3b77ed573fdac5b603079c2b9ffff04f0150cef6d.jpg",
  ],
}: RevealTextProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showSweepText, setShowSweepText] = useState(false);

  useEffect(() => {
    const lastLetterDelay = (text.length - 1) * letterDelay;
    const totalDelay = lastLetterDelay * 1000 + springDuration;

    const timer = setTimeout(() => {
      setShowSweepText(true);
    }, totalDelay);

    return () => clearTimeout(timer);
  }, [text.length, letterDelay, springDuration]);

  return (
    <div className="flex items-center justify-center relative">
      <div className="flex">
        {text.split("").map((letter, index) => {
          const sweepClass =
            overlayColor === "spectral"
              ? BIFROST_SPECTRAL_CLASSES[index % BIFROST_SPECTRAL_CLASSES.length]
              : overlayColor;

          return (
            <motion.span
              key={index}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`${fontSize} font-display font-black tracking-tight cursor-pointer relative overflow-hidden select-none`}
              initial={{
                scale: 0,
                opacity: 0,
              }}
              animate={{
                scale: 1,
                opacity: 1,
              }}
              transition={{
                delay: index * letterDelay,
                type: "spring",
                damping: 8,
                stiffness: 200,
                mass: 0.8,
              }}
            >
              {/* Base text layer */}
              <motion.span
                className={`absolute inset-0 ${textColor}`}
                animate={{
                  opacity: hoveredIndex === index ? 0 : 1,
                }}
                transition={{ duration: 0.1 }}
              >
                {letter}
              </motion.span>

              {/* Nature image text layer with background panning */}
              <motion.span
                className="text-transparent bg-clip-text bg-cover bg-no-repeat"
                animate={{
                  opacity: hoveredIndex === index ? 1 : 0,
                  backgroundPosition: hoveredIndex === index ? "10% center" : "0% center",
                }}
                transition={{
                  opacity: { duration: 0.1 },
                  backgroundPosition: {
                    duration: 3,
                    ease: "easeInOut",
                  },
                }}
                style={{
                  backgroundImage:
                    hoveredIndex === index
                      ? `url('${letterImages[index % letterImages.length]}')`
                      : undefined,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                {letter}
              </motion.span>

              {/* BIFROST spectral sweep layer */}
              {showSweepText && (
                <motion.span
                  className={`absolute inset-0 ${sweepClass} pointer-events-none`}
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                  }}
                  transition={{
                    delay: index * overlayDelay,
                    duration: overlayDuration,
                    times: [0, 0.1, 0.7, 1],
                    ease: "easeInOut",
                  }}
                >
                  {letter}
                </motion.span>
              )}
            </motion.span>
          );
        })}
      </div>
    </div>
  );
}
