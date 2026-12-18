export function detectWebGL2Support(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
    });

    if (!context) {
      return false;
    }

    const loseContextExt = context.getExtension('WEBGL_lose_context');
    if (loseContextExt) {
      loseContextExt.loseContext();
    }

    return true;
  } catch {
    return false;
  }
}
