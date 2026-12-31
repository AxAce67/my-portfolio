import { motion } from 'framer-motion';

export default function HeaderActivePill() {
  return (
    <motion.span
      layoutId="header-active-pill"
      className="absolute inset-0 -z-10 rounded-full bg-foreground/[0.08] ring-1 ring-foreground/[0.06]"
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
    />
  );
}
