import { defineLoader } from "vitepress";
import { catalogs, isPublicPackage } from "./data.ts";
import { forEachPackage, formatDay, getCumulativeDownloads, getLatestDownloadDay } from "./npm-downloads.ts";

interface DownloadData {
  through: string | null;
  totals: Record<string, number | null>;
}

export declare const data: DownloadData;

export default defineLoader({
  async load(): Promise<DownloadData> {
    const through = await getLatestDownloadDay();
    if (through === null) return { through: null, totals: {} };

    const publicNames = new Set(Object.values(catalogs).flatMap((groups) =>
      groups.flatMap((group) => group.packages.filter(isPublicPackage).map((pkg) => pkg.name))
    ));
    const totals: DownloadData["totals"] = Object.fromEntries([...publicNames].map(name => [name, null]));
    await forEachPackage(publicNames, async (name) => {
      totals[name] = await getCumulativeDownloads(name, through);
    });
    return { through: formatDay(through), totals };
  },
});
