/**
 * Postinstall script for AionUi
 * Handles native module installation for different environments
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { rebuildSingleModule, verifyModuleBinary } = require('./rebuildNativeModules');

// Note: web-tree-sitter is now a direct dependency in package.json
// No need for symlinks or copying - npm will install it directly to node_modules

const PROJECT_ROOT = path.resolve(__dirname, '..');
const SQLITE_MODULE_NAME = 'better-sqlite3';
const SQLITE_MODULE_ROOT = path.join(PROJECT_ROOT, 'node_modules', SQLITE_MODULE_NAME);

function normalizeArch(arch) {
  if (arch === 'x64' || arch === 'arm64' || arch === 'ia32') return arch;
  if (arch === 'armv7l') return 'arm';
  return arch;
}

function verifySqliteBinary() {
  if (!fs.existsSync(SQLITE_MODULE_ROOT)) {
    throw new Error(`${SQLITE_MODULE_NAME} is not installed under node_modules`);
  }

  if (!verifyModuleBinary(SQLITE_MODULE_ROOT, SQLITE_MODULE_NAME)) {
    throw new Error(`${SQLITE_MODULE_NAME} native binary was not generated`);
  }
}

function installWithElectronBuilder(electronVersion) {
  console.log('Local environment, installing app deps');
  execSync('bunx electron-builder install-app-deps', {
    stdio: 'inherit',
    cwd: PROJECT_ROOT,
    env: {
      ...process.env,
      npm_config_runtime: 'electron',
      npm_config_target: electronVersion,
      npm_config_arch: normalizeArch(process.arch),
      npm_config_target_arch: normalizeArch(process.arch),
      npm_config_build_from_source: 'false',
    },
  });
}

function fallbackRebuild(electronVersion) {
  console.log(`Falling back to targeted rebuild for ${SQLITE_MODULE_NAME}`);
  const success = rebuildSingleModule({
    moduleName: SQLITE_MODULE_NAME,
    moduleRoot: SQLITE_MODULE_ROOT,
    platform: process.platform,
    arch: process.arch,
    electronVersion,
    projectRoot: PROJECT_ROOT,
    forceRebuild: false,
  });

  if (!success) {
    throw new Error(`Failed to rebuild ${SQLITE_MODULE_NAME} for Electron ${electronVersion}`);
  }
}

function runPostInstall() {
  try {
    // Check if we're in a CI environment
    const isCI = process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true';
    const electronVersion = require('../package.json').devDependencies.electron.replace(/^[~^]/, '');

    console.log(`Environment: CI=${isCI}, Electron=${electronVersion}`);

    if (isCI) {
      // In CI, skip rebuilding to use prebuilt binaries for better compatibility
      // 在 CI 中跳过重建，使用预编译的二进制文件以获得更好的兼容性
      console.log('CI environment detected, skipping rebuild to use prebuilt binaries');
      console.log('Native modules will be handled by electron-forge during packaging');
    } else {
      installWithElectronBuilder(electronVersion);

      try {
        verifySqliteBinary();
      } catch (verificationError) {
        console.warn(`Verification after install-app-deps failed: ${verificationError.message}`);
        fallbackRebuild(electronVersion);
        verifySqliteBinary();
      }
    }
  } catch (e) {
    console.error('Postinstall failed:', e.message);
    // Don't exit with error code to avoid breaking installation
  }
}

// Only run if this script is executed directly
if (require.main === module) {
  runPostInstall();
}

module.exports = runPostInstall;
