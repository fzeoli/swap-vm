import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import * as fs from "fs";
import * as path from "path";

interface ChainConfig {
  aqua: Record<string, string>;
  weth: Record<string, string>;
  swapVmRouterName: Record<string, string>;
  swapVmRouterVersion: Record<string, string>;
}

function getConfig(chainId: string): {
  aquaAddress: string;
  wethAddress: string;
  name: string;
  version: string;
} {
  const configPath = path.join(__dirname, "../../config/constants.json");
  const config: ChainConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));

  const aquaAddress = config.aqua[chainId];
  const wethAddress = config.weth[chainId];
  const name = config.swapVmRouterName[chainId];
  const version = config.swapVmRouterVersion[chainId];

  if (!aquaAddress || aquaAddress === "0x0000000000000000000000000000000000000000") {
    throw new Error(`Aqua address not configured for chain ${chainId}`);
  }
  if (!wethAddress || wethAddress === "0x0000000000000000000000000000000000000000") {
    throw new Error(`WETH address not configured for chain ${chainId}`);
  }
  if (!name) {
    throw new Error(`Router name not configured for chain ${chainId}`);
  }
  if (!version) {
    throw new Error(`Router version not configured for chain ${chainId}`);
  }

  return { aquaAddress, wethAddress, name, version };
}

const LimitSwapVMRouterModule = buildModule("LimitSwapVMRouter", (m) => {
  // Parameters can be overridden at deployment time
  const aquaAddress = m.getParameter("aquaAddress");
  const wethAddress = m.getParameter("wethAddress");
  const name = m.getParameter("name", "LimitSwapVMRouter");
  const version = m.getParameter("version", "1.0.0");

  const limitSwapVMRouter = m.contract("LimitSwapVMRouter", [
    aquaAddress,
    wethAddress,
    name,
    version,
  ]);

  return { limitSwapVMRouter };
});

export default LimitSwapVMRouterModule;
