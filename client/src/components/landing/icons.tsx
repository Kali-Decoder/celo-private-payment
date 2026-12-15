import type {ReactNode, SVGProps} from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

export function IconWallet(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h13A2.5 2.5 0 0 1 21 8.5v7A2.5 2.5 0 0 1 18.5 18h-13A2.5 2.5 0 0 1 3 15.5v-7Z" />
      <path d="M16 12h.01" />
      <path d="M3 10h18" />
    </Icon>
  );
}

export function IconNft(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8" />
      <path d="M8 12h5" />
      <circle cx="15.5" cy="16.5" r="1.5" />
    </Icon>
  );
}

export function IconTransfer(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="8" cy="12" r="3.5" />
      <circle cx="16" cy="12" r="3.5" />
      <path d="M11.5 12h1" />
    </Icon>
  );
}

export function IconRedeem(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4" y="7" width="16" height="13" rx="2" />
      <path d="M8 7V5.5A2.5 2.5 0 0 1 10.5 3h3A2.5 2.5 0 0 1 16 5.5V7" />
      <path d="M12 11v5" />
      <path d="M9.5 13.5h5" />
    </Icon>
  );
}

export function IconLock(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Icon>
  );
}

export function IconShield(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
    </Icon>
  );
}

export function IconBolt(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </Icon>
  );
}

export function IconVault(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="5" width="18" height="15" rx="2" />
      <path d="M3 10h18" />
      <circle cx="12" cy="14.5" r="1.5" />
    </Icon>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.2 2.2 4.8-5" />
    </Icon>
  );
}

export function IconBox(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path d="M12 12v9" />
      <path d="m4 7.5 8 4.5 8-4.5" />
    </Icon>
  );
}

export function IconControls(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M4.9 6.2l1.8 1.8M17.3 16l1.8 1.8M3 12h2.5M18.5 12H21M4.9 17.8l1.8-1.8M17.3 8l1.8-1.8" />
    </Icon>
  );
}

export function IconBadge(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3 14.2 5.8 17.5 6l-1.2 3.2.9 3.3-3.2.8L12 16l-2-2.7-3.2-.8.9-3.3L6.5 6l3.3-.2L12 3Z" />
      <path d="m9.5 11.5 1.7 1.7 3.3-3.4" />
    </Icon>
  );
}

export function IconX(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 5h14v14H5z" opacity="0" />
      <path d="m7 7 10 10M17 7 7 17" />
    </Icon>
  );
}

export function IconDiscord(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.5 9.5c.7-.7 1.5-1 2.3-1.1.8.1 1.6.4 2.3 1.1" />
      <path d="M7 15.5c1.1 1 2.5 1.5 5 1.5s3.9-.5 5-1.5" />
      <circle cx="9.2" cy="12.2" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="12.2" r="0.8" fill="currentColor" stroke="none" />
      <path d="M6.5 8.2C7.8 6 9.7 5 12 5s4.2 1 5.5 3.2c1 .3 1.8.8 2.5 1.5-.4 2.2-1.4 4.5-2.8 6.2-1.3.4-2.8.6-5.2.6s-3.9-.2-5.2-.6C5.4 14.2 4.4 11.9 4 9.7c.7-.7 1.5-1.2 2.5-1.5Z" />
    </Icon>
  );
}

export function IconGithub(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 19c-4 1.3-4-2.2-6-2.5M15 21v-3.4a3.4 3.4 0 0 0-1-2.6c3.2-.4 6.5-1.6 6.5-7A5.2 5.2 0 0 0 19 4.7 4.9 4.9 0 0 0 18.9 1S17.7.7 15 2.5a12 12 0 0 0-6 0C6.3.7 5.1 1 5.1 1A4.9 4.9 0 0 0 5 4.7 5.2 5.2 0 0 0 3.5 8c0 5.4 3.3 6.6 6.5 7a3.4 3.4 0 0 0-1 2.6V21" />
    </Icon>
  );
}

export function IconBoxWrap({children}: {children: ReactNode}) {
  return <span className="icon-box">{children}</span>;
}
