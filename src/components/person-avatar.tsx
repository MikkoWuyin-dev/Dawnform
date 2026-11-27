import { Avatar } from "@heroui/react";
import type { Person } from "../data/mock";

/** Consistent identity chip: soft accent disc + readable initials. */
export function PersonAvatar({
  person,
  size = "sm",
}: {
  person: Person;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <Avatar size={size} variant="soft" color="accent">
      <Avatar.Fallback className="text-xs font-semibold tracking-tight">
        {person.initials}
      </Avatar.Fallback>
    </Avatar>
  );
}
