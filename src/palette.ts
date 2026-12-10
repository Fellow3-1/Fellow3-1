/* The palette listens for this event so any component can open it without
   importing the component (and breaking Fast Refresh's single-export rule). */
export const PALETTE_EVENT = 'f31:palette'

export function openPalette(): void {
  window.dispatchEvent(new CustomEvent(PALETTE_EVENT))
}
