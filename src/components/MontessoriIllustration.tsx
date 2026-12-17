import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import {
  CUSTOM_ANIMATED_KEYS,
  CustomAnimatedSvgScene,
  getMotionBehavior,
  MotionBehavior,
} from './InteractiveScenes';

export const VISUAL_KEY_OPTIONS = [
  { key: 'apple', label: 'Apple' },
  { key: 'pomegranate', label: 'Pomegranate' },
  { key: 'ball', label: 'Ball' },
  { key: 'cat', label: 'Cat' },
  { key: 'duck', label: 'Duck' },
  { key: 'elephant', label: 'Elephant' },
  { key: 'fish', label: 'Fish' },
  { key: 'grapes', label: 'Grapes' },
  { key: 'house', label: 'House' },
  { key: 'igloo', label: 'Igloo' },
  { key: 'jug', label: 'Jug' },
  { key: 'kite', label: 'Kite' },
  { key: 'leaf', label: 'Leaf' },
  { key: 'moon', label: 'Moon' },
  { key: 'nest', label: 'Nest' },
  { key: 'orange', label: 'Orange' },
  { key: 'pear', label: 'Pear' },
  { key: 'quilt', label: 'Quilt' },
  { key: 'rainbow', label: 'Rainbow' },
  { key: 'sun', label: 'Sun' },
  { key: 'tree', label: 'Tree' },
  { key: 'umbrella', label: 'Umbrella' },
  { key: 'vase', label: 'Vase' },
  { key: 'whale', label: 'Whale' },
  { key: 'xylophone', label: 'Xylophone' },
  { key: 'yarn', label: 'Yarn' },
  { key: 'zebra', label: 'Zebra' },
  { key: 'butterfly', label: 'Butterfly' },
  { key: 'tomato', label: 'Tomato' },
  { key: 'rabbit', label: 'Rabbit' },
  { key: 'train', label: 'Train' },
  { key: 'lion', label: 'Lion' },
  { key: 'book', label: 'Book' },
  { key: 'star', label: 'Wooden Star' },
  { key: 'mango', label: 'Mango' },
  { key: 'drum', label: 'Drum' },
  { key: 'mountain', label: 'Mountain' },
  { key: 'giraffe', label: 'Giraffe' },
  { key: 'cloud', label: 'Cloud' },
  { key: 'soap', label: 'Soap' },
  { key: 'parrot', label: 'Parrot' },
  { key: 'glasses', label: 'Glasses' },
  { key: 'balloon', label: 'Balloon' },
  { key: 'pen', label: 'Pen' },
  { key: 'cow', label: 'Cow' },
  { key: 'cup', label: 'Cup' },
  { key: 'flower', label: 'Flower' },
  { key: 'peacock', label: 'Peacock' },
  { key: 'dog', label: 'Dog' },
  { key: 'banana', label: 'Banana' },
  { key: 'milk', label: 'Milk' },
  { key: 'cake', label: 'Cake' },
  { key: 'car', label: 'Wooden Car' },
  { key: 'rain', label: 'Rain & Fountain' },
  { key: 'ant', label: 'Ant' },
  { key: 'bear', label: 'Bear' },
  { key: 'bird', label: 'Sparrow Bird' },
  { key: 'boat', label: 'Boat' },
  { key: 'egg', label: 'Egg' },
  { key: 'frog', label: 'Frog' },
  { key: 'hat', label: 'Hat' },
  { key: 'key', label: 'Key' },
  { key: 'lock', label: 'Lock' },
  { key: 'paper', label: 'Paper Sheet' },
  { key: 'pond', label: 'Garden Pond' },
  { key: 'snake', label: 'Snake' },
  { key: 'bee', label: 'Honey Bee' },
  { key: 'horse', label: 'Horse' },
  { key: 'shoe', label: 'Shoe' },
  { key: 'spoon', label: 'Wooden Spoon' },
  { key: 'clock', label: 'Clock' },
  { key: 'carrot', label: 'Carrot' },
] as const;

interface Props {
  visualKey: string;
  customImageDataUrl?: string;
  label: string;
  className?: string;
  interactive?: boolean;
  triggerNonce?: number;
  showActionHint?: boolean;
  onInteract?: () => void;
}

function getFallbackKeyframes(behavior: MotionBehavior, active: boolean) {
  if (!active) {
    switch (behavior) {
      case 'float':
        return { y: [0, -2.5, 0], rotate: 0, scale: 1 };
      case 'shine':
        return { scale: [1, 1.03, 1], rotate: 0, y: 0 };
      case 'bloom':
        return { scale: [1, 1.025, 1], rotate: 0, y: 0 };
      case 'sway':
        return { rotate: [0, 1.2, -1.2, 0], y: 0, scale: 1 };
      default:
        return { scale: 1, rotate: 0, y: 0 };
    }
  }

  switch (behavior) {
    case 'bounce':
      return { y: [0, -14, 2, -7, 0], scale: [1, 1.09, 0.96, 1.04, 1], rotate: 0 };
    case 'wiggle':
      return { rotate: [0, -9, 9, -5, 5, 0], scale: [1, 1.08, 1], y: [0, -3, 0] };
    case 'float':
      return { y: [0, -11, -3, -8, 0], rotate: [0, -4, 4, 0], scale: [1, 1.06, 1] };
    case 'shine':
      return { scale: [1, 1.15, 0.97, 1.06, 1], rotate: [0, 10, -6, 0], y: 0 };
    case 'bloom':
      return { scale: [0.88, 1.16, 0.98, 1.03, 1], rotate: [0, 5, -3, 0], y: 0 };
    case 'sway':
      return { rotate: [0, -6, 6, -3, 0], y: [0, -4, 0], scale: [1, 1.05, 1] };
  }
}

