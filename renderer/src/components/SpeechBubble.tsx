import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SpeechBubbleProps {
  message: string;
  emoji?: string;
  visible: boolean;
  onHide: () => void;
}

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({ message, emoji, visible, onHide }) => {
  React.useEffect(() => {
    if (visible) {
      const timer = setTimeout(onHide, 4000);
      return () => clearTimeout(timer);
    }
  }, [visible, onHide]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.8 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          style={{
            position: 'absolute',
            top: -50,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: 16,
            padding: '8px 14px',
            fontSize: 13,
            fontWeight: 500,
            color: '#333',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            zIndex: 100,
            pointerEvents: 'none',
          }}
        >
          {emoji && <span style={{ marginRight: 6 }}>{emoji}</span>}
          {message}
          <div
            style={{
              position: 'absolute',
              bottom: -6,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderTop: '6px solid rgba(255, 255, 255, 0.95)',
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
