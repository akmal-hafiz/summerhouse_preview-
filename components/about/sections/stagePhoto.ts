export type Photo = { src: string; alt: string; focus?: string };

/** The dashboard's photograph, or the built-in one. Its description and crop belong to the built-in one only. */
export function stagePhoto(src: string | undefined, alt: string | undefined, builtIn: Photo): Photo {
  return src ? { src, alt: alt || "" } : builtIn;
}
