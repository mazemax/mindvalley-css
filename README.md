# CSS Downloader

A Playwright-based tool that downloads and combines all CSS files from any webpage into a single file.

## Features

- Downloads CSS from any URL (easily configurable)
- Uses Playwright to handle dynamic websites
- Scrolls to the bottom to ensure all lazy-loaded CSS is captured
- Downloads all external CSS files (from `<link rel="stylesheet">` tags)
- Captures all inline `<style>` tags
- Filters out empty or undefined styles
- Combines everything into a single `combined_styles.css` file
- Saves individual CSS files in the `downloaded_css` directory

## Installation

```bash
pnpm install
pnpm exec playwright install chromium
```

## Configuration

Before running, open `download-css.js` and modify the `TARGET_URL` constant to your desired webpage:

```javascript
// Configuration - Change this URL to download CSS from any webpage
const TARGET_URL = 'https://example.com/your-page';
```

## Usage

```bash
pnpm start
```

## Output

- `combined_styles.css` - All CSS combined into one file with source comments
- `downloaded_css/` - Directory containing individual CSS files
  - `style_0_*.css` - External CSS files
  - `inline_style_*.css` - Inline styles from `<style>` tags (empty/undefined styles are skipped)

## How it works

1. Launches a headless Chromium browser
2. Navigates to the configured URL
3. Scrolls to the bottom of the page to trigger lazy-loading
4. Waits 2 seconds for any additional resources
5. Extracts all `<link rel="stylesheet">` URLs
6. Extracts all `<style>` tag contents (skipping empty/undefined ones)
7. Downloads each CSS file using the browser context (handles compression automatically)
8. Combines them with source comments into one file

## Use Cases

- Analyzing CSS structure of websites
- Creating offline copies of CSS
- Auditing CSS usage and redundancy
- Studying CSS architecture of production sites
