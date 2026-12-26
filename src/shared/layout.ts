interface Size { width: number, height: number }

export const titleBarHeight = 44

// Window dimensions are in device-independent pixels. Fit each axis separately.
// The content reflows inside the window, even on short or portrait displays.
export function fitWindow({ width, height }: Size): Size {
  return {
    width: Math.min(Math.floor(width), 1280),
    height: Math.min(Math.floor(height), 820)
  }
}

export function minimumSize(workArea: Size) {
  return {
    minWidth: Math.min(workArea.width, 760),
    minHeight: Math.min(workArea.height, 520)
  }
}
