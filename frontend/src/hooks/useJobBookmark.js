import { useState } from "react";
import { toast } from "../components/Toast";
import { toggleBookmark } from "../services/bookmarkService";

/** Toggle a job bookmark with a per-job busy flag. `onChange(jobId, bookmarked)` updates local state. */
export function useJobBookmark(onChange) {
  const [busy, setBusy] = useState({});
  const toggle = async (job) => {
    setBusy((b) => ({ ...b, [job._id]: true }));
    try {
      const res = await toggleBookmark("job", job._id);
      const bookmarked = typeof res?.bookmarked === "boolean" ? res.bookmarked : !job.bookmarked;
      onChange(job._id, bookmarked);
      toast.success(bookmarked ? "Saved to your bookmarks" : "Bookmark removed");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy((b) => ({ ...b, [job._id]: false }));
    }
  };
  return { busy, toggle };
}

export default useJobBookmark;
