import { useRef } from 'react';
import { useMotionValue, useSpring, useTransform } from 'framer-motion';

// Gives any card a subtle magnetic tilt + glare that tracks the mouse.
// Uses framer-motion motion values so tracking the pointer never triggers a
// React re-render — only transform/opacity styles update, which stay on the
// compositor thread and cost effectively nothing even with many cards.
export function useTilt({ max = 8, scale = 1.015 } = {}) {
  const ref = useRef(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const springCfg = { stiffness: 300, damping: 25, mass: 0.5 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), springCfg);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), springCfg);
  const glareX = useTransform(px, [0, 1], ['0%', '100%']);
  const glareY = useTransform(py, [0, 1], ['0%', '100%']);

  const onMouseMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width);
    py.set((e.clientY - rect.top) / rect.height);
  };

  const onMouseLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return {
    ref,
    style: { rotateX, rotateY, scale: 1 },
    handlers: { onMouseMove, onMouseLeave },
    whileHover: { scale },
    glareStyle: { left: glareX, top: glareY },
  };
}
