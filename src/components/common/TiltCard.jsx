import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { useTilt } from '@/hooks/useTilt';

// Shared interactive surface: subtle magnetic tilt + an accent-colored glare
// that tracks the cursor. Same behavior used on the Dashboard stat boxes,
// now reused by every card-surface box across the app.
const TiltCard = forwardRef(function TiltCard(
  { as: Component = motion.div, max = 8, scale = 1.012, glare = true, className = '', style, whileHover, children, ...rest },
  forwardedRef
) {
  const tilt = useTilt({ max, scale });

  return (
    <Component
      ref={(node) => {
        tilt.ref.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      }}
      onMouseMove={tilt.handlers.onMouseMove}
      onMouseLeave={tilt.handlers.onMouseLeave}
      whileHover={{ scale: tilt.whileHover.scale, ...whileHover }}
      style={{ rotateX: tilt.style.rotateX, rotateY: tilt.style.rotateY, perspective: 600, ...style }}
      className={`tilt-surface group relative overflow-hidden ${className}`}
      {...rest}
    >
      {glare && (
        <motion.div
          className="pointer-events-none absolute w-40 h-40 rounded-full opacity-0 group-hover:opacity-100 -translate-x-1/2 -translate-y-1/2 blur-2xl transition-opacity"
          style={{ left: tilt.glareStyle.left, top: tilt.glareStyle.top, background: 'rgb(var(--accent-500) / 0.25)' }}
        />
      )}
      {children}
    </Component>
  );
});

export default TiltCard;
