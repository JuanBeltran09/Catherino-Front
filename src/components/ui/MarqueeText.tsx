import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
} from 'react';

interface MarqueeTextProps {
  text: string;
  as?: ElementType;
  className?: string;
}

/**
 * Muestra un texto en una sola línea. Si desborda el ancho de su contenedor,
 * lo desliza suavemente de un extremo al otro dentro de la misma card
 * (pausando al pasar el cursor y respetando prefers-reduced-motion).
 */
export const MarqueeText = ({
  text,
  as: Component = 'span',
  className = '',
}: MarqueeTextProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    const content = textRef.current;
    if (!container || !content) return;

    const measure = () => {
      const diff = Math.ceil(content.scrollWidth - container.clientWidth);
      setOverflowPx(diff > 4 ? diff + 12 : 0);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(content);

    return () => observer.disconnect();
  }, [text]);

  const shouldSlide = overflowPx > 0;
  const durationSec = Math.max(5.5, Math.min(20, overflowPx / 26 + 3));

  return (
    <Component
      className={`block min-w-0 ${className}`}
      title={text}
    >
      <div
        ref={containerRef}
        className={`relative overflow-hidden whitespace-nowrap ${
          shouldSlide ? 'marquee-container-fade' : ''
        }`}
      >
        <span
          ref={textRef}
          className={`inline-block whitespace-nowrap ${
            shouldSlide ? 'marquee-slide-active' : ''
          }`}
          style={
            shouldSlide
              ? ({
                  '--marquee-offset': `-${overflowPx}px`,
                  '--marquee-duration': `${durationSec.toFixed(1)}s`,
                } as CSSProperties)
              : undefined
          }
        >
          {text}
        </span>
      </div>
    </Component>
  );
};

export default MarqueeText;
