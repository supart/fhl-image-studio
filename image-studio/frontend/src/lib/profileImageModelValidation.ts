export function resolveImageModelValidatedAt(
  patch: { imageModelValidatedAt?: unknown },
  currentValidatedAt: number | undefined,
  invalidated: boolean,
): number | undefined {
  if (Object.prototype.hasOwnProperty.call(patch, "imageModelValidatedAt")) {
    const requested = Number(patch.imageModelValidatedAt);
    return Number.isFinite(requested) && requested > 0 ? Math.floor(requested) : undefined;
  }
  return invalidated ? undefined : currentValidatedAt;
}
