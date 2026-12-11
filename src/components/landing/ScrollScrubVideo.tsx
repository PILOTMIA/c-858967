import { useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion, type MotionValue } from "motion/react";
import { LoaderCircle } from "lucide-react";
import { HeroAssemblyCanvas } from "./HeroAssemblyCanvas";
import { useDesktopMotion } from "./useDesktopMotion";
import {
  LANDING_CLIPS, scrubTime, shouldLoadScrollVideo, validLandingClip, videoBudget,
  type LandingClipId, type MediaConnection,
} from "@/lib/landing/scrollMedia";

type Props = {
  clipId: LandingClipId;
  progress: MotionValue<number>;
  sectionRef: RefObject<HTMLElement>;
  panelRef: RefObject<HTMLElement>;
  hero?: boolean;
};

/** Decorative only: no market reads, autoplay, audio or unbounded frame cache. */
export default function ScrollScrubVideo({ clipId, progress, sectionRef, panelRef, hero = false }: Props) {
  const desktop = useDesktopMotion(768);
  const reduced = useReducedMotion();
  const [allowed, setAllowed] = useState(false);
  const [near, setNear] = useState(hero);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "fallback">("idle");
  const videoRef = useRef<HTMLVideoElement>(null);
  const clip = LANDING_CLIPS[clipId];

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: MediaConnection }).connection;
    const update = () => setAllowed(shouldLoadScrollVideo(desktop, Boolean(reduced), connection));
    update();
    connection?.addEventListener?.("change", update);
    return () => connection?.removeEventListener?.("change", update);
  }, [desktop, reduced]);

  useEffect(() => {
    if (hero || !allowed) return;
    const section = sectionRef.current;
    if (!section) return;
    let inRange = false;
    const loadIfNear = () => {
      // Lower clips cannot contribute to initial page weight, even on tall displays.
      if (inRange && window.scrollY > 0) setNear(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inRange = entry.isIntersecting;
      loadIfNear();
    }, { rootMargin: "250px 0px" });
    observer.observe(section);
    window.addEventListener("scroll", loadIfNear, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", loadIfNear);
    };
  }, [allowed, hero, sectionRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !allowed || !near || !validLandingClip(clip, clipId)) return;
    const abort = new AbortController();
    let objectUrl: string | undefined;
    let frame = 0;
    let seekTimeout: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    let decoded = false;
    let firstFrame = false;
    setStatus("loading");
    const fail = () => {
      if (disposed) return;
      decoded = false;
      setStatus("fallback");
      abort.abort();
      video.removeAttribute("src");
      video.load();
    };
    const loadTimeout = setTimeout(fail, 8000);
    const seek = () => {
      frame = 0;
      if (disposed || !decoded || video.seeking || !Number.isFinite(video.duration)) return;
      const target = scrubTime(progress.get(), video.duration);
      if (Math.abs(video.currentTime - target) < 1 / 30) return;
      try {
        video.currentTime = target;
        clearTimeout(seekTimeout);
        seekTimeout = setTimeout(fail, 2000);
      } catch { fail(); }
    };
    const queueSeek = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(seek);
    };
    const showFrame = () => {
      if (disposed || firstFrame || !decoded) return;
      firstFrame = true;
      clearTimeout(loadTimeout);
      setStatus("ready");
    };
    const loaded = () => {
      decoded = true;
      // Keep the canvas visible until a real decoded frame is presented.
      if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(showFrame);
      else requestAnimationFrame(showFrame);
      queueSeek();
    };
    const seeked = () => {
      clearTimeout(seekTimeout);
      queueSeek(); // Coalesce scroll updates arriving during the previous decode.
    };
    video.addEventListener("loadeddata", loaded);
    video.addEventListener("seeked", seeked);
    video.addEventListener("error", fail);
    document.addEventListener("visibilitychange", queueSeek);
    const unsubscribe = progress.on("change", queueSeek);

    const load = async () => {
      try {
        const response = await fetch(clip.url, { signal: abort.signal, cache: "force-cache" });
        const cap = videoBudget(clipId);
        if (!response.ok || Number(response.headers.get("content-length")) > cap || !response.body) throw new Error("Media unavailable");
        const reader = response.body.getReader();
        const chunks: ArrayBuffer[] = [];
        let bytes = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > cap) { await reader.cancel(); throw new Error("Media exceeds budget"); }
          chunks.push(new Uint8Array(value).buffer);
        }
        if (disposed || abort.signal.aborted) return;
        objectUrl = URL.createObjectURL(new Blob(chunks, { type: response.headers.get("content-type") ?? "video/mp4" }));
        video.src = objectUrl;
        video.load();
      } catch { if (!disposed) fail(); }
    };
    void load();
    return () => {
      disposed = true;
      abort.abort();
      unsubscribe();
      clearTimeout(loadTimeout);
      clearTimeout(seekTimeout);
      cancelAnimationFrame(frame);
      video.removeEventListener("loadeddata", loaded);
      video.removeEventListener("seeked", seeked);
      video.removeEventListener("error", fail);
      document.removeEventListener("visibilitychange", queueSeek);
      video.removeAttribute("src");
      video.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [allowed, near, clip, clipId, progress]);

  const ready = allowed && status === "ready";
  return <div className={`landing-scroll-media ${hero ? "landing-scroll-media-hero" : ""}`}>
    <div className={`landing-media-fallback ${ready ? "landing-media-fallback-hidden" : ""}`}>
      <HeroAssemblyCanvas progress={progress} panelRef={panelRef} className="landing-hero-canvas" />
    </div>
    <video ref={videoRef} className={`landing-scrub-video ${ready ? "landing-scrub-video-ready" : ""}`} muted playsInline preload="none" disablePictureInPicture tabIndex={-1} aria-hidden="true" />
    <div className="landing-video-shade" aria-hidden="true" />
    {allowed && status === "loading" && <span className="landing-media-loading" role="status" aria-label="Loading video"><LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" /></span>}
  </div>;
}