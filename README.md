# ASCII Art Generator

A static, locally-deployable web application that converts images, text, and LaTeX formulas into ASCII art.

## Features

- **Image to ASCII** — Upload any image and convert it to ASCII character art
- **Text to ASCII** — Type text (supports Chinese) and render it as ASCII art using figlet.js or Canvas-based rendering
- **LaTeX to ASCII** — Input LaTeX formulas and convert them to ASCII art via KaTeX + html2canvas pipeline
- **Color mode** — Optional colored ASCII output for image and LaTeX conversions
- **Multiple character sets** — Standard ASCII, Unicode block, high-density, and simple charsets
- **Copy & Export** — Copy to clipboard, download as `.txt`, or save as PNG image
- **Zero dependencies** — No build step, no server, no `package.json` — just open `index.html`

## Quick Start

1. Clone or download this repository
2. Open `index.html` in a modern browser
3. For best results with figlet.js font loading, serve via a local HTTP server:

```bash
# Python
python -m http.server 8080

# Node.js
npx serve .

# PHP
php -S localhost:8080
```

## Tech Stack

| Library | Purpose |
|---------|---------|
| [figlet.js](https://github.com/patorjk/figlet.js) | ASCII art text rendering (English) |
| [KaTeX](https://katex.org/) | LaTeX formula rendering |
| [html2canvas](https://html2canvas.hertzen.com/) | DOM-to-canvas capture for LaTeX pipeline |
| Canvas API | Image pixel sampling, Chinese text rendering |

All libraries are loaded via CDN — no local installation required.

## Project Structure

```
ascii_art/
├── index.html          # Main page
├── css/
│   └── style.css       # Styles (dark theme, responsive)
└── js/
    ├── utils.js        # Shared utilities (canvasToAscii, clipboard, export)
    ├── image-converter.js  # Image → ASCII conversion
    ├── text-converter.js   # Text → ASCII (figlet + Canvas fallback)
    ├── latex-converter.js  # LaTeX → ASCII (KaTeX → html2canvas → ASCII)
    └── app.js          # Application logic, event binding, tab management
```

## How It Works

### Image Conversion
The uploaded image is drawn onto a hidden canvas. The canvas is divided into a grid matching the desired output dimensions (respecting the ~2:1 character cell aspect ratio). Each cell's average brightness is mapped to a character from the selected charset.

### Text Conversion
- **ASCII input** → rendered via figlet.js with selectable fonts
- **Non-ASCII input (Chinese, etc.)** → drawn onto a Canvas at 48px, then passed through the same pixel-to-ASCII pipeline as images

### LaTeX Conversion
KaTeX renders the formula to a hidden DOM element. html2canvas captures it as an image, which is then converted using the image pipeline.

## Browser Compatibility

Tested on modern browsers (Chrome, Firefox, Edge, Safari). Requires:
- Canvas API
- ES5 (Promise polyfill may be needed for older browsers)
- Clipboard API (with fallback)

## License

This project is licensed under the [GNU General Public License v3.0](LICENSE).
