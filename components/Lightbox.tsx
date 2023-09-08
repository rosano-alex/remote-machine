"use client";

import { useEffect, useCallback } from "react";

export default function Lightbox({
  title,
  images,
  index,
  onClose,
  onNavigate,
}: {
  title: string;
  images: string[];
  index: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) {
  const goPrev = useCallback(() => {
    onNavigate((index - 1 + images.length) % images.length);
  }, [index, images.length, onNavigate]);

  const goNext = useCallback(() => {
    onNavigate((index + 1) % images.length);
  }, [index, images.length, onNavigate]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    }
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, goPrev, goNext]);

  return (
    <div className="lightbox" onClick={onClose}>
      <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox-head">
          <span className="lightbox-title">{title}</span>
          <span className="lightbox-count mono">
            {index + 1} / {images.length}
          </span>
          <button className="lightbox-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="lightbox-stage">
          {images.length > 1 && (
            <button className="lightbox-nav lightbox-prev" onClick={goPrev} aria-label="Previous image">
              ‹
            </button>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="lightbox-img" src={images[index]} alt={`${title} screenshot ${index + 1}`} />
          {images.length > 1 && (
            <button className="lightbox-nav lightbox-next" onClick={goNext} aria-label="Next image">
              ›
            </button>
          )}
        </div>
        {images.length > 1 && (
          <div className="lightbox-thumbs">
            {images.map((src, i) => (
              <button
                key={src}
                className={`lightbox-thumb${i === index ? " active" : ""}`}
                onClick={() => onNavigate(i)}
                aria-label={`Go to image ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
