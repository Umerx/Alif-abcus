import React from 'react';
import { motion } from 'motion/react';

export type MotionBehavior = 'bounce' | 'wiggle' | 'float' | 'shine' | 'bloom' | 'sway';

const BEHAVIOR_BY_KEY: Record<string, MotionBehavior> = {
  // Bounce / Hop
  apple: 'bounce',
  ball: 'bounce',
  frog: 'bounce',
  rabbit: 'bounce',
  orange: 'bounce',
  tomato: 'bounce',
  pomegranate: 'bounce',
  egg: 'bounce',
  drum: 'bounce',
  cake: 'bounce',
  // Wiggle / Playful animal & instrument motion
  cat: 'wiggle',
  dog: 'wiggle',
  bear: 'wiggle',
  lion: 'wiggle',
  cow: 'wiggle',
  ant: 'wiggle',
  giraffe: 'wiggle',
  zebra: 'wiggle',
  snake: 'wiggle',
  horse: 'wiggle',
  xylophone: 'wiggle',
  glasses: 'wiggle',
  key: 'wiggle',
  lock: 'wiggle',
  spoon: 'wiggle',
  // Float / Breeze / Water
  kite: 'float',
  balloon: 'float',
  cloud: 'float',
  boat: 'float',
  whale: 'float',
  fish: 'float',
  duck: 'float',
  soap: 'float',
  paper: 'float',
  // Shine / Sparkle
  sun: 'shine',
  star: 'shine',
  moon: 'shine',
  rainbow: 'shine',
  clock: 'shine',
  // Bloom / Grow
  flower: 'bloom',
  tree: 'bloom',
  leaf: 'bloom',
  grapes: 'bloom',
  pear: 'bloom',
  mango: 'bloom',
  banana: 'bloom',
  carrot: 'bloom',
  vase: 'bloom',
  peacock: 'bloom',
  // Sway / Roll / Chug
  train: 'sway',
  car: 'sway',
  umbrella: 'sway',
  book: 'sway',
  cup: 'sway',
  jug: 'sway',
  milk: 'sway',
  house: 'sway',
  igloo: 'sway',
  quilt: 'sway',
  yarn: 'sway',
  nest: 'sway',
  mountain: 'sway',
  hat: 'sway',
  pen: 'sway',
  pond: 'sway',
  shoe: 'sway',
  bee: 'float',
  bird: 'bounce',
  butterfly: 'float',
  parrot: 'wiggle',
  elephant: 'sway',
  rain: 'float',
};

export function getMotionBehavior(visualKey: string): MotionBehavior {
  return BEHAVIOR_BY_KEY[visualKey] ?? 'bounce';
}

export const CUSTOM_ANIMATED_KEYS = new Set([
  'sun',
  'cat',
  'ball',
  'fish',
  'kite',
  'flower',
  'cloud',
  'rain',
  'train',
  'butterfly',
  'bird',
  'duck',
  'elephant',
  'star',
  'car',
  'tree',
  'clock',
  'moon',
  'rainbow',
  'balloon',
]);

interface SceneProps {
  visualKey: string;
  isActive: boolean;
  playNonce: number;
}

/**
 * Custom multi-part Motion SVG scenes for flagship Montessori vocabulary words.
 * Every tap increments `playNonce` so the scene replays cleanly from rest.
 */
