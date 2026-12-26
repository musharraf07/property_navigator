import { useState } from "react";

export default function useImageUpload() {
  const [uploading, setUploading] = useState(false);
  const [imageUploadError, setError] = useState("");

  async function upload(files, onUploaded, existingCount = 0) {
    if (uploading) return;
    setError("");
    const selected = Array.from(files).filter(Boolean);
    if (!selected.length) return setError("Select an image first.");
    if (selected.length + existingCount > 6)
      return setError("A listing can have at most 6 images.");
    for (const file of selected) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
        return setError("Choose JPEG, PNG or WebP images.");
      if (file.size > 2 * 1024 * 1024)
        return setError(file.name + " exceeds the 2 MB limit.");
    }

    setUploading(true);
    try {
      // Keep successful uploads if a later image fails.
      for (const file of selected) {
        const body = new FormData();
        body.append("image", file);
        const response = await fetch("/api/upload", {
          method: "POST",
          headers: { "X-Requested-With": "PropertyNavigator" },
          body,
        });
        const result = await response.json().catch(() => ({}));
        if ([401, 403].includes(response.status)) return setError("Sign in again to upload.");
        if (!response.ok || !result.url)
          return setError(result.message || "Upload failed. Check the server and try again.");
        onUploaded(result.url);
      }
    } catch {
      setError("Unable to reach the upload server. Check your connection.");
    } finally {
      setUploading(false);
    }
  }
  return { upload, uploading, imageUploadError };
}
