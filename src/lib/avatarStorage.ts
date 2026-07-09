// Avatar management for users

export const AVATAR_OPTIONS = [
  { id: "avatar1", name: "Lotus", emoji: "🧘‍♀️" },
  { id: "avatar2", name: "Butterfly", emoji: "🦋" },
  { id: "avatar3", name: "Star", emoji: "⭐" },
  { id: "avatar4", name: "Heart", emoji: "💜" },
] as const;

export type AvatarId = typeof AVATAR_OPTIONS[number]["id"];

const AVATAR_KEY = "wellness_user_avatar";

export const getUserAvatar = (): AvatarId => {
  const saved = localStorage.getItem(AVATAR_KEY);
  if (saved && AVATAR_OPTIONS.find(a => a.id === saved)) {
    return saved as AvatarId;
  }
  return "avatar1";
};

export const setUserAvatar = (avatarId: AvatarId) => {
  localStorage.setItem(AVATAR_KEY, avatarId);
};

export const getAvatarById = (id: AvatarId) => {
  return AVATAR_OPTIONS.find(a => a.id === id) || AVATAR_OPTIONS[0];
};
