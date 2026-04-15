import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface MoveLogProps {
  entries: string[];
}

export default function MoveLog({ entries }: MoveLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Keep newest entry visible
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries.length]);

  return (
    <div className="flex flex-col w-full">
      <h3 className="text-white/60 text-xs font-semibold uppercase tracking-widest text-center mb-2">
        Move Log
      </h3>
      <div className="flex flex-col-reverse gap-1 max-h-36 overflow-y-auto pr-1
                      [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]">
        <div ref={bottomRef} />
        <AnimatePresence initial={false}>
          {entries.map((entry, i) => (
            <motion.p
              key={`${entry}-${i}`}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`text-[11px] leading-snug px-2 py-1 rounded-lg ${
                i === 0
                  ? 'text-white bg-white/10 font-medium'
                  : 'text-white/45'
              }`}
            >
              {entry}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
