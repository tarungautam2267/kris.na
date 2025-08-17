"use client";

import { useCallback, useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

const morphTime = 1.75;
const cooldownTime = 1.5;

const useMorphingText = (texts: string[]) => {
  const textIndexRef = useRef(0);
  const morphRef = useRef(0);
  const cooldownRef = useRef(0); // Start with 0 instead of cooldownTime
  const timeRef = useRef(new Date());
  const isFirstRenderRef = useRef(true);

  const text1Ref = useRef<HTMLSpanElement>(null);
  const text2Ref = useRef<HTMLSpanElement>(null);

  const setStyles = useCallback(
    (fraction: number) => {
      const [current1, current2] = [text1Ref.current, text2Ref.current];
      if (!current1 || !current2) return;

      current2.style.filter = `blur(${Math.min(8 / fraction - 8, 100)}px)`;
      current2.style.opacity = `${Math.pow(fraction, 0.4) * 100}%`;

      const invertedFraction = 1 - fraction;
      current1.style.filter = `blur(${Math.min(
        8 / invertedFraction - 8,
        100,
      )}px)`;
      current1.style.opacity = `${Math.pow(invertedFraction, 0.4) * 100}%`;

      const currentText = texts[textIndexRef.current % texts.length];
      const nextText = texts[(textIndexRef.current + 1) % texts.length];

      // Split by period and create multiline display
      const formatMultiline = (text: string) => {
        return text.split(". ").join(".<br>");
      };

      current1.innerHTML = formatMultiline(currentText);
      current2.innerHTML = formatMultiline(nextText);
    },
    [texts],
  );

  const doMorph = useCallback(() => {
    morphRef.current -= cooldownRef.current;
    cooldownRef.current = 0;

    let fraction = morphRef.current / morphTime;

    if (fraction > 1) {
      cooldownRef.current = cooldownTime;
      fraction = 1;
    }

    setStyles(fraction);

    if (fraction === 1) {
      textIndexRef.current++;
    }
  }, [setStyles]);

  const doCooldown = useCallback(() => {
    morphRef.current = 0;
    const [current1, current2] = [text1Ref.current, text2Ref.current];
    if (current1 && current2) {
      // For the first render, start with the first text visible but blurred
      if (isFirstRenderRef.current) {
        current1.style.filter = "blur(8px)";
        current1.style.opacity = "100%";
        current2.style.filter = "blur(8px)";
        current2.style.opacity = "0%";

        // Set the first text content
        const firstText = texts[0];
        const formatMultiline = (text: string) => {
          return text.split(". ").join(".<br>");
        };
        current1.innerHTML = formatMultiline(firstText);

        isFirstRenderRef.current = false;
      } else {
        current2.style.filter = "none";
        current2.style.opacity = "100%";
        current1.style.filter = "none";
        current1.style.opacity = "0%";
      }
    }
  }, [texts]);

  useEffect(() => {
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const newTime = new Date();
      const dt = (newTime.getTime() - timeRef.current.getTime()) / 1000;
      timeRef.current = newTime;

      cooldownRef.current -= dt;

      if (cooldownRef.current <= 0) doMorph();
      else doCooldown();
    };

    animate();
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [doMorph, doCooldown]);

  return { text1Ref, text2Ref };
};

interface MorphingTextProps {
  className?: string;
  texts: string[];
}

const Texts: React.FC<Pick<MorphingTextProps, "texts">> = ({ texts }) => {
  const { text1Ref, text2Ref } = useMorphingText(texts);
  return (
    <>
      <span
        className="absolute inset-x-0 top-0 inline-block w-full"
        ref={text1Ref}
      />
      <span
        className="absolute inset-x-0 top-0 inline-block w-full"
        ref={text2Ref}
      />
    </>
  );
};

const SvgFilters: React.FC = () => (
  <svg
    id="filters"
    className="fixed h-0 w-0"
    preserveAspectRatio="xMidYMid slice"
  >
    <defs>
      <filter id="threshold">
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="1 0 0 0 0
                  0 1 0 0 0
                  0 0 1 0 0
                  0 0 0 255 -140"
        />
      </filter>
    </defs>
  </svg>
);

export const MorphingText: React.FC<MorphingTextProps> = ({
  texts,
  className,
}) => (
  <div
    className={cn(
      "relative h-32 w-full max-w-screen-md text-left font-sans text-[40pt] font-bold leading-relaxed [filter:url(#threshold)_blur(0.6px)] md:h-24 lg:text-[2.5rem]",
      className,
    )}
  >
    <Texts texts={texts} />
    <SvgFilters />
  </div>
);
