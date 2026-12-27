import { project } from "./project";
import { generate } from "@afk/generator";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join, dirname } from "node:path";
async function main() {
  const [command, file, target, ...extra] = process.argv.slice(2);
  if (
    !["generate", "init"].includes(command) ||
    !file ||
    !target ||
    extra.length
  )
    throw Error("用法 pnpm afk <generate|init> <配置.json> <新目录>");
  const input = JSON.parse(await readFile(file, "utf8"));
  const assets = command === "init" ? await project(input) : generate(input);
  await mkdir(target);
  try {
    for (const [name, content] of Object.entries(assets)) {
      await mkdir(dirname(join(target, name)), { recursive: true });
      await writeFile(join(target, name), content, { flag: "wx" });
    }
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
