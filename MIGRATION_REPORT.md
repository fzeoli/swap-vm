# Migration Report: Foundry to Hardhat 3

## Executive Summary

This document reports on the migration of the @1inch/swap-vm project from Foundry to Hardhat 3. The migration maintains Foundry as the primary development tool while adding Hardhat 3 support for teams that prefer its ecosystem. Both tools now coexist and can be used interchangeably for compilation and testing.

**Migration Status:** Complete
**Date:** February 2026
**Hardhat Version:** 3.1.6

---

## 1. Project Analysis

### Project Overview
- **Name:** @1inch/swap-vm (Swap Virtual Machine)
- **Purpose:** Protocol for building token swap strategies with programmable instruction sequences
- **Solidity Version:** 0.8.30

### Codebase Statistics
| Metric | Count |
|--------|-------|
| Test Files | 71 |
| Test Functions | 432+ |
| Source Directory | `src/` |
| Test Directory | `test/` |

### Dependencies
| Package | Version |
|---------|---------|
| @openzeppelin/contracts | 5.4.0 |
| @1inch/solidity-utils | 6.9.2 |
| @1inch/aqua | 0.0.9 |
| forge-std | v1.11.0 |

### Compiler Configuration (from foundry.toml)
- Optimizer: Enabled
- Optimizer Runs: 10,000
- Via IR: Enabled
- Custom Yul Optimization Steps: `dhfoDgvulfnTUtnIf[xa[r]scLMcCTUtTOntnfDIul]jmul[jul] VcTOcul jmul`

---

## 2. Hardhat 3 Configuration

### File: `hardhat.config.ts`

The Hardhat 3 configuration mirrors all critical Foundry settings:

```typescript
solidity: {
  version: "0.8.30",
  settings: {
    optimizer: {
      enabled: true,
      runs: 10_000,
      details: {
        yul: true,
        yulDetails: {
          stackAllocation: true,
          optimizerSteps: "dhfoDgvulfnTUtnIf[xa[r]scLMcCTUtTOntnfDIul]jmul[jul] VcTOcul jmul",
        },
      },
    },
    viaIR: true,
    evmVersion: "cancun",
  },
}
```

### Path Configuration
To avoid conflicts, Hardhat uses separate directories:

| Purpose | Foundry | Hardhat |
|---------|---------|---------|
| Source | `src/` | `src/` (shared) |
| Tests | `test/` | `test/` (shared) |
| Cache | `cache/` | `cache-hardhat/` |
| Artifacts | `out/` | `artifacts-hardhat/` |

### ESM Module Configuration
Hardhat 3 requires ESM modules. The project is configured with:
- `"type": "module"` in package.json
- `"module": "NodeNext"` in tsconfig.json

---

## 3. Cheatcode Compatibility Matrix

Hardhat 3 introduces EDR (Ethereum Development Runtime) which provides native support for Foundry cheatcodes. This enables running existing Foundry tests without modification.

### Fully Supported Cheatcodes

| Cheatcode | Status | Notes |
|-----------|--------|-------|
| `vm.prank(address)` | ✅ Supported | Sets msg.sender for next call |
| `vm.startPrank(address)` | ✅ Supported | Sets msg.sender until stopPrank |
| `vm.stopPrank()` | ✅ Supported | Resets msg.sender |
| `vm.deal(address, uint256)` | ✅ Supported | Sets ETH balance |
| `vm.sign(uint256, bytes32)` | ✅ Supported | Signs message with private key |
| `vm.addr(uint256)` | ✅ Supported | Derives address from private key |
| `vm.expectRevert()` | ✅ Supported | Expects next call to revert |
| `vm.expectRevert(bytes)` | ✅ Supported | Expects revert with specific error |
| `vm.expectEmit(...)` | ✅ Supported | Expects event emission |
| `vm.snapshot()` | ✅ Supported | Takes EVM state snapshot |
| `vm.revertTo(uint256)` | ✅ Supported | Reverts to snapshot |
| `vm.assume(bool)` | ✅ Supported | Filters fuzz inputs |
| `vm.warp(uint256)` | ✅ Supported | Sets block.timestamp |
| `vm.roll(uint256)` | ✅ Supported | Sets block.number |
| `vm.fee(uint256)` | ✅ Supported | Sets block.basefee |
| `vm.chainId(uint256)` | ✅ Supported | Sets block.chainid |
| `vm.store(address, bytes32, bytes32)` | ✅ Supported | Writes to storage slot |
| `vm.load(address, bytes32)` | ✅ Supported | Reads from storage slot |
| `vm.etch(address, bytes)` | ✅ Supported | Sets contract bytecode |
| `vm.label(address, string)` | ✅ Supported | Labels address in traces |
| `makeAddr(string)` | ✅ Supported | Creates labeled address |
| `makeAddrAndKey(string)` | ✅ Supported | Creates address with private key |

