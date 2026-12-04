import {
  CloudSun,
  Contrast,
  Languages,
  LayoutDashboard,
  Landmark,
  LogOut,
  MessageCircle,
  Sprout,
  Store,
  UserRound,
  Wheat,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export type FontScale = "small" | "normal" | "large";

type PortalHeaderProps = {
  farmerName: string;
  farmerLocation: string;
  isDemo: boolean;
  isSignedIn: boolean;
  fontScale: FontScale;
  highContrast: boolean;
  onFontScaleChange: (scale: FontScale) => void;
  onContrastChange: (enabled: boolean) => void;
  onEditProfile: () => void;
  onSignOut: () => void;
};

const futureSections = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Sell Market", icon: Store },
  { label: "Weather & Advisory", icon: CloudSun },
  { label: "Kisan AI Copilot", icon: MessageCircle },
];

export function PortalHeader({
  farmerName,
  farmerLocation,
  isDemo,
  isSignedIn,
  fontScale,
  highContrast,
  onFontScaleChange,
  onContrastChange,
  onEditProfile,
  onSignOut,
}: PortalHeaderProps) {
  return (
    <>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 md:px-8">
          <div className="flex items-center gap-2 text-xs font-medium sm:text-sm">
            <Landmark className="size-4" aria-hidden="true" />
            <span>भारत सरकार <span className="mx-1 opacity-70">|</span> Government of India</span>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1">
            <span className="mr-1 hidden text-xs sm:inline">Text size</span>
            {(["small", "normal", "large"] as const).map((scale, index) => (
              <Button
                key={scale}
                type="button"
                size="sm"
                variant="ghost"
                aria-label={index === 0 ? "Decrease text size" : index === 1 ? "Default text size" : "Increase text size"}
                aria-pressed={fontScale === scale}
                className={`h-7 min-w-8 px-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground ${fontScale === scale ? "bg-primary-foreground/15" : ""}`}
                onClick={() => onFontScaleChange(scale)}
              >
                {index === 0 ? "A−" : index === 1 ? "A" : "A+"}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Toggle high contrast"
              aria-pressed={highContrast}
              title="High contrast"
              className={`h-7 px-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground ${highContrast ? "bg-primary-foreground/15" : ""}`}
              onClick={() => onContrastChange(!highContrast)}
            >
              <Contrast aria-hidden="true" />
              <span className="hidden sm:inline">Contrast</span>
            </Button>
            <span className="ml-1 inline-flex items-center gap-1 px-2 text-xs text-primary-foreground/90" aria-label="Language selection placeholder">
              <Languages className="size-4" aria-hidden="true" />
              English · हिन्दी
            </span>
          </div>
        </div>
      </div>

      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center border border-primary/20 bg-primary/5 text-primary" aria-hidden="true">
              <Sprout className="size-7" />
            </div>
            <div>
              <p className="text-xl font-bold leading-tight text-primary">Kisan Portal</p>
              <p className="mt-1 text-sm font-medium text-muted-foreground">किसान सुविधा पोर्टल</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Button type="button" variant="outline" className="max-w-[15rem] justify-start gap-3 px-3" onClick={onEditProfile} disabled={!isDemo && !isSignedIn}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <UserRound className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 text-left">
                <span className="block truncate text-sm font-semibold">{farmerName}</span>
                <span className="block truncate text-xs text-muted-foreground">{farmerLocation}</span>
              </span>
            </Button>
            {isDemo || isSignedIn ? (
              <Button type="button" variant="ghost" size="icon" aria-label={isDemo ? "Exit sample inventory" : "Sign out"} title={isDemo ? "Exit sample inventory" : "Sign out"} onClick={onSignOut}>
                <LogOut aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>
        <nav aria-label="Main navigation" className="border-t border-border">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 md:px-8">
            {futureSections.slice(0, 1).map(({ label, icon: Icon }) => (
              <Button key={label} type="button" disabled variant="ghost" className="shrink-0 gap-2 text-muted-foreground" aria-label={`${label} module not active`}>
                <Icon aria-hidden="true" />{label}
              </Button>
            ))}
            <Button type="button" variant="default" aria-current="page" className="shrink-0 gap-2">
              <Wheat aria-hidden="true" />My Crops
            </Button>
            {futureSections.slice(1).map(({ label, icon: Icon }) => (
              <Button key={label} type="button" disabled variant="ghost" className="shrink-0 gap-2 text-muted-foreground" aria-label={`${label} module not active`}>
                <Icon aria-hidden="true" />{label}
              </Button>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}

export function PortalFooter() {
  return (
    <footer className="mt-12 border-t border-primary/20 bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-7 text-sm md:grid-cols-[1fr_auto] md:items-center md:px-8">
        <div>
          <p className="font-semibold">National Agricultural Portal</p>
          <p className="mt-1 max-w-2xl text-primary-foreground/80">
            Information is provided for farmer support. For assistance, call the Kisan Call Centre at 1800-180-1551.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-primary-foreground/85">
          <span>Privacy</span>
          <span>Grievance redressal</span>
          <span>Government of India</span>
        </div>
      </div>
    </footer>
  );
}