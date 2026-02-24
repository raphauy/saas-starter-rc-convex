"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { Upload, X, Loader2 } from "lucide-react"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { cn } from "@/lib/utils"

interface ImageUploadProps {
  value?: string
  onChange: (url: string | null) => void
  onError?: (error: string) => void
  aspectRatio?: "square" | "video" | "wide"
  className?: string
  disabled?: boolean
}

export function ImageUpload({
  value,
  onChange,
  onError,
  aspectRatio = "square",
  className,
  disabled,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const uploadUrl = await generateUploadUrl()
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      })
      const { storageId } = await result.json()
      // Construct the URL from the storage ID
      const url = `${process.env.NEXT_PUBLIC_CONVEX_URL}/api/storage/${storageId}`
      onChange(url)
    } catch {
      onError?.("Error al subir la imagen")
    } finally {
      setUploading(false)
    }

    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div
      className={cn(
        "relative flex cursor-pointer items-center justify-center rounded-md border border-dashed bg-muted/40 transition-colors hover:bg-muted/60",
        aspectRatio === "square" && "aspect-square",
        aspectRatio === "video" && "aspect-video",
        aspectRatio === "wide" && "aspect-[3/1]",
        disabled && "cursor-not-allowed opacity-60",
        className
      )}
      onClick={() => !disabled && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled}
      />

      {uploading ? (
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      ) : value ? (
        <>
          <Image
            src={value}
            alt="Upload preview"
            fill
            className="object-cover"
            sizes="200px"
          />
          {!disabled && (
            <button
              type="button"
              className="absolute right-1 top-1 rounded-full bg-background/80 p-0.5 text-muted-foreground hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation()
                onChange(null)
              }}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center gap-1 text-muted-foreground">
          <Upload className="h-6 w-6" />
          <span className="text-xs">Subir imagen</span>
        </div>
      )}
    </div>
  )
}