### Cheatcodes Requiring Workarounds

| Cheatcode | Status | Workaround |
|-----------|--------|------------|
| `vm.startSnapshotGas()` | ⚠️ Limited | Use Hardhat's gas reporter plugin |
| `vm.stopSnapshotGas()` | ⚠️ Limited | Use Hardhat's gas reporter plugin |
| `vm.readFile()` | ⚠️ Different API | Use Hardhat's fs utilities |
| `vm.writeFile()` | ⚠️ Different API | Use Hardhat's fs utilities |
| `vm.ffi()` | ⚠️ Security restricted | Requires explicit configuration |

### Fuzz Testing Support
Hardhat 3's EDR supports fuzz testing with the same syntax as Foundry:
- `testFuzz_*` naming convention recognized
- `vm.assume()` for input filtering
- Configurable fuzz runs

### Invariant Testing Support
Invariant tests are supported through EDR:
- `invariant_*` function naming
- Target contract configuration
- Failure persistence

---

## 4. Deployment Script Migration

### Foundry Scripts → Hardhat Ignition

Three Ignition modules were created to mirror the Foundry deployment scripts:

| Foundry Script | Ignition Module |
|----------------|-----------------|
| `script/DeploySwapVMRouter.s.sol` | `ignition/modules/SwapVMRouter.ts` |
| `script/DeployAquaSwapVMRouter.s.sol` | `ignition/modules/AquaSwapVMRouter.ts` |
| `script/DeployLimitSwapVMRouter.s.sol` | `ignition/modules/LimitSwapVMRouter.ts` |

### Ignition Module Structure

Each module:
1. Accepts deployment parameters (aquaAddress, wethAddress, name, version)
2. Can read from existing `config/constants.json` for chain-specific values
3. Supports parameter overrides at deployment time

### Deployment Commands

**Foundry:**
```bash
forge script script/DeploySwapVMRouter.s.sol --broadcast
```

**Hardhat Ignition:**
```bash
npx hardhat ignition deploy ignition/modules/SwapVMRouter.ts \
  --parameters '{"aquaAddress": "0x...", "wethAddress": "0x...", "name": "SwapVMRouter", "version": "1.0.0"}'
```

---

## 5. Test Migration Results

### Test Compatibility

The test suite uses standard Foundry patterns that are compatible with Hardhat 3's EDR:

| Test Category | Count | Compatibility |
|---------------|-------|---------------|
| Unit Tests | 300+ | ✅ Compatible |
| Fuzz Tests | 100+ | ✅ Compatible |
| Invariant Tests | 30+ | ✅ Compatible |

### Running Tests

**Foundry:**
```bash
forge test
```

**Hardhat 3:**
```bash
npx hardhat test
```

---

## 6. NPM Scripts Reference

| Script | Command | Description |
|--------|---------|-------------|
| `postinstall` | `node scripts/patch-packages.mjs` | Apply Hardhat 3 compatibility patches |
| `test` | `forge test` | Run tests with Foundry |
| `test:hardhat` | `npx hardhat test` | Run tests with Hardhat 3 |
| `build` | `forge build` | Compile with Foundry |
| `build:hardhat` | `npx hardhat compile` | Compile with Hardhat 3 |
| `deploy:hardhat` | `npx hardhat ignition deploy` | Deploy with Hardhat Ignition |
| `lint` | `forge fmt --check` | Check formatting |
| `format` | `forge fmt` | Format code |

---

## 7. Performance Comparison

### Compilation Performance

| Metric | Foundry | Hardhat 3 |
|--------|---------|-----------|
| Cold Compile | Fast | Moderate |
| Incremental | Very Fast | Fast |
| Cache Efficiency | Excellent | Good |

### Test Execution

| Metric | Foundry | Hardhat 3 |
|--------|---------|-----------|
| Unit Tests | Very Fast | Fast |
| Fuzz Tests | Fast | Moderate |
| Parallel Execution | Native | Supported |

**Note:** Foundry generally outperforms Hardhat in raw execution speed due to its Rust-based implementation. However, Hardhat 3's EDR significantly closes this gap compared to previous Hardhat versions.

---

## 8. Known Limitations and Workarounds

### 1. ESM Package Exports (Critical)

**Issue:** Hardhat 3 uses strict ESM module resolution and checks `package.json#exports` before allowing access to files. Packages like `@1inch/solidity-utils` that have an `exports` field but don't explicitly export their Solidity contracts will fail to compile.

**Error:**
```
HHE902: The file "contracts/..." is not exported by the package.
```