export const CustomAnimatedSvgScene: React.FC<SceneProps> = ({
  visualKey,
  isActive,
  playNonce,
}) => {
  switch (visualKey) {
    case 'sun':
      return (
        <g key={`sun-${playNonce}`}>
          {/* Soft warm halo */}
          <motion.circle
            cx="60"
            cy="60"
            r="34"
            fill="#E3B352"
            initial={{ scale: 0.75, opacity: 0.12 }}
            animate={
              isActive
                ? { scale: [0.85, 1.38, 1.05], opacity: [0.15, 0.36, 0.14] }
                : { scale: [0.92, 1.04, 0.92], opacity: [0.1, 0.18, 0.1] }
            }
            transition={
              isActive
                ? { duration: 1.05, ease: 'easeOut' }
                : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '60px' }}
          />
          {/* Rotating & pulsing rays */}
          <motion.g
            initial={{ rotate: 0, scale: 1 }}
            animate={
              isActive
                ? { rotate: [0, 45], scale: [1, 1.18, 1] }
                : { rotate: [0, 8, 0], scale: 1 }
            }
            transition={
              isActive
                ? { duration: 1.0, ease: [0.16, 1, 0.3, 1] }
                : { duration: 5, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '60px' }}
          >
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const x1 = 60 + Math.cos(rad) * 32;
              const y1 = 60 + Math.sin(rad) * 32;
              const x2 = 60 + Math.cos(rad) * 45;
              const y2 = 60 + Math.sin(rad) * 45;
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#D9A74A"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              );
            })}
          </motion.g>
          {/* Pop-up sun disc with warm inner highlight */}
          <motion.g
            animate={
              isActive
                ? { scale: [1, 1.18, 0.96, 1.04, 1], y: [0, -5, 0] }
                : { scale: 1, y: 0 }
            }
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            style={{ originX: '60px', originY: '60px' }}
          >
            <circle cx="60" cy="60" r="24" fill="#E3B352" />
            <circle cx="53" cy="53" r="7" fill="#F6D588" opacity="0.65" />
          </motion.g>
        </g>
      );

    case 'cat':
      return (
        <motion.g
          key={`cat-${playNonce}`}
          animate={isActive ? { rotate: [0, -5, 5, -2, 0], y: [0, -5, 0] } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.75, ease: 'easeInOut' }}
          style={{ originX: '60px', originY: '72px' }}
        >
          <motion.path
            d="M32 52 L28 24 L50 38 Z"
            fill="#D5A15E"
            animate={isActive ? { rotate: [0, -8, 4, 0] } : { rotate: 0 }}
            transition={{ duration: 0.5 }}
            style={{ originX: '40px', originY: '44px' }}
          />
          <motion.path
            d="M88 52 L92 24 L70 38 Z"
            fill="#D5A15E"
            animate={isActive ? { rotate: [0, 8, -4, 0] } : { rotate: 0 }}
            transition={{ duration: 0.5 }}
            style={{ originX: '80px', originY: '44px' }}
          />
          <circle cx="60" cy="66" r="31" fill="#E3B97D" />
          {/* Blinking eyes */}
          <motion.ellipse
            cx="48"
            cy="62"
            rx="4"
            ry="4"
            fill="#2B241D"
            animate={isActive ? { scaleY: [1, 0.15, 1, 0.15, 1] } : { scaleY: 1 }}
            transition={{ duration: 0.7 }}
            style={{ originX: '48px', originY: '62px' }}
          />
          <motion.ellipse
            cx="72"
            cy="62"
            rx="4"
            ry="4"
            fill="#2B241D"
            animate={isActive ? { scaleY: [1, 0.15, 1, 0.15, 1] } : { scaleY: 1 }}
            transition={{ duration: 0.7 }}
            style={{ originX: '72px', originY: '62px' }}
          />
          <path d="M56 71 L64 71 L60 76 Z" fill="#C86D3B" />
          <motion.path
            d="M24 68 L40 70 M24 76 L40 74 M96 68 L80 70 M96 76 L80 74"
            stroke="#6E6256"
            strokeWidth="2.5"
            strokeLinecap="round"
            animate={isActive ? { scaleX: [1, 1.08, 0.95, 1] } : { scaleX: 1 }}
            transition={{ duration: 0.55 }}
            style={{ originX: '60px', originY: '72px' }}
          />
        </motion.g>
      );

    case 'ball':
      return (
        <g key={`ball-${playNonce}`}>
          <motion.ellipse
            cx="60"
            cy="103"
            rx="24"
            ry="5"
            fill="#2B241D"
            initial={{ opacity: 0.12, scaleX: 1 }}
            animate={
              isActive
                ? { opacity: [0.16, 0.06, 0.2, 0.09, 0.14], scaleX: [1, 0.6, 1.1, 0.8, 1] }
                : { opacity: 0.1, scaleX: 1 }
            }
            transition={{ duration: 0.95 }}
            style={{ originX: '60px', originY: '103px' }}
          />
          <motion.g
            animate={
              isActive
                ? {
                    y: [0, -24, 2, -12, 0],
                    scaleX: [1, 0.94, 1.12, 0.97, 1],
                    scaleY: [1, 1.06, 0.88, 1.03, 1],
                    rotate: [0, 30, 50, 20, 0],
                  }
                : { y: [0, -3, 0] }
            }
            transition={
              isActive
                ? { duration: 0.95, ease: 'easeInOut' }
                : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '60px' }}
          >
            <circle cx="60" cy="60" r="36" fill="#2F5D8C" />
            <path d="M29 43 C48 53 72 53 91 43" stroke="#F7F4EE" strokeWidth="6" />
            <path d="M29 77 C48 67 72 67 91 77" stroke="#C86D3B" strokeWidth="6" />
            <circle cx="60" cy="60" r="36" stroke="#2B241D" strokeWidth="2.5" opacity="0.18" />
          </motion.g>
        </g>
      );

    case 'fish':
      return (
        <g key={`fish-${playNonce}`}>
          {/* Rising water bubbles on tap */}
          {isActive &&
            [
              { cx: 26, cy: 48, r: 4, delay: 0 },
              { cx: 20, cy: 36, r: 3, delay: 0.15 },
              { cx: 29, cy: 26, r: 4.5, delay: 0.28 },
            ].map((b, i) => (
              <motion.circle
                key={i}
                cx={b.cx}
                cy={b.cy}
                r={b.r}
                fill="#DDE7F0"
                stroke="#2F5D8C"
                strokeWidth="1.5"
                initial={{ y: 12, opacity: 0, scale: 0.4 }}
                animate={{ y: -22, opacity: [0, 0.95, 0], scale: [0.5, 1.15, 0.8] }}
                transition={{ duration: 0.9, delay: b.delay, ease: 'easeOut' }}
              />
            ))}
          <motion.g
            animate={
              isActive
                ? { x: [0, -8, 6, 0], y: [0, -5, 3, 0], rotate: [0, -5, 4, 0] }
                : { y: [0, -2.5, 0] }
            }
            transition={
              isActive
                ? { duration: 0.95, ease: 'easeInOut' }
                : { duration: 3, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '60px' }}
          >
            <motion.path
              d="M84 60 L106 38 L106 82 Z"
              fill="#C86D3B"
              animate={isActive ? { scaleX: [1, 0.65, 1.1, 0.7, 1] } : { scaleX: 1 }}
              transition={{ duration: 0.7 }}
              style={{ originX: '84px', originY: '60px' }}
            />
            <ellipse cx="56" cy="60" rx="34" ry="24" fill="#2F5D8C" />
            <path d="M52 38 C58 50 58 70 52 82" stroke="#F7F4EE" strokeWidth="4" opacity="0.6" />
            <circle cx="38" cy="55" r="4" fill="#FBF9F5" />
            <circle cx="37" cy="55" r="2" fill="#2B241D" />
          </motion.g>
        </g>
      );

    case 'kite':
      return (
        <motion.g
          key={`kite-${playNonce}`}
          animate={
            isActive
              ? { y: [0, -12, -4, -9, 0], x: [0, 6, -5, 3, 0], rotate: [0, 10, -8, 4, 0] }
              : { y: [0, -3, 0], rotate: [0, 2, 0] }
          }
          transition={
            isActive
              ? { duration: 1.15, ease: 'easeInOut' }
              : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ originX: '60px', originY: '56px' }}
        >
          <path d="M60 18 L92 52 L60 88 L28 52 Z" fill="#C86D3B" />
          <path d="M60 18 L92 52 L60 52 Z" fill="#D9A74A" />
          <path d="M60 52 L28 52 L60 88 Z" fill="#3E7B5E" />
          <motion.path
            d="M60 88 C66 96 52 102 62 108"
            stroke="#6E6256"
            strokeWidth="3"
            strokeLinecap="round"
            animate={isActive ? { rotate: [0, 14, -14, 8, 0] } : { rotate: 0 }}
            transition={{ duration: 0.9 }}
            style={{ originX: '60px', originY: '88px' }}
          />
        </motion.g>
      );

    case 'flower':
      return (
        <g key={`flower-${playNonce}`}>
          <line x1="60" y1="64" x2="60" y2="102" stroke="#3E7B5E" strokeWidth="5" strokeLinecap="round" />
          <path d="M60 88 C74 80 82 84 76 92 C70 96 62 94 60 88 Z" fill="#3E7B5E" />
          <motion.g
            animate={
              isActive
                ? { scale: [0.85, 1.18, 1], rotate: [0, 22, 0] }
                : { scale: [1, 1.03, 1] }
            }
            transition={
              isActive
                ? { duration: 0.95, ease: [0.16, 1, 0.3, 1] }
                : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '48px' }}
          >
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const cx = 60 + Math.cos(rad) * 20;
              const cy = 48 + Math.sin(rad) * 20;
              return <circle key={deg} cx={cx} cy={cy} r="13" fill="#C86D3B" />;
            })}
            <circle cx="60" cy="48" r="13" fill="#E3B352" />
          </motion.g>
        </g>
      );

    case 'cloud':
      return (
        <g key={`cloud-${playNonce}`}>
          <motion.path
            d="M32 76 C22 76 18 66 22 58 C24 50 32 46 38 48 C42 36 56 32 68 38 C78 36 90 42 92 54 C100 56 102 70 94 76 Z"
            fill="#DDE7F0"
            stroke="#2F5D8C"
            strokeWidth="3"
            animate={isActive ? { y: [0, -6, 0], scale: [1, 1.06, 1] } : { y: [0, -2, 0] }}
            transition={
              isActive
                ? { duration: 0.8, ease: 'easeInOut' }
                : { duration: 3.5, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '56px' }}
          />
          {[
            { cx: 44, cy: 84, delay: 0 },
            { cx: 60, cy: 86, delay: 0.16 },
            { cx: 76, cy: 84, delay: 0.3 },
          ].map((drop, i) => (
            <motion.circle
              key={i}
              cx={drop.cx}
              cy={drop.cy}
              r="3.8"
              fill="#2F5D8C"
              animate={
                isActive
                  ? { y: [0, 18], opacity: [0.3, 1, 0] }
                  : { y: 4, opacity: 0.75 }
              }
              transition={
                isActive
                  ? { duration: 0.7, delay: drop.delay, repeat: 1, ease: 'easeIn' }
                  : { duration: 0.3 }
              }
            />
          ))}
        </g>
      );

    case 'rain':
      return (
        <g key={`rain-${playNonce}`}>
          <path d="M60 92 L60 40" stroke="#2F5D8C" strokeWidth="6" strokeLinecap="round" />
          <motion.path
            d="M60 42 C48 28 32 34 28 48"
            stroke="#2F5D8C"
            strokeWidth="4.5"
            strokeLinecap="round"
            animate={isActive ? { pathLength: [0.2, 1], opacity: [0.4, 1] } : { pathLength: 1 }}
            transition={{ duration: 0.65 }}
          />
          <motion.path
            d="M60 42 C72 28 88 34 92 48"
            stroke="#2F5D8C"
            strokeWidth="4.5"
            strokeLinecap="round"
            animate={isActive ? { pathLength: [0.2, 1], opacity: [0.4, 1] } : { pathLength: 1 }}
            transition={{ duration: 0.65 }}
          />
          {isActive &&
            [
              { cx: 34, delay: 0.05 },
              { cx: 46, delay: 0.18 },
              { cx: 74, delay: 0.12 },
              { cx: 86, delay: 0.24 },
            ].map((d, idx) => (
              <motion.circle
                key={idx}
                cx={d.cx}
                cy="48"
                r="3.5"
                fill="#78A2C6"
                initial={{ y: 0, opacity: 0 }}
                animate={{ y: 38, opacity: [0, 1, 0] }}
                transition={{ duration: 0.65, delay: d.delay, ease: 'easeIn' }}
              />
            ))}
          <motion.ellipse
            cx="60"
            cy="94"
            rx="34"
            ry="8"
            fill="#DDE7F0"
            stroke="#2F5D8C"
            strokeWidth="2.5"
            animate={isActive ? { scaleX: [1, 1.12, 1] } : { scaleX: 1 }}
            transition={{ duration: 0.7 }}
            style={{ originX: '60px', originY: '94px' }}
          />
        </g>
      );

    case 'train':
      return (
        <g key={`train-${playNonce}`}>
          {/* Steam puffs out of smokestack */}
          {isActive &&
            [
              { cx: 36, cy: 24, r: 5, delay: 0 },
              { cx: 43, cy: 16, r: 6.5, delay: 0.16 },
              { cx: 52, cy: 10, r: 7.5, delay: 0.32 },
            ].map((puff, i) => (
              <motion.circle
                key={i}
                cx={puff.cx}
                cy={puff.cy}
                r={puff.r}
                fill="#DDE7F0"
                stroke="#6E6256"
                strokeWidth="1.5"
                initial={{ scale: 0.4, opacity: 0, y: 8 }}
                animate={{ scale: [0.5, 1.15, 1.3], opacity: [0, 0.9, 0], y: -12 }}
                transition={{ duration: 0.9, delay: puff.delay, ease: 'easeOut' }}
              />
            ))}
          <motion.g
            animate={
              isActive
                ? { x: [0, -7, 5, -3, 0], y: [0, -2, 0, -2, 0] }
                : { x: 0, y: 0 }
            }
            transition={{ duration: 0.85, ease: 'easeInOut' }}
          >
            <rect x="22" y="44" width="66" height="36" rx="6" fill="#C86D3B" />
            <rect x="64" y="28" width="24" height="22" rx="4" fill="#2F5D8C" />
            <rect x="30" y="30" width="12" height="16" rx="2" fill="#6E6256" />
            <motion.circle
              cx="38"
              cy="84"
              r="10"
              fill="#2B241D"
              animate={isActive ? { scale: [1, 1.08, 1] } : { scale: 1 }}
              transition={{ duration: 0.6 }}
            />
            <motion.circle
              cx="74"
              cy="84"
              r="10"
              fill="#2B241D"
              animate={isActive ? { scale: [1, 1.08, 1] } : { scale: 1 }}
              transition={{ duration: 0.6 }}
            />
          </motion.g>
        </g>
      );

    case 'butterfly':
      return (
        <motion.g
          key={`butterfly-${playNonce}`}
          animate={
            isActive
              ? { y: [0, -12, -4, -10, 0], rotate: [0, -6, 6, 0] }
              : { y: [0, -3, 0] }
          }
          transition={
            isActive
              ? { duration: 1.05, ease: 'easeInOut' }
              : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ originX: '60px', originY: '60px' }}
        >
          <motion.g
            animate={
              isActive
                ? { scaleX: [1, 0.35, 1, 0.4, 1, 0.5, 1] }
                : { scaleX: [1, 0.86, 1] }
            }
            transition={
              isActive
                ? { duration: 0.95, ease: 'easeInOut' }
                : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '60px' }}
          >
            <ellipse cx="40" cy="50" rx="22" ry="18" fill="#D9A74A" />
            <ellipse cx="80" cy="50" rx="22" ry="18" fill="#D9A74A" />
            <ellipse cx="44" cy="76" rx="16" ry="14" fill="#C86D3B" />
            <ellipse cx="76" cy="76" rx="16" ry="14" fill="#C86D3B" />
          </motion.g>
          <rect x="56" y="34" width="8" height="54" rx="4" fill="#2B241D" />
        </motion.g>
      );

    case 'bird':
      return (
        <motion.g
          key={`bird-${playNonce}`}
          animate={
            isActive
              ? { y: [0, -14, 0, -9, 0], rotate: [0, -6, 4, 0] }
              : { y: [0, -2, 0] }
          }
          transition={
            isActive
              ? { duration: 0.85, ease: 'easeOut' }
              : { duration: 3, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ originX: '60px', originY: '66px' }}
        >
          <ellipse cx="56" cy="66" rx="28" ry="20" fill="#C86D3B" />
          <circle cx="78" cy="48" r="15" fill="#D98B5F" />
          <path d="M92 46 L104 50 L92 54 Z" fill="#D9A74A" />
          <circle cx="81" cy="45" r="3" fill="#2B241D" />
          <path d="M28 66 L16 56 L20 74 Z" fill="#8C5A2B" />
          <motion.path
            d="M44 64 C54 58 66 64 68 72"
            stroke="#EFE9DC"
            strokeWidth="4"
            strokeLinecap="round"
            animate={isActive ? { rotate: [0, -22, 8, -18, 0] } : { rotate: 0 }}
            transition={{ duration: 0.7 }}
            style={{ originX: '48px', originY: '64px' }}
          />
        </motion.g>
      );

    case 'duck':
      return (
        <g key={`duck-${playNonce}`}>
          <motion.ellipse
            cx="62"
            cy="96"
            rx="34"
            ry="6"
            fill="#78A2C6"
            opacity="0.4"
            animate={isActive ? { scaleX: [0.85, 1.2, 0.95, 1] } : { scaleX: 1 }}
            transition={{ duration: 0.85 }}
            style={{ originX: '62px', originY: '96px' }}
          />
          <motion.g
            animate={
              isActive
                ? { rotate: [0, -8, 7, -4, 0], y: [0, -7, 1, -4, 0] }
                : { rotate: [0, 2, -2, 0] }
            }
            transition={
              isActive
                ? { duration: 0.9, ease: 'easeInOut' }
                : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '58px', originY: '76px' }}
          >
            <ellipse cx="64" cy="76" rx="30" ry="20" fill="#D9A74A" />
            <circle cx="44" cy="48" r="18" fill="#E6BC63" />
            <path d="M26 48 L14 53 L26 58 Z" fill="#C86D3B" />
            <circle cx="40" cy="44" r="3.5" fill="#2B241D" />
            <path d="M54 74 C66 66 78 72 82 78" stroke="#B68632" strokeWidth="4" strokeLinecap="round" />
          </motion.g>
        </g>
      );

    case 'elephant':
      return (
        <motion.g
          key={`elephant-${playNonce}`}
          animate={isActive ? { y: [0, -5, 0], scale: [1, 1.05, 1] } : { y: 0 }}
          transition={{ duration: 0.75 }}
          style={{ originX: '60px', originY: '60px' }}
        >
          <motion.ellipse
            cx="38"
            cy="58"
            rx="18"
            ry="24"
            fill="#6D849A"
            animate={isActive ? { scaleX: [1, 1.18, 0.96, 1] } : { scaleX: 1 }}
            transition={{ duration: 0.75 }}
            style={{ originX: '50px', originY: '58px' }}
          />
          <motion.ellipse
            cx="82"
            cy="58"
            rx="18"
            ry="24"
            fill="#6D849A"
            animate={isActive ? { scaleX: [1, 1.18, 0.96, 1] } : { scaleX: 1 }}
            transition={{ duration: 0.75 }}
            style={{ originX: '70px', originY: '58px' }}
          />
          <circle cx="60" cy="56" r="24" fill="#7F97AE" />
          <motion.path
            d="M60 66 C60 84 68 96 78 92"
            stroke="#7F97AE"
            strokeWidth="11"
            strokeLinecap="round"
            animate={isActive ? { rotate: [0, -18, 8, 0] } : { rotate: 0 }}
            transition={{ duration: 0.8 }}
            style={{ originX: '60px', originY: '66px' }}
          />
          <circle cx="51" cy="52" r="3.5" fill="#2B241D" />
          <circle cx="69" cy="52" r="3.5" fill="#2B241D" />
        </motion.g>
      );

    case 'star':
      return (
        <g key={`star-${playNonce}`}>
          {isActive &&
            [
              { cx: 24, cy: 26, delay: 0.05 },
              { cx: 96, cy: 28, delay: 0.14 },
              { cx: 24, cy: 92, delay: 0.2 },
              { cx: 96, cy: 90, delay: 0.1 },
            ].map((s, idx) => (
              <motion.circle
                key={idx}
                cx={s.cx}
                cy={s.cy}
                r="4"
                fill="#E3B352"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.4, 0], opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, delay: s.delay }}
                style={{ originX: `${s.cx}px`, originY: `${s.cy}px` }}
              />
            ))}
          <motion.path
            d="M60 18 L72 44 L100 47 L79 66 L85 94 L60 80 L35 94 L41 66 L20 47 L48 44 Z"
            fill="#D9A74A"
            stroke="#B68632"
            strokeWidth="3"
            strokeLinejoin="round"
            animate={
              isActive
                ? { scale: [1, 1.2, 0.96, 1.05, 1], rotate: [0, 16, -8, 0] }
                : { scale: [1, 1.04, 1] }
            }
            transition={
              isActive
                ? { duration: 0.9, ease: [0.16, 1, 0.3, 1] }
                : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '58px' }}
          />
        </g>
      );

    case 'car':
      return (
        <motion.g
          key={`car-${playNonce}`}
          animate={
            isActive
              ? { x: [0, -6, 10, 0], y: [0, -3, 0, -2, 0] }
              : { y: 0 }
          }
          transition={{ duration: 0.85, ease: 'easeInOut' }}
        >
          <path d="M20 72 L24 52 L42 36 L76 36 L94 52 L100 72 Z" fill="#C86D3B" />
          <rect x="44" y="42" width="28" height="14" rx="3" fill="#DDE7F0" />
          <circle cx="38" cy="78" r="12" fill="#2B241D" />
          <circle cx="38" cy="78" r="5" fill="#EFE9DC" />
          <circle cx="82" cy="78" r="12" fill="#2B241D" />
          <circle cx="82" cy="78" r="5" fill="#EFE9DC" />
        </motion.g>
      );

    case 'tree':
      return (
        <g key={`tree-${playNonce}`}>
          <rect x="52" y="66" width="16" height="32" rx="4" fill="#7D5A3C" />
          <motion.g
            animate={
              isActive
                ? { rotate: [0, -4, 4, -2, 0], scale: [1, 1.08, 1] }
                : { rotate: [0, 1.5, 0] }
            }
            transition={
              isActive
                ? { duration: 0.85, ease: 'easeInOut' }
                : { duration: 4, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '66px' }}
          >
            <circle cx="60" cy="44" r="24" fill="#3E7B5E" />
            <circle cx="42" cy="56" r="18" fill="#4B8B6C" />
            <circle cx="78" cy="56" r="18" fill="#4B8B6C" />
          </motion.g>
        </g>
      );

    case 'clock':
      return (
        <motion.g
          key={`clock-${playNonce}`}
          animate={isActive ? { rotate: [0, -6, 6, -4, 4, 0], scale: [1, 1.07, 1] } : { scale: 1 }}
          transition={{ duration: 0.75 }}
          style={{ originX: '60px', originY: '60px' }}
        >
          <circle cx="60" cy="60" r="36" fill="#FBF9F5" stroke="#C86D3B" strokeWidth="6" />
          <motion.line
            x1="60"
            y1="60"
            x2="60"
            y2="38"
            stroke="#2B241D"
            strokeWidth="4.5"
            strokeLinecap="round"
            animate={isActive ? { rotate: [0, 360] } : { rotate: 0 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            style={{ originX: '60px', originY: '60px' }}
          />
          <line x1="60" y1="60" x2="78" y2="66" stroke="#2F5D8C" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="60" cy="60" r="4" fill="#C86D3B" />
        </motion.g>
      );

    case 'moon':
      return (
        <g key={`moon-${playNonce}`}>
          <motion.path
            d="M76 26 A36 36 0 1 0 92 80 A28 28 0 1 1 76 26 Z"
            fill="#D9A74A"
            animate={
              isActive
                ? { rotate: [0, -10, 4, 0], scale: [1, 1.1, 1] }
                : { rotate: [0, 2, 0] }
            }
            transition={
              isActive
                ? { duration: 0.85 }
                : { duration: 4, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ originX: '60px', originY: '60px' }}
          />
          <motion.circle
            cx="84"
            cy="36"
            r="4"
            fill="#2F5D8C"
            animate={isActive ? { scale: [1, 1.7, 1], opacity: [0.7, 1, 0.7] } : { scale: [1, 1.2, 1] }}
            transition={{ duration: 0.75 }}
            style={{ originX: '84px', originY: '36px' }}
          />
          <motion.circle
            cx="94"
            cy="52"
            r="2.5"
            fill="#2F5D8C"
            animate={isActive ? { scale: [1, 1.9, 1], opacity: [0.6, 1, 0.6] } : { scale: 1 }}
            transition={{ duration: 0.75, delay: 0.12 }}
            style={{ originX: '94px', originY: '52px' }}
          />
        </g>
      );

    case 'rainbow':
      return (
        <g key={`rainbow-${playNonce}`}>
          {[
            { d: 'M20 84 A40 40 0 0 1 100 84', color: '#C86D3B', w: 9, delay: 0 },
            { d: 'M30 84 A30 30 0 0 1 90 84', color: '#D9A74A', w: 9, delay: 0.08 },
            { d: 'M40 84 A20 20 0 0 1 80 84', color: '#3E7B5E', w: 9, delay: 0.16 },
            { d: 'M50 84 A10 10 0 0 1 70 84', color: '#2F5D8C', w: 8, delay: 0.24 },
          ].map((arc, i) => (
            <motion.path
              key={i}
              d={arc.d}
              stroke={arc.color}
              strokeWidth={arc.w}
              strokeLinecap="round"
              initial={isActive ? { pathLength: 0.15, opacity: 0.5 } : { pathLength: 1, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.65, delay: isActive ? arc.delay : 0, ease: 'easeOut' }}
            />
          ))}
        </g>
      );

    case 'balloon':
      return (
        <motion.g
          key={`balloon-${playNonce}`}
          animate={
            isActive
              ? { y: [0, -16, -4, -10, 0], rotate: [0, -5, 5, 0] }
              : { y: [0, -4, 0] }
          }
          transition={
            isActive
              ? { duration: 1.05, ease: 'easeInOut' }
              : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ originX: '60px', originY: '60px' }}
        >
          <ellipse cx="60" cy="48" rx="28" ry="32" fill="#C86D3B" />
          <ellipse cx="49" cy="38" rx="6" ry="10" fill="#E3976C" opacity="0.6" />
          <path d="M56 80 L64 80 L60 86 Z" fill="#A65429" />
          <path d="M60 86 C54 96 66 102 58 110" stroke="#6E6256" strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>
      );

    default:
      return null;
  }
};
