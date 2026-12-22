"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { savePreferences } from "@/services/me";
import type { PublicUser } from "@/types/auth";
import { MemberAvatar } from "./member-avatar";

async function thumbnail(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a JPG, PNG or WebP image up to 5 MB.");
  }
  // Re-encode locally to remove metadata and keep the JSON body below 64 KB.
  const image = await createImageBitmap(file);
  try {
    const size = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photo editing is unavailable.");
    context.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 192, 192);
    for (const quality of [0.88, 0.75, 0.6]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.length <= 56_000) return data;
    }
    throw new Error("Choose a smaller image.");
  } finally {
    image.close();
  }
}

export function ProfilePhoto({ user, photo }: { user: PublicUser; photo: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ message: string; tone: "error" | "success" }>();

  async function save(file: File | null) {
    setPending(true);
    setStatus(undefined);
    try {
      const value = file ? await thumbnail(file) : null;
      await savePreferences({ photo: value });
      setStatus({ tone: "success", message: file ? "Photo updated." : "Photo removed." });
      router.refresh();
    } catch (error) {
      setStatus({
        tone: "error",
        message: error instanceof ApiError || (error instanceof Error && error.name === "Error")
          ? error.message : "Could not save your photo. Try another image or check your connection.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mb-5 rounded-xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <MemberAvatar user={user} photo={photo} />
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="font-semibold">Profile photo</h2>
          <p className="mt-1 text-sm text-mist">JPG, PNG or WebP up to 5 MB. Cropped to a square and saved immediately.</p>
        </div>
        <input ref={input} type="file" hidden aria-label="Select profile photo"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void save(file);
          }} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => input.current?.click()}>
            <Camera size={16} /> {pending ? "Saving…" : photo ? "Change photo" : "Upload photo"}
          </Button>
          {photo && <Button size="sm" variant="ghost" disabled={pending} onClick={() => save(null)}>
            <Trash2 size={16} /> Remove
          </Button>}
        </div>
      </div>
      {status && <FormStatus {...status} className="mt-4" />}
    </section>
  );
}
