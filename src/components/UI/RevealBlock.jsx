import { useEffect, useRef, useState } from "react";

/**
 * Contenedor con revelación progresiva suave al entrar en el viewport.
 * Respeta prefers-reduced-motion.
 */
export const RevealBlock = ({ children, className = "", delay = 0, style }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || !("IntersectionObserver" in window);
  });

  useEffect(() => {
    if (visible || !ref.current || typeof IntersectionObserver === "undefined") return;
    const node = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`ui-reveal${visible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
      style={{ ...(delay ? { transitionDelay: `${delay}ms` } : undefined), ...style }}
    >
      {children}
    </div>
  );
};
