import {
  Accessibility,
  Briefcase,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutGrid,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Store,
  Trees,
  UserCheck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case "GraduationCap":
      return <GraduationCap className={className} />;
    case "Briefcase":
      return <Briefcase className={className} />;
    case "HeartHandshake":
      return <HeartHandshake className={className} />;
    case "UserCheck":
      return <UserCheck className={className} />;
    case "Sprout":
      return <Sprout className={className} />;
    case "Stethoscope":
      return <Stethoscope className={className} />;
    case "Accessibility":
      return <Accessibility className={className} />;
    case "Home":
      return <Home className={className} />;
    case "Users":
      return <Users className={className} />;
    case "Store":
      return <Store className={className} />;
    case "Wallet":
      return <Wallet className={className} />;
    case "Wrench":
      return <Wrench className={className} />;
    case "ShieldCheck":
      return <ShieldCheck className={className} />;
    case "Trees":
      return <Trees className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
}
