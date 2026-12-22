# Dotscape

Build a minimalist, full-screen aesthetic LED Matrix ambient art display with zero text or clocks—just glowing circular dots that smoothly shift colors across the entire screen.

Full-Screen Grid: Fill the entire viewport edge-to-edge on a pitch-black (#050505) background with a responsive grid of evenly spaced circular LED dots (dynamically calculated so the dots stay perfectly round and fill any screen size).

Aesthetic Color Flow: Animate the dots using smooth, organic color transitions (like Perlin noise waves, gentle aurora gradients, or soft breathing ripples) so colors blend slowly and hypnotically across the grid. Each lit dot should have a soft, realistic radial glow.

Curated Aesthetic Palettes: Include a few dreamy, cohesive color themes (e.g., 'Sunset Lava' with warm amber/coral/magenta, 'Aurora' with deep teal/violet/emerald, 'Lo-Fi Midnight' with indigo/soft pink/lavender, and 'Warm Ember' with deep reds and golds).

Invisible UI: Hide all controls completely by default. Only show a minimal, translucent floating pill at the bottom when the mouse moves (auto-hiding after 2.5 seconds) with controls for: Color Palette, Animation Pattern (Smooth Wave, Organic Noise, Gentle Pulse), Speed slider, and a Fullscreen button.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://dotscape.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/dcf7f698-4b13-4c51-a470-1ccb05d0cc80).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
