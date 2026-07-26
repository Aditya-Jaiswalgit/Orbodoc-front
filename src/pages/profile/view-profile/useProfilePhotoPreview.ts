import { useEffect, useState } from "react";
import { API_ROOT } from "@/config/api";
import { getAuthToken } from "./utils";

export function useProfilePhotoPreview(photoPath?: string | null) {
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    const raw = String(photoPath || "").trim();

    if (!raw) {
      setPhotoPreviewUrl("");
      setPhotoError("");
      return;
    }

    if (/^https?:\/\//i.test(raw) || /^(data:image\/|blob:)/i.test(raw)) {
      setPhotoPreviewUrl(raw);
      setPhotoError("");
      return;
    }

    const token = getAuthToken();
    if (!token) return;

    let isCancelled = false;
    let objectUrl = "";

    const fetchPhotoPreview = async () => {
      try {
        setPhotoError("");
        const response = await fetch(`${API_ROOT}/staff/view-photo`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ profile_photo_url: raw }),
        });

        if (!response.ok) {
          throw new Error("Failed to load profile photo");
        }

        const photoBlob = await response.blob();
        objectUrl = URL.createObjectURL(photoBlob);
        if (!isCancelled) setPhotoPreviewUrl(objectUrl);
      } catch (error) {
        if (!isCancelled) {
          setPhotoPreviewUrl("");
          setPhotoError(error instanceof Error ? error.message : "Failed to load profile photo");
        }
      }
    };

    void fetchPhotoPreview();
    return () => {
      isCancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoPath]);

  return { photoError, photoPreviewUrl, setPhotoError };
}

