import {
  Accessibility,
  Briefcase,
  GraduationCap,
  HeartHandshake,
  Home,
  Sprout,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import type { CategoryMeta } from "@/lib/constants/categories";

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: CategoryMeta["iconName"];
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
  }
}
