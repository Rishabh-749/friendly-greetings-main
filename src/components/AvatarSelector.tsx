import { useState } from "react";
import { Check } from "lucide-react";
import { AVATAR_OPTIONS, AvatarId, getUserAvatar, setUserAvatar } from "@/lib/avatarStorage";

interface AvatarSelectorProps {
  onSelect?: (avatarId: AvatarId) => void;
  size?: "sm" | "md" | "lg";
}

const AVATAR_COLORS: Record<AvatarId, string> = {
  avatar1: "from-amber-400 to-orange-500",
  avatar2: "from-purple-400 to-pink-500",
  avatar3: "from-blue-400 to-cyan-500",
  avatar4: "from-rose-400 to-red-500",
};

const AvatarSelector = ({ onSelect, size = "md" }: AvatarSelectorProps) => {
  const [selected, setSelected] = useState<AvatarId>(getUserAvatar());

  const handleSelect = (avatarId: AvatarId) => {
    setSelected(avatarId);
    setUserAvatar(avatarId);
    onSelect?.(avatarId);
  };

  const sizeClasses = {
    sm: "w-10 h-10 text-lg",
    md: "w-14 h-14 text-2xl",
    lg: "w-20 h-20 text-4xl",
  };

  return (
    <div className="flex flex-wrap gap-3 justify-center">
      {AVATAR_OPTIONS.map((avatar) => (
        <button
          key={avatar.id}
          onClick={() => handleSelect(avatar.id)}
          className={`relative ${sizeClasses[size]} rounded-full bg-gradient-to-br ${
            AVATAR_COLORS[avatar.id]
          } flex items-center justify-center transition-all hover:scale-110 ${
            selected === avatar.id
              ? "ring-4 ring-primary ring-offset-2 ring-offset-background"
              : "opacity-70 hover:opacity-100"
          }`}
          title={avatar.name}
        >
          <span>{avatar.emoji}</span>
          {selected === avatar.id && (
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
              <Check className="h-3 w-3 text-primary-foreground" />
            </div>
          )}
        </button>
      ))}
    </div>
  );
};

export default AvatarSelector;

// Display-only avatar component
export const UserAvatar = ({ 
  avatarId, 
  size = "md" 
}: { 
  avatarId?: AvatarId; 
  size?: "sm" | "md" | "lg" | "xl" 
}) => {
  const id = avatarId || getUserAvatar();
  const avatar = AVATAR_OPTIONS.find(a => a.id === id) || AVATAR_OPTIONS[0];
  
  const sizeClasses = {
    sm: "w-8 h-8 text-base",
    md: "w-12 h-12 text-xl",
    lg: "w-16 h-16 text-3xl",
    xl: "w-20 h-20 text-4xl",
  };

  return (
    <div
      className={`${sizeClasses[size]} rounded-full bg-gradient-to-br ${
        AVATAR_COLORS[id]
      } flex items-center justify-center shadow-lg`}
    >
      <span>{avatar.emoji}</span>
    </div>
  );
};
