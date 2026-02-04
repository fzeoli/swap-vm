#!/usr/bin/env node
/**
 * Patches npm packages for Hardhat 3 compatibility.
 *
 * Hardhat 3 uses strict ESM module resolution and checks package.json#exports
 * before allowing access to files. Packages that don't export their Solidity
 * contracts will fail to compile.
 *
 * This script:
 * 1. Adds exports wildcards for Solidity contracts to @1inch/solidity-utils
 * 2. Removes nested @openzeppelin/contracts to ensure consistent types
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nodeModules = path.join(__dirname, '..', 'node_modules');

// Patch @1inch/solidity-utils to export Solidity contracts
function patchSolidityUtils() {
  const pkgPath = path.join(nodeModules, '@1inch', 'solidity-utils', 'package.json');

  if (!fs.existsSync(pkgPath)) {
    console.log('[@1inch/solidity-utils] Package not found, skipping patch');
    return;
  }

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

  // Check if already patched
  if (pkg.exports && pkg.exports['./contracts/*']) {
    console.log('[@1inch/solidity-utils] Already patched');
    return;
  }

  // Add exports for Solidity contracts
  pkg.exports = {
    '.': pkg.exports?.['.'] || './dist/src/index.js',
    './hardhat-setup': pkg.exports?.['./hardhat-setup'] || './dist/hardhat-setup/index.js',
    './docgen': pkg.exports?.['./docgen'] || './dist/docgen/index.js',
    './contracts/*': './contracts/*'
  };

  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
  console.log('[@1inch/solidity-utils] Patched exports for Hardhat 3 compatibility');
}

// Remove nested @openzeppelin/contracts to prevent type conflicts
function removeNestedOpenzeppelin() {
  const nestedPath = path.join(nodeModules, '@1inch', 'solidity-utils', 'node_modules', '@openzeppelin');

  if (!fs.existsSync(nestedPath)) {
    console.log('[@openzeppelin/contracts] No nested version found');
    return;
  }

  fs.rmSync(nestedPath, { recursive: true, force: true });
  console.log('[@openzeppelin/contracts] Removed nested version to prevent type conflicts');
}

console.log('Patching packages for Hardhat 3 compatibility...\n');

try {
  patchSolidityUtils();
  removeNestedOpenzeppelin();
  console.log('\nPatching complete!');
} catch (error) {
  console.error('Error during patching:', error);
  process.exit(1);
}
