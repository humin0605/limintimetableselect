import { useEffect, useRef, useState } from "react";
import logo from "@/assets/rimin-logo.jpg.asset.json";

/**
 * 로고 이미지 주소 후보 (앞에서부터 차례로 시도)
 *  1) public/rimin-logo.jpg  ← 이 파일을 저장소에 올려두면 Vercel 에서도 확실하게 보입니다.
 *  2) Lovable 에 올라가 있는 원본 이미지
 * 둘 다 실패하면 깨진 이미지 아이콘 대신 로고를 숨깁니다.
 */
const SOURCES = ["/rimin-logo.jpg", `https://limintimetableselect.lovable.app${logo.url}`];

interface Props {
  size?: number;
  className?: string;
}

export function RiminMark({ size = 28, className = "" }: Props) {
  const [index, setIndex] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);

  // 서버 렌더링 직후, React 가 붙기 전에 이미 로딩이 실패한 경우도 처리
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setIndex((i) => i + 1);
  }, [index]);

  if (index >= SOURCES.length) return null;

  return (
    <img
      ref={imgRef}
      src={SOURCES[index]}
      alt="리민 로고"
      width={size}
      height={size}
      onError={() => setIndex((i) => i + 1)}
      className={`inline-block shrink-0 object-contain align-middle ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
