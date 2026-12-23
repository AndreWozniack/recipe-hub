import { ImgHTMLAttributes, useEffect, useRef, useState } from "react";
import { isStoredImage, loadStoredImage } from "@/lib/recipeImages";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  src: string;
  onError?: () => void;
};

/** <img> que também entende fotos guardadas no banco. Some se não carregar. */
export function RecipeImage({ src, onError, loading, ...props }: Props) {
  const stored = isStoredImage(src);
  const placeholder = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(
    loading !== "lazy" || typeof IntersectionObserver === "undefined",
  );
  const [loaded, setLoaded] = useState<{ src: string; data?: string }>();
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    if (!stored || visible || !placeholder.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setVisible(true), {
      rootMargin: "200px",
    });
    observer.observe(placeholder.current);
    return () => observer.disconnect();
  }, [stored, visible]);

  useEffect(() => {
    if (!stored || !visible) return;
    let active = true;
    void loadStoredImage(src).then((data) => {
      if (!active) return;
      setLoaded({ src, data });
      if (!data) onError?.();
    });
    return () => {
      active = false;
    };
    // onError muda a cada render de quem chama; só a foto importa aqui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, stored, visible]);

  const shown = !stored ? src : loaded?.src === src ? loaded.data : undefined;

  if (failed === src) return null;
  if (!shown) return <span ref={placeholder} aria-hidden className={props.className} />;

  return (
    <img
      {...props}
      src={shown}
      loading={loading}
      onError={() => {
        setFailed(src);
        onError?.();
      }}
    />
  );
}
