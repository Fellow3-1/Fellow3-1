/* The layout leans on CSS custom properties for staggered reveals, e.g.
   `style={{ '--rd': `${i * 70}ms` }}`. React's CSSProperties is a closed type
   with no index signature, so without this augmentation every staggered
   element needs an inline cast. Declaring the pattern once keeps the call
   sites honest — a typo like `--rrd` is still caught, because only names
   starting with `--` are allowed. */
import 'react'

declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined
  }
}
