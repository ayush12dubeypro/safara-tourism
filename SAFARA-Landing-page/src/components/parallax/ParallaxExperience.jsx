import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { Play, Pause, SkipForward, Hand } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
}

const TOTAL_FRAMES = 563;
const MOBILE_BREAKPOINT = 768;
const MAX_CACHE_DESKTOP = 60;
const MAX_CACHE_MOBILE = 30;

export default function ParallaxExperience() {
  const triggerRef = useRef(null);
  const pinRef = useRef(null);
  const canvasRef = useRef(null);

  const [mode, setMode] = useState("idle");
  const [firstFrameLoaded, setFirstFrameLoaded] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);

  const currentFrameRef = useRef(0);
  const lastRenderedFrameRef = useRef(-1);
  const frameCache = useRef(new Map());
  const frameStatus = useRef(new Map());
  const playhead = useRef({ frame: 0 });

  const sequenceTween = useRef(null);
  const autoPlayTween = useRef(null);

  const isMobile = useRef(false);
  const prefersReducedMotion = useRef(false);

  useEffect(() => {
    isMobile.current = window.innerWidth <= MOBILE_BREAKPOINT;
    prefersReducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const connection = navigator.connection;
    if (connection?.saveData || connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g") {
      isMobile.current = true;
    }
  }, []);

  const getFrameUrl = (index) => {
    const folder = isMobile.current ? "mobile" : "desktop";
    const paddedIndex = String(index + 1).padStart(4, "0");
    return `/parallax/${folder}/frame_${paddedIndex}.webp`;
  };

  function manageCache(currentIndex) {
    const maxCache = isMobile.current ? MAX_CACHE_MOBILE : MAX_CACHE_DESKTOP;
    if (frameCache.current.size > maxCache) {
      for (const [index, img] of frameCache.current.entries()) {
        if (Math.abs(index - currentIndex) > maxCache / 2) {
          frameCache.current.delete(index);
          frameStatus.current.delete(index);
          if (img.close) {
            img.close();
          }
        }
      }
    }
  }

  function renderFrame(index) {
    if (index === lastRenderedFrameRef.current && frameCache.current.has(index)) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let imgToDraw = frameCache.current.get(index);
    if (!imgToDraw) {
      let closest = -1;
      let minDiff = Infinity;
      for (const [cachedIdx, img] of frameCache.current.entries()) {
        const diff = Math.abs(cachedIdx - index);
        if (diff < minDiff) {
          minDiff = diff;
          closest = cachedIdx;
        }
      }
      if (closest !== -1) {
        imgToDraw = frameCache.current.get(closest);
      }
    }

    if (!imgToDraw) return; 

    const canvasW = canvas.width;
    const canvasH = canvas.height;
    
    const imgW = imgToDraw.width;
    const imgH = imgToDraw.height;
    const scale = Math.max(canvasW / imgW, canvasH / imgH);
    const width = imgW * scale;
    const height = imgH * scale;
    const x = (canvasW - width) / 2;
    const y = (canvasH - height) / 2;

    ctx.fillStyle = "#0d0d0d";
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.drawImage(imgToDraw, x, y, width, height);

    lastRenderedFrameRef.current = imgToDraw === frameCache.current.get(index) ? index : lastRenderedFrameRef.current;

    if (mode !== "skipped") {
      setProgressPercent(index / (TOTAL_FRAMES - 1));
    }
  }

  async function loadFrame(index) {
    if (index < 0 || index >= TOTAL_FRAMES) return;
    if (frameCache.current.has(index) || frameStatus.current.get(index) === "loading") return;

    frameStatus.current.set(index, "loading");
    
    try {
      const url = getFrameUrl(index);
      const res = await fetch(url);
      const blob = await res.blob();
      
      let img;
      if (typeof window.createImageBitmap === "function") {
        img = await createImageBitmap(blob);
      } else {
        const imageElement = new Image();
        const p = new Promise((resolve, reject) => {
          imageElement.onload = resolve;
          imageElement.onerror = reject;
        });
        imageElement.src = URL.createObjectURL(blob);
        await p;
        await imageElement.decode();
        img = imageElement;
      }
      
      frameCache.current.set(index, img);
      frameStatus.current.set(index, "loaded");

      if (index === 0) setFirstFrameLoaded(true);

      if (index === currentFrameRef.current) {
        renderFrame(index);
      }
      manageCache(currentFrameRef.current);
    } catch (e) {
      frameStatus.current.set(index, "error");
    }
  }

  function preloadFrames(currentIndex, direction) {
    if (prefersReducedMotion.current) return;
    const forward = direction === 1 ? 20 : 12;
    const backward = direction === -1 ? 12 : 6;
    for (let i = 1; i <= forward; i++) loadFrame(currentIndex + i);
    for (let i = 1; i <= backward; i++) loadFrame(currentIndex - i);
  }

  useEffect(() => {
    if (!firstFrameLoaded || mode === "skipped" || prefersReducedMotion.current) return;
    const idleCallback = window.requestIdleCallback || ((cb) => setTimeout(cb, 50));
    let idleId;
    const idleLoad = () => {
      const start = currentFrameRef.current;
      let loadedOne = false;
      for (let i = 1; i < 30; i++) {
        const idx = start + i;
        if (idx < TOTAL_FRAMES && !frameStatus.current.has(idx)) {
          loadFrame(idx);
          loadedOne = true;
          break;
        }
      }
      if (loadedOne) idleId = idleCallback(idleLoad);
    };
    idleId = idleCallback(idleLoad);
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idleId);
      else clearTimeout(idleId);
    };
  }, [firstFrameLoaded, mode]);

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    const container = pinRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    lastRenderedFrameRef.current = -1; // Force redraw
    renderFrame(currentFrameRef.current);
  };

  useLayoutEffect(() => {
    if (!triggerRef.current || !pinRef.current || !canvasRef.current) return;
    
    const context = gsap.context(() => {
      loadFrame(0).then(() => {
        for (let i = 1; i <= 5; i++) loadFrame(i);
        resizeCanvas();
        ScrollTrigger.refresh();
      });

      window.addEventListener("resize", () => {
        resizeCanvas();
        ScrollTrigger.refresh();
      });

      sequenceTween.current = gsap.to(playhead.current, {
        frame: TOTAL_FRAMES - 1,
        ease: "none",
        snap: prefersReducedMotion.current ? { frame: 1 / 4 } : { frame: 1 },
        onUpdate: () => {
          const nextFrame = Math.round(playhead.current.frame);
          
          if (nextFrame !== currentFrameRef.current) {
            const direction = nextFrame > currentFrameRef.current ? 1 : -1;
            preloadFrames(nextFrame, direction);
            currentFrameRef.current = nextFrame;
          }
          
          renderFrame(nextFrame);
        },
        scrollTrigger: {
          trigger: triggerRef.current,
          start: "top top",
          end: () => `+=${window.innerHeight * 5}`,
          pin: pinRef.current,
          pinSpacing: true,
          scrub: 0.35,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
    }, triggerRef);

    return () => {
      context.revert();
    };
  }, []);

  const startAutoPlay = () => {
    if (prefersReducedMotion.current) return;
    setMode("autoplay");

    const trigger = sequenceTween.current?.scrollTrigger;
    if (!trigger) return;

    const start = trigger.start;
    const end = trigger.end;
    
    const currentProgress = trigger.progress;
    const remainingProgress = 1 - currentProgress;
    const remainingDuration = 25 * remainingProgress;

    autoPlayTween.current = gsap.to(window, {
      scrollTo: {
        y: end,
        autoKill: true,
      },
      duration: remainingDuration,
      ease: "none",
      onComplete: () => {
        setMode("completed");
      },
      onInterrupt: () => {
        if (mode === "autoplay") {
          setMode("paused");
        }
      }
    });
  };

  const pauseAutoPlay = () => {
    if (mode === "autoplay") {
      setMode("paused");
      autoPlayTween.current?.kill();
    }
  };

  const handleSkip = () => {
    setMode("skipped");
    autoPlayTween.current?.kill();

    const trigger = sequenceTween.current?.scrollTrigger;
    const mainContent = document.getElementById("main-content");
    
    if (trigger && mainContent) {
      window.scrollTo({
        top: trigger.end + 1,
        behavior: prefersReducedMotion.current ? "auto" : "smooth",
      });
    }
  };

  useEffect(() => {
    const handleManualInteraction = () => {
      if (mode === "autoplay") {
        pauseAutoPlay();
        setMode("manual");
      }
    };
    window.addEventListener("wheel", handleManualInteraction, { passive: true });
    window.addEventListener("touchstart", handleManualInteraction, { passive: true });
    window.addEventListener("keydown", (e) => {
      if (["ArrowDown", "ArrowUp", "Space", "PageDown", "PageUp"].includes(e.code)) {
        handleManualInteraction();
      }
    });

    return () => {
      window.removeEventListener("wheel", handleManualInteraction);
      window.removeEventListener("touchstart", handleManualInteraction);
    };
  }, [mode]);

  const isPlaying = mode === "autoplay";

  return (
    <section ref={triggerRef} className="parallax-section">
      <div ref={pinRef} className="parallax-pin">
        {!firstFrameLoaded && mode !== "skipped" && (
          <div className="parallax-loading">
            <div className="parallax-spinner" />
            <p>LOADING EXPERIENCE</p>
          </div>
        )}
        <canvas 
          ref={canvasRef} 
          className="parallax-canvas"
          aria-label="Scroll-controlled visual experience"
        />
        
        {mode !== "skipped" && (
          <div className="parallax-controls">
            <div className="parallax-controls-inner">
              {isPlaying ? (
                <button onClick={pauseAutoPlay} className="parallax-btn" aria-label="Pause Auto Scroll">
                  <Pause size={16} /> <span className="sr-only">Pause</span>
                </button>
              ) : (
                <button onClick={startAutoPlay} className="parallax-btn" aria-label={mode === "idle" ? "Auto Scroll" : "Resume"}>
                  <Play size={16} /> <span>{mode === "idle" ? "Auto Scroll" : "Resume"}</span>
                </button>
              )}

              <div className="parallax-divider" />

              <div className="parallax-btn" style={{ cursor: 'default' }}>
                <Hand size={16} /> <span>Scroll Manually</span>
              </div>

              {mode !== "idle" && (
                <>
                  <div className="parallax-divider" />
                  <button onClick={handleSkip} className="parallax-btn" aria-label="Skip">
                    <SkipForward size={16} /> <span>Skip</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        
        {mode !== "skipped" && (
          <div className="parallax-progress-bar">
            <div 
              className="parallax-progress-fill"
              style={{ width: `${progressPercent * 100}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
