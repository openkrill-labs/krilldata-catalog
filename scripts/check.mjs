// Validates every catalog file and health.json against catalog/schema. Exit 1 with each problem printed.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
for (const name of readdirSync("catalog/schema")) ajv.addSchema(read(`catalog/schema/${name}`), name);
const problems = [];
const check = (schema, data, where) => {
  const validate = ajv.getSchema(schema);
  if (!validate(data)) for (const e of validate.errors) problems.push(`${where}${e.instancePath}: ${e.message}`);
};

const platforms = read("catalog/platforms.json");
check("platforms.schema.json", platforms, "catalog/platforms.json");
const listed = new Set(platforms.platforms.flatMap((p) => p.endpoints.map((r) => `${p.id}/${r}`)));
const ids = new Set();
for (const platform of readdirSync("catalog/endpoints")) {
  for (const name of readdirSync(`catalog/endpoints/${platform}`)) {
    const where = `catalog/endpoints/${platform}/${name}`;
    const entry = read(where);
    check("endpoint.schema.json", entry, where);
    if (entry.platform !== platform || `${String(entry.resource).replaceAll("/", ".")}.json` !== name || entry.id !== `${entry.platform}/${entry.resource}`) {
      problems.push(`${where}: id, platform and resource must match the file path`);
    }
    for (const p of entry.providers ?? []) {
      for (const from of Object.keys(p.params ?? {})) if (!(from in entry.input.properties)) problems.push(`${where}: params maps unknown input ${from}`);
    }
    if (!listed.has(entry.id)) problems.push(`${where}: not listed in catalog/platforms.json`);
    ids.add(entry.id);
  }
}
for (const id of listed) if (!ids.has(id)) problems.push(`catalog/platforms.json: ${id} has no endpoint file`);
if (existsSync("health.json")) check("health.schema.json", read("health.json"), "health.json");

if (problems.length) {
  for (const p of problems) console.error(p);
  process.exit(1);
}
console.log(`ok: ${ids.size} endpoints on ${platforms.platforms.length} platforms${existsSync("health.json") ? ", health.json valid" : ""}`);
