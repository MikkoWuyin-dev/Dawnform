import { Avatar } from "@heroui/react";
/** Minimal identity data needed to render a PersonAvatar. */
export type PersonAvatarProps = {
  person: { initials: string };
  size?: "sm" | "md" | "lg";
};

/** Consistent identity chip: soft accent disc + readable initials. */
export function PersonAvatar({ person, size = "sm" }: PersonAvatarProps) {
  return (
    <Avatar size={size} variant="soft" color="accent">
      <Avatar.Fallback className="text-xs font-semibold tracking-tight">
        {person.initials}
      </Avatar.Fallback>
    </Avatar>
  );
}
