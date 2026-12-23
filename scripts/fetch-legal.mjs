/**
 * Fetches the imprint and privacy policy from Directus (the same texts
 * linky.kdomaratius.de shows) and writes them to src/legal.json, which
 * App.svelte imports. Runs before every build and dev start.
 */
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";

const API_SERVER = process.env.API_SERVER || "https://directus.kdomaratius.de";
const LANGUAGE = "en-GB";
const target = new URL("../src/legal.json", import.meta.url);

try {
  const url = new URL("/items/global_translations", API_SERVER);
  url.searchParams.set("filter[languages_code][_eq]", LANGUAGE);
  url.searchParams.set("fields", "imprint,privacy_policy");

  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const [texts] = (await response.json()).data;
  if (!texts?.imprint || !texts?.privacy_policy) {
    throw new Error(`no ${LANGUAGE} imprint or privacy policy in ${url}`);
  }

  await writeFile(
    target,
    JSON.stringify({ imprint: texts.imprint, privacy: texts.privacy_policy }, null, 2) + "\n"
  );
  console.log(`Fetched imprint and privacy policy from ${API_SERVER}`);
} catch (error) {
  // offline development can go on with the texts of the last fetch
  if (!process.env.CI && existsSync(target)) {
    console.warn(`Could not fetch legal texts, keeping src/legal.json: ${error.message}`);
  } else {
    console.error(`Could not fetch legal texts: ${error.message}`);
    process.exit(1);
  }
}
