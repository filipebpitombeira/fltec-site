<p align="center">
  <img src="img/og-image.png" alt="FLTEC website preview" width="720">
</p>

# FLTEC website

🇧🇷 [Leia em português](README.pt-BR.md)

**▶ Live: [fltec.com.br](https://fltec.com.br)**

The website of **FLTEC**, my own IT services business in Brazil (computer maintenance, repair, installation and support). I built it as a single static page with no framework and no build step.

## Highlights

- **Animated logo that travels with the scroll**: it starts large in the hero and settles into the header as you scroll down.
- **Interactive details**: the logo's mouse follows the cursor, the logo tilts in 3D and bends with scroll speed, and a lightning bolt fires on hover or tap.
- **Smooth scrolling and scroll-triggered animations** with GSAP, ScrollTrigger and Lenis.
- **Accessible by default**: respects `prefers-reduced-motion`, and the page still works (without animation) if the animation libraries fail to load.
- **Responsive** layout for desktop, tablet and phone.
- **SEO-ready**: Open Graph image, `schema.org` business data, favicons and a custom 404 page.

## Sections

Hero · Services (preventive maintenance, specialized repair, installation and support) · How it works (3 steps) · Testimonials · Contact and opening hours

Quote requests go to the FLTEC customer system (`app.fltec.com.br`).

## Tech

`HTML` · `CSS` (custom properties as design tokens) · `JavaScript` · [GSAP](https://gsap.com/) + ScrollTrigger · [Lenis](https://lenis.darkroom.engineering/) · Google Fonts (Archivo)

## Structure

```
index.html            page, styles and structured data
404.html              custom "page not found"
js/main.js            interaction and motion layer
js/fltec-logo.js      animated logo
img/                  logo, icons and social preview image
```

## Run locally

Open `index.html` in the browser, or use the **Live Server** extension in VS Code.

## Notes

The FLTEC name, logo and images are my business's brand assets. The code is here as a portfolio piece; please don't reuse the brand.

---

Made by **Filipe Pitombeira** · [LinkedIn](https://www.linkedin.com/in/filipepitombeira/) · [GitHub](https://github.com/filipebpitombeira)
