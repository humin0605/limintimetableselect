import logo from "@/assets/rimin-logo.jpg.asset.json";

interface Props {
  size?: number;
  className?: string;
}

export function RiminMark({ size = 28, className = "" }: Props) {
  return (
    <img
      src={logo.url}
      alt="리민 로고"
      width={size}
      height={size}
      className={`inline-block shrink-0 object-contain align-middle ${className}`}
      style={{ width: size, height: size }}
    />
  );
}