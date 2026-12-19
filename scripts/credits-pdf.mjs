// Saves the Credits page as a PDF in public/. Start the app first, then run `npm run credits:pdf`.
import puppeteer from "puppeteer-core";

const base = process.env.BASE || "http://localhost:3000";
const browser = await puppeteer.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
const page = await browser.newPage();
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); // keeps the logo still
await page.goto(`${base}/credits`, { waitUntil: "networkidle0" });
await page.pdf({
  path: "public/wrong-on-purpose-credits.pdf", format: "Letter", printBackground: true, scale: 0.72,
  margin: { top: "0.5in", bottom: "0.5in", left: "0.3in", right: "0.3in" },
});
await browser.close();
console.log("Saved public/wrong-on-purpose-credits.pdf");
