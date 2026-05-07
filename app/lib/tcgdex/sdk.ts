// Central place to configure TCG Dex SDK
import TCGdex from "@tcgdex/sdk";
const tcgdex = new TCGdex("en");
tcgdex.setCacheTTL(3600);

export default tcgdex;
