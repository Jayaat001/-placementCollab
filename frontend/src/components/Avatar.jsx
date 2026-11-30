import { useState } from "react";
import { assetUrl, initials } from "../utils/format";

export default function Avatar({ user, size = 36, className = "" }) {
  const [failed, setFailed] = useState(false);
  const src = user?.avatar ? assetUrl(user.avatar) : "";
  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.38)) };
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={user?.name ? `${user.name}'s avatar` : "Avatar"}
        style={style}
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover ring-2 ring-white ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={style}
      className={`flex shrink-0 items-center justify-center rounded-full bg-lavender font-semibold text-lavender-700 ring-2 ring-white ${className}`}
    >
      {initials(user?.name)}
    </span>
  );
}