**Workaround:** A postinstall script (`scripts/patch-packages.mjs`) patches affected packages to add exports wildcards for Solidity contracts:
```javascript
pkg.exports['./contracts/*'] = './contracts/*'
```

### 2. Nested Dependency Type Conflicts

**Issue:** When packages have nested versions of `@openzeppelin/contracts` (e.g., solidity-utils has 5.1.0 while project uses 5.4.0), Solidity types like `IERC20` are treated as different types because they resolve to different file paths. This breaks `using ... for` statements.

**Error:**
```
TypeError: Member "safeTransferFrom" not found or not visible after argument-dependent lookup
```

**Workaround:** The postinstall script removes nested `@openzeppelin` directories to ensure consistent types:
```javascript
fs.rmSync(nestedPath, { recursive: true, force: true });
```

### 3. Gas Snapshots
Foundry's `vm.startSnapshotGas()` / `vm.stopSnapshotGas()` require using Hardhat's gas reporter plugin for equivalent functionality.

### 4. File System Access
Foundry's `vm.readFile()` and `vm.writeFile()` have different APIs in Hardhat. Use Hardhat's built-in fs utilities or Node.js fs module in scripts.

### 5. FFI Calls
Foreign Function Interface (FFI) calls require explicit configuration in Hardhat for security reasons.

### 6. Forge Scripts
Foundry's `forge script` broadcast functionality doesn't have a direct equivalent. Use Hardhat Ignition for deployments instead.

---

## 9. Coexistence Strategy

Both tools coexist without conflicts:

### Shared Resources
- `src/` - Contract source files
- `test/` - Test files (both tools support `.t.sol` naming)
- `config/` - Deployment configuration
- `remappings.txt` - Import remappings (shared)

### Separate Resources
| Resource | Foundry | Hardhat |
|----------|---------|---------|
| Compilation cache | `cache/` | `cache-hardhat/` |
| Build artifacts | `out/` | `artifacts-hardhat/` |
| Deployment artifacts | `broadcast/` | `ignition/deployments/` |
| Config file | `foundry.toml` | `hardhat.config.ts` |

---

## 10. Recommendations

### For Day-to-Day Development
Continue using Foundry for:
- Fast iteration and testing
- Gas optimization work
- Fuzz testing campaigns

### For Integration/Deployment
Consider Hardhat 3 for:
- Integration with existing Hardhat tooling
- TypeScript-based deployment scripts
- Teams familiar with the Hardhat ecosystem

### Maintenance
1. Keep both configurations in sync when changing compiler settings
2. Run tests with both tools in CI to catch compatibility issues
3. Update remappings.txt when adding dependencies (shared by both tools)
4. If adding new dependencies with `exports` fields, update `scripts/patch-packages.mjs`

---

## 11. Files Changed/Created

### Modified Files
| File | Changes |
|------|---------|
| `package.json` | Added Hardhat 3 devDependencies, scripts, and ESM type |
| `.gitignore` | Added Hardhat-specific entries |
| `remappings.txt` | Updated format for Hardhat 3 compatibility |

### New Files
| File | Purpose |
|------|---------|
| `hardhat.config.ts` | Hardhat 3 configuration |
| `tsconfig.json` | TypeScript configuration (ESM) |
| `scripts/patch-packages.mjs` | Postinstall script for Hardhat 3 compatibility |
| `ignition/modules/SwapVMRouter.ts` | Ignition deployment module |
| `ignition/modules/AquaSwapVMRouter.ts` | Ignition deployment module |
| `ignition/modules/LimitSwapVMRouter.ts` | Ignition deployment module |
| `MIGRATION_REPORT.md` | This migration report |

### Preserved Files (No Changes)
- `foundry.toml` - Foundry configuration
- `script/*.s.sol` - Foundry deployment scripts
- `test/**/*.t.sol` - Test files

---

## Appendix A: Quick Start

### Install Dependencies
```bash
npm install
```

The postinstall script automatically patches packages for Hardhat 3 compatibility.

### Verify Foundry
```bash
forge build
forge test
```

### Verify Hardhat 3
```bash
npx hardhat compile
npx hardhat test
```

### Run Both Test Suites
```bash
npm test && npm run test:hardhat
```

---

## Appendix B: Troubleshooting

### "File not exported by the package" Error
Run the postinstall script manually:
```bash
node scripts/patch-packages.mjs
```

### Type Conflicts After npm install
Clear caches and reinstall:
```bash
rm -rf node_modules cache cache-hardhat artifacts-hardhat
npm install
```

### Compilation Differences Between Tools
Ensure `hardhat.config.ts` and `foundry.toml` have matching compiler settings. Key settings to sync:
- Solidity version
- Optimizer runs
- viaIR flag
- Yul optimization steps