export const MontessoriIllustration: React.FC<Props> = ({
  visualKey,
  customImageDataUrl,
  label,
  className = 'w-32 h-32',
  interactive = false,
  triggerNonce,
  showActionHint = false,
  onInteract,
}) => {
  const [imgError, setImgError] = useState(false);
  const [localNonce, setLocalNonce] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const activeTimerRef = useRef<number | null>(null);
  const prevTriggerRef = useRef<number | undefined>(triggerNonce);

  const triggerBurst = useCallback(() => {
    setLocalNonce((n) => n + 1);
    setIsActive(true);
    if (activeTimerRef.current !== null) {
      window.clearTimeout(activeTimerRef.current);
    }
    activeTimerRef.current = window.setTimeout(() => {
      setIsActive(false);
      activeTimerRef.current = null;
    }, 1150);
  }, []);

  useEffect(() => {
    setImgError(false);
    setIsActive(false);
  }, [visualKey, customImageDataUrl]);

  useEffect(() => {
    if (
      triggerNonce !== undefined &&
      triggerNonce > 0 &&
      triggerNonce !== prevTriggerRef.current
    ) {
      prevTriggerRef.current = triggerNonce;
      triggerBurst();
    } else {
      prevTriggerRef.current = triggerNonce;
    }
  }, [triggerNonce, triggerBurst]);

  useEffect(() => {
    return () => {
      if (activeTimerRef.current !== null) {
        window.clearTimeout(activeTimerRef.current);
      }
    };
  }, []);

  const handlePress = () => {
    triggerBurst();
    onInteract?.();
  };

  const hasCustomScene = CUSTOM_ANIMATED_KEYS.has(visualKey);
  const behavior = getMotionBehavior(visualKey);
  const effectivePlayNonce = localNonce + (triggerNonce ?? 0);
  const shouldAnimate = interactive || (triggerNonce !== undefined && triggerNonce > 0);

  const visualContent =
    customImageDataUrl && !imgError ? (
      <motion.img
        key={`img-${effectivePlayNonce}`}
        src={customImageDataUrl}
        alt={label}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        animate={
          isActive
            ? { scale: [1, 1.1, 0.97, 1.03, 1], rotate: [0, -2, 2, 0] }
            : { scale: 1, rotate: 0 }
        }
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className={`${className} object-contain rounded-xl`}
      />
    ) : (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={label}
        className={`${className} overflow-visible`}
      >
        {shouldAnimate && hasCustomScene ? (
          <CustomAnimatedSvgScene
            visualKey={visualKey}
            isActive={isActive}
            playNonce={effectivePlayNonce}
          />
        ) : shouldAnimate ? (
          <g key={`smart-${visualKey}-${effectivePlayNonce}`}>
            {isActive &&
              [
                { cx: 20, cy: 22, delay: 0.04 },
                { cx: 100, cy: 24, delay: 0.14 },
                { cx: 22, cy: 98, delay: 0.2 },
                { cx: 98, cy: 96, delay: 0.1 },
              ].map((dot, idx) => (
                <motion.circle
                  key={idx}
                  cx={dot.cx}
                  cy={dot.cy}
                  r="3.2"
                  fill="#D9A74A"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: [0, 1.4, 0], opacity: [0, 0.9, 0] }}
                  transition={{ duration: 0.8, delay: dot.delay }}
                  style={{ originX: `${dot.cx}px`, originY: `${dot.cy}px` }}
                />
              ))}
            <motion.g
              animate={getFallbackKeyframes(behavior, isActive)}
              transition={
                isActive
                  ? { duration: 0.85, ease: [0.16, 1, 0.3, 1] }
                  : behavior === 'bounce' || behavior === 'wiggle'
                  ? { duration: 0.3 }
                  : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ originX: '60px', originY: '60px' }}
            >
              {renderGlyph(visualKey)}
            </motion.g>
          </g>
        ) : (
          renderGlyph(visualKey)
        )}
      </svg>
    );

  if (!interactive) {
    return visualContent;
  }

  return (
    <motion.button
      type="button"
      onClick={handlePress}
      whileTap={{ scale: 0.94 }}
      aria-label={`Animate ${label}`}
      className={`group relative w-full h-full flex items-center justify-center rounded-2xl cursor-pointer transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)] ${
        isActive ? 'ring-2 ring-[var(--accent-primary)]/45 shadow-sm' : ''
      }`}
    >
      {visualContent}
      {showActionHint && (
        <span
          aria-hidden="true"
          className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-lg bg-[var(--surface-paper)]/90 border border-[var(--border-subtle)] text-[var(--accent-primary)] flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </span>
      )}
    </motion.button>
  );
};

