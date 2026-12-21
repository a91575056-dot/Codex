import Image from "next/image";

export function FinTrackMark() {
  return (
    <span className="brand-icon fintrack-app-mark" aria-hidden="true">
      <Image
        src="/icons/fintrack-orbit-180.png"
        width={34}
        height={34}
        alt=""
        unoptimized
      />
    </span>
  );
}
