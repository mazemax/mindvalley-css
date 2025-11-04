const { chromium } = require('playwright');
const fs = require('fs').promises;
const path = require('path');

// Configuration - Change this URL to download CSS from any webpage
const TARGET_URL = 'https://www.mindvalley.com/selfreset';

async function downloadFile(page, url, filepath) {
  try {
    // Use page.evaluate to fetch with the browser's context (handles cookies, headers, etc.)
    const content = await page.evaluate(async (url) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.text();
    }, url);
    
    await fs.writeFile(filepath, content, 'utf8');
  } catch (err) {
    throw new Error(`Failed to download ${url}: ${err.message}`);
  }
}

async function downloadAndCombineCSS() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log(`Navigating to ${TARGET_URL}...`);
  try {
    await page.goto(TARGET_URL, { 
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    console.log('✓ Page loaded successfully');
  } catch (err) {
    console.error('Failed to load page:', err.message);
    await browser.close();
    throw err;
  }
  
  // Scroll to the bottom of the page to ensure all CSS files are loaded
  console.log('Scrolling to bottom of page...');
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let totalHeight = 0;
      const distance = 100;
      const timer = setInterval(() => {
        const scrollHeight = document.body.scrollHeight;
        window.scrollBy(0, distance);
        totalHeight += distance;

        if (totalHeight >= scrollHeight) {
          clearInterval(timer);
          resolve();
        }
      }, 100);
    });
  });
  
  // Wait a bit for any lazy-loaded styles
  await page.waitForTimeout(2000);
  
  // Get all CSS links from the page
  const cssUrls = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
    return links.map(link => link.href);
  });
  
  // Also get inline styles
  const inlineStyles = await page.evaluate(() => {
    const styles = Array.from(document.querySelectorAll('style'));
    return styles.map((style, idx) => ({
      content: style.textContent,
      index: idx
    }));
  });
  
  console.log(`Found ${cssUrls.length} CSS files and ${inlineStyles.length} inline styles`);
  
  // Create directory for CSS files
  const cssDir = './downloaded_css';
  await fs.mkdir(cssDir, { recursive: true });
  
  // Download all CSS files
  const downloadedFiles = [];
  for (let i = 0; i < cssUrls.length; i++) {
    const url = cssUrls[i];
    const filename = `style_${i}_${path.basename(new URL(url).pathname) || 'file.css'}`;
    const filepath = path.join(cssDir, filename);
    
    try {
      console.log(`Downloading: ${url}`);
      await downloadFile(page, url, filepath);
      downloadedFiles.push(filepath);
      console.log(`✓ Saved: ${filename}`);
    } catch (err) {
      console.error(`✗ Failed to download ${url}:`, err.message);
    }
  }
  
  // Save inline styles (skip empty or undefined content)
  let inlineStyleCount = 0;
  for (let i = 0; i < inlineStyles.length; i++) {
    const content = inlineStyles[i].content;
    
    // Skip if content is empty, undefined, or just whitespace
    if (!content || content.trim() === '' || content.trim().toLowerCase() === 'undefined') {
      console.log(`⊘ Skipped inline style ${i}: empty or undefined`);
      continue;
    }
    
    const filename = `inline_style_${inlineStyleCount}.css`;
    const filepath = path.join(cssDir, filename);
    await fs.writeFile(filepath, content, 'utf8');
    downloadedFiles.push(filepath);
    console.log(`✓ Saved inline style: ${filename}`);
    inlineStyleCount++;
  }
  
  // Combine all CSS files
  console.log('\nCombining all CSS files...');
  let combinedCSS = '';
  
  for (const filepath of downloadedFiles) {
    const content = await fs.readFile(filepath, 'utf8');
    combinedCSS += `\n/* ========================================\n`;
    combinedCSS += `   Source: ${path.basename(filepath)}\n`;
    combinedCSS += `   ======================================== */\n\n`;
    combinedCSS += content;
    combinedCSS += '\n\n';
  }
  
  // Save combined CSS
  const combinedPath = './combined_styles.css';
  await fs.writeFile(combinedPath, combinedCSS, 'utf8');
  
  console.log(`\n✓ Combined CSS saved to: ${combinedPath}`);
  console.log(`✓ Individual files saved in: ${cssDir}`);
  console.log(`✓ Total files combined: ${downloadedFiles.length}`);
  
  await browser.close();
}

// Run the script
downloadAndCombineCSS().catch(console.error);
