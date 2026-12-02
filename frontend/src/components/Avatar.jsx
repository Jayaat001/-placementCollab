import { useState } from "react";
import { colorFor } from "../utils/color";
import { assetUrl, initials } from "../utils/format";

/** Profile image with an initials fallback on a colour derived from the user's email/name. */
export default function Avatar({ user, size = 36, className = "", ring = true }) {
  const [failed, setFailed] = useState(false);
  const src = user?.avatar ? assetUrl(user.avatar) : "";
  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.38)) };
  const ringCls = ring ? "ring-2 ring-white" : "";
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={user?.name ? `${user.name}'s avatar` : "Avatar"}
        style={style}
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover ${ringCls} ${className}`}
      />
    );
  }
  const c = colorFor(user?.email || user?.name || "?");
  return (
    <span
      aria-hidden="true"
      style={{ ...style, backgroundColor: c.bg, color: c.fg }}
      className={`flex shrink-0 select-none items-center justify-center rounded-full font-semibold tracking-tight ${ringCls} ${className}`}
    >
      {initials(user?.name)}
    </span>
  );
}
