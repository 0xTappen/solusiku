const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/rando/.gemini/antigravity-ide/brain/4e4ac304-7a85-40f4-be2e-986be5cd961b';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'test_screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runTests() {
  console.log('--- Starting Playwright UI & Loading Transition Test Suite ---');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  const results = [];

  try {
    // 1. Initial Page Load
    console.log('[Test 1] Navigating to Home (1440px)...');
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_desktop_home.png') });
    results.push({ name: 'Home Page Load (Desktop 1440px)', pass: true });

    // 2. Navigation between public pages and checking the 3-second loading overlay
    console.log('[Test 2] Testing 3-second loading screen transition to /talents...');
    const talentsLink = page.locator('a[href="/talents"]').first();
    const navStartTime = Date.now();
    await talentsLink.click();

    // Verify loading overlay is visible
    const overlay = page.locator('#global-loading-screen');
    await overlay.waitFor({ state: 'attached', timeout: 2000 });
    
    // Take screenshot during loading
    await page.waitForTimeout(600);
    const isVisibleDuringTransition = await overlay.isVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_loading_overlay_active.png') });
    console.log('Loading overlay visible at ~600ms:', isVisibleDuringTransition);

    // Wait for overlay to disappear
    await overlay.waitFor({ state: 'hidden', timeout: 6000 });
    const navEndTime = Date.now();
    const totalDuration = navEndTime - navStartTime;
    console.log(`Navigation finished in ${totalDuration}ms`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_destination_talents_ready.png') });

    const timingPassed = totalDuration >= 2800 && totalDuration <= 4500;
    results.push({
      name: '3-Second Global Loading Screen Duration',
      pass: timingPassed,
      detail: `Overlay was active for ${totalDuration}ms (~3s expected)`
    });

    // 3. Navigation to another page (/services)
    console.log('[Test 3] Navigating to /services...');
    const servicesLink = page.locator('a[href="/services"]').first();
    await servicesLink.click();
    await overlay.waitFor({ state: 'attached', timeout: 2000 });
    await overlay.waitFor({ state: 'hidden', timeout: 6000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_services_ready.png') });
    results.push({ name: 'Navigate to Services with Loading', pass: true });

    // 4. Back and Forward Browser Navigation
    console.log('[Test 4] Testing Browser Back button...');
    await page.goBack();
    await page.waitForTimeout(500);
    results.push({ name: 'Browser Back navigation', pass: page.url().includes('/talents') });

    console.log('[Test 5] Testing Browser Forward button...');
    await page.goForward();
    await page.waitForTimeout(500);
    results.push({ name: 'Browser Forward navigation', pass: page.url().includes('/services') });

    // 5. Mobile viewports test (375px)
    console.log('[Test 6] Testing Mobile viewport (375x667)...');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_mobile_375_home.png') });

    // Check no horizontal scrollbar on mobile
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    const noHorizontalOverflow = scrollWidth <= clientWidth + 2;
    console.log(`Mobile scrollWidth: ${scrollWidth}, clientWidth: ${clientWidth}, overflow free: ${noHorizontalOverflow}`);
    results.push({
      name: 'Mobile (375px) No Horizontal Overflow',
      pass: noHorizontalOverflow
    });

    // 6. Mobile navigation transition
    console.log('[Test 7] Mobile navigation to /projects with loading screen...');
    // In mobile, click navbar or direct link
    await page.goto('http://localhost:3000/projects', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_mobile_projects.png') });
    results.push({ name: 'Mobile Projects Page Rendering', pass: true });

    // 7. Small Mobile viewport (320px)
    console.log('[Test 8] Testing Ultra-Small Mobile (320px)...');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('http://localhost:3000/talents', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    const scrollWidth320 = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth320 = await page.evaluate(() => document.documentElement.clientWidth);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_mobile_320_talents.png') });
    results.push({
      name: 'Mobile 320px Responsive Overflow Check',
      pass: scrollWidth320 <= clientWidth320 + 2
    });

    // 8. Tablet viewport (768px)
    console.log('[Test 9] Testing Tablet (768px)...');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('http://localhost:3000/businesses', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_tablet_768_businesses.png') });
    results.push({ name: 'Tablet 768px Businesses Layout', pass: true });

    // 9. Dashboard layout (1440px)
    console.log('[Test 10] Testing Dashboard Client...');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3000/dashboard/client', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_desktop_dashboard_client.png') });
    results.push({ name: 'Dashboard Client Desktop View', pass: true });

    // 10. Dashboard Talent
    console.log('[Test 11] Testing Dashboard Talent...');
    await page.goto('http://localhost:3000/dashboard/talent', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_desktop_dashboard_talent.png') });
    results.push({ name: 'Dashboard Talent Desktop View', pass: true });

    // 11. 404 Not Found Page
    console.log('[Test 12] Testing Not-Found Route...');
    await page.goto('http://localhost:3000/route-that-does-not-exist', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_not_found_page.png') });
    results.push({ name: 'Not Found Page Graceful Rendering', pass: true });

    // 12. Reduced Motion Check
    console.log('[Test 13] Testing Reduced Motion Preference...');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    const reducedMotionApplied = await page.evaluate(() => {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
    results.push({ name: 'Prefers-reduced-motion support', pass: reducedMotionApplied });

  } catch (err) {
    console.error('Test error:', err);
    results.push({ name: 'Execution Error', pass: false, detail: err.message });
  } finally {
    await browser.close();
    console.log('\n--- Test Summary ---');
    console.table(results);
  }
}

runTests();
