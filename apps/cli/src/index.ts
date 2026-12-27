import { generate } from "@afk/generator";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
async function main() {
  const [command, file, target, ...extra] = process.argv.slice(2);
  if (command !== "generate" || !file || !target || extra.length)
    throw Error("用法 pnpm afk generate <配置.json> <新目录>");
  const assets = generate(JSON.parse(await readFile(file, "utf8")));
  await mkdir(target);
  try {
    for (const [name, content] of Object.entries(assets))
      await writeFile(join(target, name), content, { flag: "wx" });
  } catch (error) {
    await rm(target, { recursive: true });
    throw error;
  }
  console.log("已生成 " + target + "  " + Object.keys(assets).join(", "));
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
