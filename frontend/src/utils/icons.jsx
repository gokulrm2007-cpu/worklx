import {
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Sparkles,
  Wind,
  Tv,
  HardHat,
  Leaf,
  Home,
  Wrench,
  Laptop,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';

const ICON_MAP = {
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Sparkles,
  Wind,
  Tv,
  HardHat,
  Leaf,
  Home,
  Wrench,
  Laptop,
  ShieldCheck,
  Briefcase,
};

export function CategoryIcon({ name, className = 'w-5 h-5' }) {
  if (typeof name === 'string' && (name.startsWith('http://') || name.startsWith('https://'))) {
    return <img src={name} alt="" className={`${className} rounded object-cover`} />;
  }
  const Icon = ICON_MAP[name] || Wrench;
  return <Icon className={className} />;
}
