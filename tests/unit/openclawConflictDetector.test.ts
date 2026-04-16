import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { APP_BRAND_NAME } from '@/common/config/branding';
import { getConflictResolutionSteps } from '@process/services/openclawConflictDetector';

describe('openclawConflictDetector branding', () => {
  const originalConfigPath = process.env.OPENCLAW_CONFIG_PATH;
  let tempDir = '';
  let configPath = '';

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'openclaw-conflict-'));
    configPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(configPath, '{}', 'utf8');
    process.env.OPENCLAW_CONFIG_PATH = configPath;
  });

  afterEach(() => {
    if (originalConfigPath === undefined) {
      delete process.env.OPENCLAW_CONFIG_PATH;
    } else {
      process.env.OPENCLAW_CONFIG_PATH = originalConfigPath;
    }

    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('uses the configured brand name in conflict resolution steps', () => {
    const steps = getConflictResolutionSteps('telegram');
    const summary = steps.join('\n');

    expect(summary).toContain(APP_BRAND_NAME);
    expect(summary).toContain(`${APP_BRAND_NAME} Channels`);
    expect(summary).toContain(configPath);
    expect(summary).not.toContain('AionUi Channels');
  });
});
