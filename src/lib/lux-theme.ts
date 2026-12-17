import { Cormorant_Garamond, Jost } from "next/font/google";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500", "600"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const sans = Jost({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-jost", display: "swap" });

/**
 * Class for the buyer-facing pages (home page, sign-in, buyer catalogue): loads the jewellery fonts and,
 * through the "lux" rule in globals.css, swaps the app's green and gold for noir and rose gold inside it.
 * The staff dashboard does not use it, so it keeps its own theme.
 */
export const LUX = `${display.variable} ${sans.variable} lux`;
