import { useEffect, useState, type RefObject } from "react";

/**
 * 이 앱이 다른 사이트(예: 티스토리 글)의 <iframe> 안에서 열렸는지 확인합니다.
 * cross-origin 이면 window.top 접근이 막힐 수 있으므로 try/catch 로 감쌉니다.
 */
export function isInIframe(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/** 부모 페이지(티스토리)로 보내는 높이 메시지의 type 값 */
export const EMBED_HEIGHT_MESSAGE = "rimin-timetable:height";

/**
 * iframe 안일 때:
 *  1) <html> 에 `is-embedded` 클래스를 붙여 바깥 여백을 줄이고,
 *  2) 내용 높이가 바뀔 때마다 부모 페이지에 postMessage 로 높이를 알려줍니다.
 *     (부모 페이지에 작은 스크립트를 넣으면 iframe 높이가 자동으로 맞춰져
 *      이중 스크롤이 생기지 않습니다.)
 */
export function useEmbedMode(target: RefObject<HTMLElement | null>): boolean {
  const [embedded, setEmbedded] = useState(false);

  useEffect(() => {
    if (!isInIframe()) return;
    setEmbedded(true);
    const root = document.documentElement;
    root.classList.add("is-embedded");

    const el = target.current;
    if (!el) return;

    let last = 0;
    let frame = 0;
    const post = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const height = Math.ceil(el.getBoundingClientRect().height);
        if (height === last) return;
        last = height;
        try {
          window.parent.postMessage({ type: EMBED_HEIGHT_MESSAGE, height }, "*");
        } catch {
          /* 부모에 메시지를 못 보내도 앱은 계속 동작 */
        }
      });
    };

    post();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(post) : null;
    ro?.observe(el);
    window.addEventListener("load", post);

    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener("load", post);
      root.classList.remove("is-embedded");
    };
  }, [target]);

  return embedded;
}
