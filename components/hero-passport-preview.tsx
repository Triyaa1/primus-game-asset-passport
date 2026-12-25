'use client';

import { motion } from 'motion/react';
import { SAMPLE_PASSPORTS } from '@/lib/sample-passports';
import { PassportCard } from './passport-card';

export function HeroPassportPreview() {
  const featured = SAMPLE_PASSPORTS[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full max-w-md lg:max-w-none mx-auto"
    >
      <div className="lg:rotate-1 transition-transform duration-200 ease-out hover:rotate-0">
        <PassportCard passport={featured} highlight />
      </div>
      <div className="mt-3 flex items-center justify-between px-1 text-xs text-ink-dim font-mono">
        <span>Preview card · Dragon Blade ownership</span>
        <span>0 private fields exposed</span>
      </div>
    </motion.div>
  );
}