function renderGlyph(key: string): React.ReactNode {
  switch (key) {
    case 'apple':
      return (
        <>
          <circle cx="60" cy="68" r="34" fill="#C86D3B" />
          <ellipse cx="48" cy="56" rx="8" ry="12" fill="#DC8959" opacity="0.55" />
          <path d="M60 36 C60 24 68 18 72 18" stroke="#5A4230" strokeWidth="5" strokeLinecap="round" />
          <path d="M63 32 C74 22 88 26 84 36 C78 42 66 40 63 32Z" fill="#3E7B5E" />
        </>
      );
    case 'pomegranate':
      return (
        <>
          <path d="M46 28 L52 38 L60 25 L68 38 L74 28 L72 44 L48 44 Z" fill="#B54935" />
          <circle cx="60" cy="70" r="33" fill="#B54935" />
          <circle cx="52" cy="72" r="5" fill="#F4C7B8" />
          <circle cx="65" cy="76" r="5" fill="#F4C7B8" />
          <circle cx="60" cy="62" r="4.5" fill="#F4C7B8" />
          <circle cx="71" cy="65" r="4" fill="#F4C7B8" />
        </>
      );
    case 'tomato':
      return (
        <>
          <ellipse cx="60" cy="68" rx="35" ry="30" fill="#C9523B" />
          <path d="M60 38 L48 32 L55 44 L42 46 L58 48 L60 56 L64 48 L78 46 L66 44 L73 32 Z" fill="#3E7B5E" />
          <path d="M60 38 L60 26" stroke="#3E7B5E" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'ball':
      return (
        <>
          <circle cx="60" cy="60" r="38" fill="#2F5D8C" />
          <path d="M27 42 C48 52 72 52 93 42" stroke="#F7F4EE" strokeWidth="6" />
          <path d="M27 78 C48 68 72 68 93 78" stroke="#C86D3B" strokeWidth="6" />
          <circle cx="60" cy="60" r="38" stroke="#2B241D" strokeWidth="2.5" opacity="0.18" />
        </>
      );
    case 'cat':
      return (
        <>
          <path d="M32 52 L28 24 L50 38 Z" fill="#D5A15E" />
          <path d="M88 52 L92 24 L70 38 Z" fill="#D5A15E" />
          <circle cx="60" cy="66" r="31" fill="#E3B97D" />
          <circle cx="48" cy="62" r="4" fill="#2B241D" />
          <circle cx="72" cy="62" r="4" fill="#2B241D" />
          <path d="M56 71 L64 71 L60 76 Z" fill="#C86D3B" />
          <path d="M24 68 L40 70 M24 76 L40 74 M96 68 L80 70 M96 76 L80 74" stroke="#6E6256" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'duck':
      return (
        <>
          <ellipse cx="64" cy="76" rx="30" ry="20" fill="#D9A74A" />
          <circle cx="44" cy="48" r="18" fill="#E6BC63" />
          <path d="M26 48 L14 53 L26 58 Z" fill="#C86D3B" />
          <circle cx="40" cy="44" r="3.5" fill="#2B241D" />
          <path d="M54 74 C66 66 78 72 82 78" stroke="#B68632" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'elephant':
      return (
        <>
          <ellipse cx="38" cy="58" rx="18" ry="24" fill="#6D849A" />
          <ellipse cx="82" cy="58" rx="18" ry="24" fill="#6D849A" />
          <circle cx="60" cy="56" r="24" fill="#7F97AE" />
          <path d="M60 66 C60 84 68 96 78 92" stroke="#7F97AE" strokeWidth="11" strokeLinecap="round" />
          <circle cx="51" cy="52" r="3.5" fill="#2B241D" />
          <circle cx="69" cy="52" r="3.5" fill="#2B241D" />
        </>
      );
    case 'fish':
      return (
        <>
          <path d="M84 60 L106 38 L106 82 Z" fill="#C86D3B" />
          <ellipse cx="56" cy="60" rx="34" ry="24" fill="#2F5D8C" />
          <path d="M52 38 C58 50 58 70 52 82" stroke="#F7F4EE" strokeWidth="4" opacity="0.6" />
          <circle cx="38" cy="55" r="4" fill="#FBF9F5" />
          <circle cx="37" cy="55" r="2" fill="#2B241D" />
        </>
      );
    case 'grapes':
      return (
        <>
          <path d="M60 20 L60 34" stroke="#5A4230" strokeWidth="4" strokeLinecap="round" />
          <path d="M62 28 C74 20 84 26 78 35 C72 39 64 36 62 28Z" fill="#3E7B5E" />
          {[
            [46, 46], [60, 46], [74, 46],
            [52, 60], [68, 60],
            [46, 74], [60, 74], [74, 74],
            [60, 88],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="10" fill={i % 2 === 0 ? '#5D4B7A' : '#715D92'} />
          ))}
        </>
      );
    case 'house':
      return (
        <>
          <path d="M22 58 L60 24 L98 58 Z" fill="#C86D3B" />
          <rect x="30" y="56" width="60" height="42" rx="4" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="3" />
          <rect x="52" y="72" width="16" height="26" rx="2" fill="#7D5A3C" />
          <rect x="36" y="64" width="12" height="12" rx="2" fill="#2F5D8C" opacity="0.7" />
          <rect x="72" y="64" width="12" height="12" rx="2" fill="#2F5D8C" opacity="0.7" />
        </>
      );
    case 'igloo':
      return (
        <>
          <path d="M20 88 A40 40 0 0 1 100 88 Z" fill="#E3EDF5" stroke="#2F5D8C" strokeWidth="3" />
          <path d="M46 88 A14 16 0 0 1 74 88 Z" fill="#2F5D8C" />
          <path d="M26 70 L94 70 M34 56 L86 56" stroke="#2F5D8C" strokeWidth="2" opacity="0.35" />
        </>
      );
    case 'jug':
      return (
        <>
          <path d="M78 48 C96 48 96 76 78 78" stroke="#C86D3B" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M44 26 L76 26 L72 42 C84 52 84 86 72 94 L48 94 C36 86 36 52 48 42 Z" fill="#2F5D8C" />
          <path d="M46 60 L74 60" stroke="#F7F4EE" strokeWidth="4" opacity="0.5" />
        </>
      );
    case 'kite':
      return (
        <>
          <path d="M60 18 L92 52 L60 88 L28 52 Z" fill="#C86D3B" />
          <path d="M60 18 L92 52 L60 52 Z" fill="#D9A74A" />
          <path d="M60 52 L28 52 L60 88 Z" fill="#3E7B5E" />
          <path d="M60 88 C66 96 52 102 62 108" stroke="#6E6256" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'leaf':
      return (
        <>
          <path d="M30 88 C26 44 56 22 92 26 C94 64 70 92 30 88 Z" fill="#3E7B5E" />
          <path d="M24 94 L82 36" stroke="#EFE9DC" strokeWidth="4" strokeLinecap="round" />
          <path d="M50 68 L48 52 M66 52 L64 40 M58 60 L72 60" stroke="#EFE9DC" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'moon':
      return (
        <>
          <path d="M76 26 A36 36 0 1 0 92 80 A28 28 0 1 1 76 26 Z" fill="#D9A74A" />
          <circle cx="84" cy="36" r="4" fill="#2F5D8C" />
          <circle cx="94" cy="52" r="2.5" fill="#2F5D8C" />
        </>
      );
    case 'nest':
      return (
        <>
          <ellipse cx="48" cy="56" rx="10" ry="13" fill="#B5D0DF" />
          <ellipse cx="64" cy="54" rx="10" ry="13" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="2" />
          <ellipse cx="76" cy="58" rx="9" ry="12" fill="#B5D0DF" />
          <path d="M22 60 C24 88 96 88 98 60 Z" fill="#9A6B45" />
          <path d="M28 68 C48 76 74 76 92 68" stroke="#6D482A" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'orange':
      return (
        <>
          <circle cx="60" cy="66" r="34" fill="#D9822B" />
          <circle cx="48" cy="56" r="3" fill="#F2B872" />
          <circle cx="72" cy="70" r="2.5" fill="#F2B872" />
          <path d="M60 32 C68 20 82 22 78 32 C72 37 64 36 60 32 Z" fill="#3E7B5E" />
        </>
      );
    case 'pear':
      return (
        <>
          <path d="M60 22 L60 34" stroke="#5A4230" strokeWidth="4" strokeLinecap="round" />
          <path d="M60 32 C72 32 74 48 80 60 C88 74 80 96 60 96 C40 96 32 74 40 60 C46 48 48 32 60 32 Z" fill="#89A34E" />
          <path d="M63 28 C74 22 82 26 78 34 C72 37 65 34 63 28 Z" fill="#3E7B5E" />
        </>
      );
    case 'quilt':
      return (
        <>
          <rect x="24" y="24" width="72" height="72" rx="10" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="3" />
          <rect x="28" y="28" width="30" height="30" rx="4" fill="#C86D3B" />
          <rect x="62" y="28" width="30" height="30" rx="4" fill="#2F5D8C" />
          <rect x="28" y="62" width="30" height="30" rx="4" fill="#3E7B5E" />
          <rect x="62" y="62" width="30" height="30" rx="4" fill="#D9A74A" />
        </>
      );
    case 'rainbow':
      return (
        <>
          <path d="M20 84 A40 40 0 0 1 100 84" stroke="#C86D3B" strokeWidth="9" strokeLinecap="round" />
          <path d="M30 84 A30 30 0 0 1 90 84" stroke="#D9A74A" strokeWidth="9" strokeLinecap="round" />
          <path d="M40 84 A20 20 0 0 1 80 84" stroke="#3E7B5E" strokeWidth="9" strokeLinecap="round" />
          <path d="M50 84 A10 10 0 0 1 70 84" stroke="#2F5D8C" strokeWidth="8" strokeLinecap="round" />
        </>
      );
    case 'sun':
      return (
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 60 + Math.cos(rad) * 32;
            const y1 = 60 + Math.sin(rad) * 32;
            const x2 = 60 + Math.cos(rad) * 44;
            const y2 = 60 + Math.sin(rad) * 44;
            return (
              <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#D9A74A" strokeWidth="6" strokeLinecap="round" />
            );
          })}
          <circle cx="60" cy="60" r="24" fill="#E3B352" />
        </>
      );
    case 'tree':
      return (
        <>
          <rect x="52" y="66" width="16" height="32" rx="4" fill="#7D5A3C" />
          <circle cx="60" cy="44" r="24" fill="#3E7B5E" />
          <circle cx="42" cy="56" r="18" fill="#4B8B6C" />
          <circle cx="78" cy="56" r="18" fill="#4B8B6C" />
        </>
      );
    case 'umbrella':
      return (
        <>
          <path d="M60 28 L60 88 C60 96 48 96 48 88" stroke="#6E6256" strokeWidth="5" strokeLinecap="round" />
          <path d="M22 60 A38 34 0 0 1 98 60 Z" fill="#2F5D8C" />
          <path d="M44 60 A16 32 0 0 1 76 60 Z" fill="#C86D3B" />
        </>
      );
    case 'vase':
      return (
        <>
          <path d="M60 44 L60 24" stroke="#3E7B5E" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="22" r="8" fill="#D9A74A" />
          <path d="M46 42 L74 42 L68 54 C80 64 78 90 68 96 L52 96 C42 90 40 64 52 54 Z" fill="#C86D3B" />
          <path d="M45 72 L75 72" stroke="#EFE9DC" strokeWidth="4" />
        </>
      );
    case 'whale':
      return (
        <>
          <path d="M24 68 C24 44 46 38 66 44 C82 48 90 60 94 70 L106 58 L104 76 L92 78 C78 88 32 88 24 68 Z" fill="#2F5D8C" />
          <circle cx="42" cy="60" r="3.5" fill="#FBF9F5" />
          <path d="M52 38 C50 28 42 26 40 30 M52 38 C54 28 62 26 64 30" stroke="#78A2C6" strokeWidth="3.5" strokeLinecap="round" />
        </>
      );
    case 'xylophone':
      return (
        <>
          <rect x="20" y="34" width="14" height="54" rx="4" fill="#C86D3B" />
          <rect x="38" y="38" width="14" height="46" rx="4" fill="#D9A74A" />
          <rect x="56" y="42" width="14" height="38" rx="4" fill="#3E7B5E" />
          <rect x="74" y="46" width="14" height="30" rx="4" fill="#2F5D8C" />
          <rect x="92" y="50" width="12" height="22" rx="4" fill="#7D5A3C" />
        </>
      );
    case 'yarn':
      return (
        <>
          <circle cx="58" cy="60" r="32" fill="#C86D3B" />
          <path d="M34 48 C50 38 74 44 84 58" stroke="#EFE9DC" strokeWidth="3.5" opacity="0.65" />
          <path d="M30 64 C52 54 74 62 86 72" stroke="#EFE9DC" strokeWidth="3.5" opacity="0.65" />
          <path d="M40 80 C56 72 70 76 80 82" stroke="#EFE9DC" strokeWidth="3.5" opacity="0.65" />
          <path d="M84 78 C96 86 96 98 106 96" stroke="#C86D3B" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'zebra':
      return (
        <>
          <rect x="32" y="34" width="56" height="54" rx="18" fill="#FBF9F5" stroke="#2B241D" strokeWidth="3" />
          <path d="M46 34 L46 88 M60 34 L60 88 M74 34 L74 88" stroke="#2B241D" strokeWidth="6" />
          <circle cx="44" cy="54" r="3" fill="#C86D3B" />
          <circle cx="76" cy="54" r="3" fill="#C86D3B" />
        </>
      );
    case 'butterfly':
      return (
        <>
          <ellipse cx="40" cy="50" rx="22" ry="18" fill="#D9A74A" />
          <ellipse cx="80" cy="50" rx="22" ry="18" fill="#D9A74A" />
          <ellipse cx="44" cy="76" rx="16" ry="14" fill="#C86D3B" />
          <ellipse cx="76" cy="76" rx="16" ry="14" fill="#C86D3B" />
          <rect x="56" y="34" width="8" height="54" rx="4" fill="#2B241D" />
        </>
      );
    case 'rabbit':
      return (
        <>
          <ellipse cx="46" cy="34" rx="9" ry="22" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="3" />
          <ellipse cx="74" cy="34" rx="9" ry="22" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="3" />
          <circle cx="60" cy="70" r="26" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="3" />
          <circle cx="50" cy="66" r="3.5" fill="#2B241D" />
          <circle cx="70" cy="66" r="3.5" fill="#2B241D" />
          <circle cx="60" cy="75" r="4" fill="#C86D3B" />
        </>
      );
    case 'train':
      return (
        <>
          <rect x="22" y="44" width="66" height="36" rx="6" fill="#C86D3B" />
          <rect x="64" y="28" width="24" height="22" rx="4" fill="#2F5D8C" />
          <rect x="30" y="30" width="12" height="16" rx="2" fill="#6E6256" />
          <circle cx="38" cy="84" r="10" fill="#2B241D" />
          <circle cx="74" cy="84" r="10" fill="#2B241D" />
        </>
      );
    case 'lion':
      return (
        <>
          <circle cx="60" cy="60" r="38" fill="#C86D3B" />
          <circle cx="60" cy="62" r="24" fill="#E3B97D" />
          <circle cx="51" cy="58" r="3.5" fill="#2B241D" />
          <circle cx="69" cy="58" r="3.5" fill="#2B241D" />
          <path d="M55 68 L65 68 L60 73 Z" fill="#5A4230" />
        </>
      );
    case 'book':
      return (
        <>
          <path d="M22 36 C38 30 52 34 60 40 C68 34 82 30 98 36 L98 86 C82 80 68 84 60 90 C52 84 38 80 22 86 Z" fill="#FBF9F5" stroke="#2F5D8C" strokeWidth="4" />
          <line x1="60" y1="40" x2="60" y2="90" stroke="#2F5D8C" strokeWidth="3.5" />
          <line x1="32" y1="52" x2="50" y2="54" stroke="#C9BDAA" strokeWidth="3" strokeLinecap="round" />
          <line x1="70" y1="54" x2="88" y2="52" stroke="#C9BDAA" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'mango':
      return (
        <>
          <path d="M62 24 C84 26 94 50 86 72 C78 92 52 100 38 88 C26 78 34 52 44 38 C50 30 54 24 62 24 Z" fill="#E3A53B" />
          <path d="M56 38 C66 36 74 44 74 56" stroke="#F4CA74" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
          <path d="M62 24 C66 16 78 16 76 24 C72 28 65 28 62 24 Z" fill="#3E7B5E" />
        </>
      );
    case 'drum':
      return (
        <>
          <rect x="24" y="42" width="72" height="48" rx="10" fill="#C86D3B" />
          <ellipse cx="60" cy="42" rx="36" ry="12" fill="#EFE9DC" stroke="#8C5A2B" strokeWidth="3" />
          <path d="M32 48 L46 86 L60 50 L74 86 L88 48" stroke="#EFE9DC" strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="32" y1="22" x2="52" y2="38" stroke="#6E6256" strokeWidth="4" strokeLinecap="round" />
          <line x1="88" y1="22" x2="68" y2="38" stroke="#6E6256" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'mountain':
      return (
        <>
          <path d="M16 94 L52 32 L88 94 Z" fill="#6E6256" />
          <path d="M48 94 L78 44 L106 94 Z" fill="#8C7E6E" />
          <path d="M40 52 L52 32 L64 52 L56 48 L52 54 L46 48 Z" fill="#FBF9F5" />
          <circle cx="88" cy="28" r="10" fill="#D9A74A" />
        </>
      );
    case 'giraffe':
      return (
        <>
          <rect x="48" y="34" width="16" height="58" rx="7" fill="#E3B352" />
          <ellipse cx="64" cy="34" rx="18" ry="12" fill="#E3B352" />
          <line x1="50" y1="22" x2="48" y2="14" stroke="#7D5A3C" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="60" y1="22" x2="62" y2="14" stroke="#7D5A3C" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="48" cy="13" r="3" fill="#7D5A3C" />
          <circle cx="62" cy="13" r="3" fill="#7D5A3C" />
          <circle cx="68" cy="32" r="3" fill="#2B241D" />
          <circle cx="55" cy="54" r="4" fill="#B56A36" />
          <circle cx="58" cy="70" r="4.5" fill="#B56A36" />
          <circle cx="53" cy="83" r="3.5" fill="#B56A36" />
        </>
      );
    case 'cloud':
      return (
        <>
          <path d="M32 76 C22 76 18 66 22 58 C24 50 32 46 38 48 C42 36 56 32 68 38 C78 36 90 42 92 54 C100 56 102 70 94 76 Z" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="3" />
          <circle cx="44" cy="90" r="3.5" fill="#2F5D8C" />
          <circle cx="60" cy="94" r="3.5" fill="#2F5D8C" />
          <circle cx="76" cy="90" r="3.5" fill="#2F5D8C" />
        </>
      );
    case 'soap':
      return (
        <>
          <rect x="24" y="48" width="72" height="44" rx="20" fill="#D5E4DC" stroke="#3E7B5E" strokeWidth="3" />
          <rect x="34" y="58" width="52" height="24" rx="12" fill="#FBF9F5" opacity="0.65" />
          <circle cx="36" cy="34" r="8" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="2" />
          <circle cx="56" cy="26" r="5" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="2" />
          <circle cx="82" cy="34" r="6.5" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="2" />
        </>
      );
    case 'parrot':
      return (
        <>
          <path d="M44 96 C40 64 46 32 68 28 C82 26 88 38 82 52 C78 66 80 84 68 96 Z" fill="#3E7B5E" />
          <path d="M78 36 C92 36 94 48 82 52 Z" fill="#C86D3B" />
          <circle cx="68" cy="40" r="4" fill="#FBF9F5" />
          <circle cx="69" cy="40" r="2" fill="#2B241D" />
          <path d="M52 58 C64 56 72 68 62 84 C52 78 48 68 52 58 Z" fill="#D9A74A" />
        </>
      );
    case 'glasses':
      return (
        <>
          <circle cx="38" cy="64" r="18" fill="#DDE7F0" stroke="#2B241D" strokeWidth="4.5" />
          <circle cx="82" cy="64" r="18" fill="#DDE7F0" stroke="#2B241D" strokeWidth="4.5" />
          <path d="M56 64 C58 58 62 58 64 64" stroke="#2B241D" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M20 60 L14 54 M100 60 L106 54" stroke="#2B241D" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'balloon':
      return (
        <>
          <ellipse cx="60" cy="48" rx="28" ry="32" fill="#C86D3B" />
          <ellipse cx="49" cy="38" rx="6" ry="10" fill="#E3976C" opacity="0.6" />
          <path d="M56 80 L64 80 L60 86 Z" fill="#A65429" />
          <path d="M60 86 C54 96 66 102 58 110" stroke="#6E6256" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'pen':
      return (
        <>
          <path d="M32 88 L42 66 L82 26 L94 38 L54 78 Z" fill="#2F5D8C" />
          <path d="M32 88 L42 66 L54 78 Z" fill="#EFE9DC" stroke="#2B241D" strokeWidth="2" />
          <circle cx="33" cy="87" r="3" fill="#2B241D" />
          <path d="M74 34 L86 46" stroke="#D9A74A" strokeWidth="4" />
        </>
      );
    case 'cow':
      return (
        <>
          <ellipse cx="32" cy="44" rx="10" ry="6" fill="#EFE9DC" stroke="#2B241D" strokeWidth="2.5" />
          <ellipse cx="88" cy="44" rx="10" ry="6" fill="#EFE9DC" stroke="#2B241D" strokeWidth="2.5" />
          <rect x="34" y="34" width="52" height="54" rx="20" fill="#FBF9F5" stroke="#2B241D" strokeWidth="3" />
          <circle cx="44" cy="48" r="9" fill="#2B241D" opacity="0.85" />
          <ellipse cx="60" cy="76" rx="22" ry="14" fill="#E9C8B6" />
          <circle cx="48" cy="54" r="3.5" fill="#2B241D" />
          <circle cx="72" cy="54" r="3.5" fill="#2B241D" />
          <circle cx="52" cy="76" r="2.5" fill="#6E6256" />
          <circle cx="68" cy="76" r="2.5" fill="#6E6256" />
        </>
      );
    case 'cup':
      return (
        <>
          <path d="M84 52 C98 52 98 74 84 74" stroke="#C86D3B" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M30 46 L86 46 L80 86 C78 92 72 94 58 94 C44 94 38 92 36 86 Z" fill="#EFE9DC" stroke="#C86D3B" strokeWidth="3.5" />
          <path d="M46 32 C44 26 50 22 48 16 M62 32 C60 26 66 22 64 16" stroke="#6E6256" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'flower':
      return (
        <>
          <line x1="60" y1="64" x2="60" y2="102" stroke="#3E7B5E" strokeWidth="5" strokeLinecap="round" />
          <path d="M60 88 C74 80 82 84 76 92 C70 96 62 94 60 88 Z" fill="#3E7B5E" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 60 + Math.cos(rad) * 20;
            const cy = 48 + Math.sin(rad) * 20;
            return <circle key={deg} cx={cx} cy={cy} r="13" fill="#C86D3B" />;
          })}
          <circle cx="60" cy="48" r="13" fill="#E3B352" />
        </>
      );
    case 'peacock':
      return (
        <>
          {[-48, -24, 0, 24, 48].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const x = 60 + Math.cos(rad) * 34;
            const y = 70 + Math.sin(rad) * 34;
            return (
              <g key={deg}>
                <line x1="60" y1="74" x2={x} y2={y} stroke="#3E7B5E" strokeWidth="6" strokeLinecap="round" />
                <circle cx={x} cy={y} r="7" fill="#2F5D8C" />
                <circle cx={x} cy={y} r="3" fill="#D9A74A" />
              </g>
            );
          })}
          <ellipse cx="60" cy="78" rx="14" ry="18" fill="#2F5D8C" />
          <circle cx="60" cy="56" r="9" fill="#2F5D8C" />
          <path d="M60 58 L67 61 L60 64 Z" fill="#D9A74A" />
        </>
      );
    case 'dog':
      return (
        <>
          <ellipse cx="32" cy="58" rx="10" ry="20" fill="#8C5A2B" />
          <ellipse cx="88" cy="58" rx="10" ry="20" fill="#8C5A2B" />
          <circle cx="60" cy="60" r="28" fill="#D5A15E" />
          <ellipse cx="60" cy="72" rx="14" ry="10" fill="#EFE9DC" />
          <circle cx="49" cy="54" r="3.5" fill="#2B241D" />
          <circle cx="71" cy="54" r="3.5" fill="#2B241D" />
          <ellipse cx="60" cy="68" rx="5.5" ry="4" fill="#2B241D" />
        </>
      );
    case 'banana':
      return (
        <>
          <path d="M26 78 C46 96 86 84 94 42 C96 34 88 28 84 34 C76 62 52 72 32 68 C24 66 20 74 26 78 Z" fill="#E3B352" stroke="#B68632" strokeWidth="3" />
          <path d="M88 30 L94 22" stroke="#5A4230" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'milk':
      return (
        <>
          <path d="M40 36 L80 36 L80 94 L40 94 Z" fill="#FBF9F5" stroke="#2F5D8C" strokeWidth="3.5" />
          <path d="M40 36 L50 22 L70 22 L80 36 Z" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="3.5" strokeLinejoin="round" />
          <rect x="44" y="54" width="32" height="22" fill="#2F5D8C" opacity="0.2" />
        </>
      );
    case 'cake':
      return (
        <>
          <rect x="26" y="54" width="68" height="38" rx="6" fill="#E3B97D" stroke="#C86D3B" strokeWidth="3" />
          <path d="M26 60 C34 68 42 68 50 60 C58 68 66 68 74 60 C82 68 88 68 94 60 L94 54 L26 54 Z" fill="#FBF9F5" />
          <rect x="56" y="32" width="8" height="22" rx="2" fill="#2F5D8C" />
          <path d="M60 18 C66 24 64 32 60 32 C56 32 54 24 60 18 Z" fill="#D9A74A" />
        </>
      );
    case 'car':
      return (
        <>
          <path d="M20 72 L24 52 L42 36 L76 36 L94 52 L100 72 Z" fill="#C86D3B" />
          <rect x="44" y="42" width="28" height="14" rx="3" fill="#DDE7F0" />
          <circle cx="38" cy="78" r="12" fill="#2B241D" />
          <circle cx="38" cy="78" r="5" fill="#EFE9DC" />
          <circle cx="82" cy="78" r="12" fill="#2B241D" />
          <circle cx="82" cy="78" r="5" fill="#EFE9DC" />
        </>
      );
    case 'rain':
      return (
        <>
          <path d="M60 92 L60 40" stroke="#2F5D8C" strokeWidth="6" strokeLinecap="round" />
          <path d="M60 42 C48 28 32 34 28 48" stroke="#2F5D8C" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M60 42 C72 28 88 34 92 48" stroke="#2F5D8C" strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="60" cy="94" rx="34" ry="8" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="2.5" />
        </>
      );
    case 'ant':
      return (
        <>
          <circle cx="36" cy="64" r="11" fill="#6D482A" />
          <circle cx="60" cy="64" r="10" fill="#8C5A2B" />
          <ellipse cx="86" cy="64" rx="15" ry="12" fill="#6D482A" />
          <circle cx="32" cy="61" r="2.5" fill="#FBF9F5" />
          <path d="M28 54 L20 44 M34 52 L30 42" stroke="#6D482A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M52 72 L46 86 M60 74 L60 88 M68 72 L74 86" stroke="#6D482A" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'bear':
      return (
        <>
          <circle cx="34" cy="36" r="12" fill="#8C5A2B" />
          <circle cx="86" cy="36" r="12" fill="#8C5A2B" />
          <circle cx="34" cy="36" r="6" fill="#D5A15E" />
          <circle cx="86" cy="36" r="6" fill="#D5A15E" />
          <circle cx="60" cy="62" r="32" fill="#9A6B45" />
          <ellipse cx="60" cy="72" rx="16" ry="12" fill="#E3B97D" />
          <circle cx="48" cy="56" r="3.5" fill="#2B241D" />
          <circle cx="72" cy="56" r="3.5" fill="#2B241D" />
          <ellipse cx="60" cy="68" rx="6" ry="4" fill="#2B241D" />
        </>
      );
    case 'bird':
      return (
        <>
          <ellipse cx="56" cy="66" rx="28" ry="20" fill="#C86D3B" />
          <circle cx="78" cy="48" r="15" fill="#D98B5F" />
          <path d="M92 46 L104 50 L92 54 Z" fill="#D9A74A" />
          <circle cx="81" cy="45" r="3" fill="#2B241D" />
          <path d="M28 66 L16 56 L20 74 Z" fill="#8C5A2B" />
          <path d="M44 64 C54 58 66 64 68 72" stroke="#EFE9DC" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'boat':
      return (
        <>
          <path d="M58 22 L58 68" stroke="#6E6256" strokeWidth="4" strokeLinecap="round" />
          <path d="M60 24 L90 62 L60 62 Z" fill="#C86D3B" />
          <path d="M56 32 L32 62 L56 62 Z" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="2.5" />
          <path d="M20 68 L100 68 L88 88 L32 88 Z" fill="#2F5D8C" />
          <path d="M18 96 C32 90 46 100 60 94 C74 88 88 98 102 92" stroke="#78A2C6" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'egg':
      return (
        <>
          <path d="M60 22 C78 22 90 52 90 72 C90 90 76 98 60 98 C44 98 30 90 30 72 C30 52 42 22 60 22 Z" fill="#FBF9F5" stroke="#C9BDAA" strokeWidth="3.5" />
          <ellipse cx="48" cy="52" rx="6" ry="12" fill="#EFE9DC" />
        </>
      );
    case 'frog':
      return (
        <>
          <circle cx="40" cy="42" r="12" fill="#3E7B5E" />
          <circle cx="80" cy="42" r="12" fill="#3E7B5E" />
          <circle cx="40" cy="41" r="5" fill="#FBF9F5" />
          <circle cx="80" cy="41" r="5" fill="#FBF9F5" />
          <circle cx="40" cy="41" r="2.5" fill="#2B241D" />
          <circle cx="80" cy="41" r="2.5" fill="#2B241D" />
          <ellipse cx="60" cy="68" rx="34" ry="24" fill="#4B8B6C" />
          <path d="M42 74 C52 84 68 84 78 74" stroke="#EFE9DC" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case 'hat':
      return (
        <>
          <ellipse cx="60" cy="78" rx="44" ry="11" fill="#D9A74A" />
          <path d="M32 76 C32 42 42 32 60 32 C78 32 88 42 88 76 Z" fill="#E3B97D" />
          <rect x="33" y="64" width="54" height="10" rx="3" fill="#C86D3B" />
        </>
      );
    case 'key':
      return (
        <>
          <circle cx="38" cy="60" r="18" fill="none" stroke="#D9A74A" strokeWidth="8" />
          <line x1="56" y1="60" x2="98" y2="60" stroke="#D9A74A" strokeWidth="8" strokeLinecap="round" />
          <line x1="80" y1="60" x2="80" y2="76" stroke="#D9A74A" strokeWidth="7" strokeLinecap="round" />
          <line x1="94" y1="60" x2="94" y2="74" stroke="#D9A74A" strokeWidth="7" strokeLinecap="round" />
        </>
      );
    case 'lock':
      return (
        <>
          <path d="M40 54 L40 38 A20 20 0 0 1 80 38 L80 54" fill="none" stroke="#6E6256" strokeWidth="8" strokeLinecap="round" />
          <rect x="28" y="52" width="64" height="44" rx="10" fill="#D9A74A" stroke="#B68632" strokeWidth="3" />
          <circle cx="60" cy="70" r="6" fill="#2B241D" />
          <rect x="57" y="72" width="6" height="12" rx="2" fill="#2B241D" />
        </>
      );
    case 'paper':
      return (
        <>
          <path d="M30 22 L76 22 L92 38 L92 98 L30 98 Z" fill="#FBF9F5" stroke="#2F5D8C" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M76 22 L76 38 L92 38" fill="#EFE9DC" stroke="#2F5D8C" strokeWidth="3" strokeLinejoin="round" />
          <line x1="42" y1="52" x2="80" y2="52" stroke="#C9BDAA" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="42" y1="66" x2="80" y2="66" stroke="#C9BDAA" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="42" y1="80" x2="66" y2="80" stroke="#C9BDAA" strokeWidth="3.5" strokeLinecap="round" />
        </>
      );
    case 'pond':
      return (
        <>
          <ellipse cx="60" cy="72" rx="44" ry="22" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="4" />
          <ellipse cx="60" cy="74" rx="34" ry="14" fill="#78A2C6" opacity="0.55" />
          <circle cx="42" cy="68" r="8" fill="#3E7B5E" />
          <circle cx="76" cy="76" r="7" fill="#3E7B5E" />
          <circle cx="42" cy="66" r="3" fill="#C86D3B" />
        </>
      );
    case 'snake':
      return (
        <>
          <path d="M26 84 C26 66 48 66 56 76 C66 86 88 80 86 60 C84 42 54 44 50 32 C48 26 56 22 66 26" fill="none" stroke="#3E7B5E" strokeWidth="12" strokeLinecap="round" />
          <circle cx="68" cy="26" r="8" fill="#3E7B5E" />
          <circle cx="71" cy="24" r="2.2" fill="#FBF9F5" />
          <path d="M76 28 L84 26" stroke="#C86D3B" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'bee':
      return (
        <>
          <ellipse cx="52" cy="40" rx="14" ry="10" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="2" />
          <ellipse cx="70" cy="40" rx="14" ry="10" fill="#DDE7F0" stroke="#2F5D8C" strokeWidth="2" />
          <ellipse cx="60" cy="66" rx="28" ry="18" fill="#E3B352" />
          <path d="M48 49 L48 83 M62 48 L62 84 M75 51 L75 81" stroke="#2B241D" strokeWidth="6" />
          <circle cx="38" cy="62" r="3" fill="#2B241D" />
        </>
      );
    case 'horse':
      return (
        <>
          <path d="M36 92 L42 56 L58 32 L78 36 L88 54 L76 62 L64 56 L62 92 Z" fill="#9A6B45" />
          <path d="M56 32 L50 20 L62 28 Z" fill="#6D482A" />
          <path d="M40 58 C34 46 44 36 52 34" stroke="#5A4230" strokeWidth="7" strokeLinecap="round" />
          <circle cx="70" cy="44" r="3" fill="#2B241D" />
        </>
      );
    case 'shoe':
      return (
        <>
          <path d="M24 78 L96 78 C98 66 84 60 68 58 L54 40 L28 46 L24 78 Z" fill="#2F5D8C" />
          <rect x="22" y="76" width="76" height="10" rx="4" fill="#EFE9DC" stroke="#C9BDAA" strokeWidth="2.5" />
          <path d="M58 50 L66 56 M52 56 L60 62" stroke="#FBF9F5" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'spoon':
      return (
        <>
          <ellipse cx="42" cy="40" rx="16" ry="22" transform="rotate(-38 42 40)" fill="#C86D3B" />
          <line x1="52" y1="52" x2="94" y2="94" stroke="#9A6B45" strokeWidth="10" strokeLinecap="round" />
        </>
      );
    case 'clock':
      return (
        <>
          <circle cx="60" cy="60" r="36" fill="#FBF9F5" stroke="#C86D3B" strokeWidth="6" />
          <line x1="60" y1="60" x2="60" y2="38" stroke="#2B241D" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="60" y1="60" x2="78" y2="66" stroke="#2F5D8C" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="60" cy="60" r="4" fill="#C86D3B" />
        </>
      );
    case 'carrot':
      return (
        <>
          <path d="M48 34 L36 18 M54 34 L54 16 M60 34 L70 20" stroke="#3E7B5E" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 38 C50 32 68 34 74 44 L56 98 C53 102 47 100 45 94 Z" fill="#D9732B" />
          <line x1="48" y1="54" x2="60" y2="54" stroke="#B6541B" strokeWidth="3" strokeLinecap="round" />
          <line x1="48" y1="68" x2="58" y2="68" stroke="#B6541B" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <path
          d="M60 18 L72 44 L100 47 L79 66 L85 94 L60 80 L35 94 L41 66 L20 47 L48 44 Z"
          fill="#D9A74A"
          stroke="#B68632"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
  }
}
