import { cn } from "@/lib/utils";

interface NexloopLogoProps {
  variant?: "header" | "homepage" | "header-dark" | "homepage-dark" | "icon";
  className?: string;
}

export function NexloopLogo({
  variant = "header",
  className,
}: NexloopLogoProps) {
  if (variant === "icon") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/nexloop-icon.svg"
        alt="NEXLOOP"
        className={cn("h-8 w-8 object-contain", className)}
      />
    );
  }

  if (variant === "header-dark") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/nexloop-wordmark-header-280x72-for-dark-theme.svg"
        alt="NEXLOOP"
        className={cn("h-9 w-auto object-contain", className)}
      />
    );
  }

  if (variant === "homepage-dark") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/nexloop-wordmark-homepage-320x96-for-dark-theme.svg"
        alt="NEXLOOP"
        className={cn("h-12 w-auto object-contain", className)}
      />
    );
  }

  const lightSrc =
    variant === "homepage"
      ? "/brand/nexloop-wordmark-homepage-320x96-for-light-theme.svg"
      : "/brand/nexloop-wordmark-header-280x72-for-light-theme.svg";
  const darkSrc =
    variant === "homepage"
      ? "/brand/nexloop-wordmark-homepage-320x96-for-dark-theme.svg"
      : "/brand/nexloop-wordmark-header-280x72-for-dark-theme.svg";

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={lightSrc}
        alt="NEXLOOP"
        className={cn("h-9 w-auto object-contain dark:hidden", className)}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={darkSrc}
        alt="NEXLOOP"
        className={cn("hidden h-9 w-auto object-contain dark:block", className)}
      />
    </>
  );
}

export function PinnacleLogo({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/pinnacle-logo.png"
      alt="Pinnacle Technologies"
      className={cn("h-12 w-auto object-contain", className)}
    />
  );
}
