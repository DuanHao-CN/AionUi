import { describe, expect, it } from 'vitest';
import {
  APP_ASSISTANT_NAME,
  APP_BRAND_NAME,
  APP_CLI_NAME,
  APP_REPOSITORY_RELEASES_URL,
  APP_REPOSITORY_URL,
  APP_REPOSITORY_WIKI_URL,
  applyBrandingToResourceBundle,
  applyBrandingToText,
  getRepositoryDiscussionUrl,
  getRepositoryUrl,
  getRepositoryWikiUrl,
} from '@/common/config/branding';
import {
  createHelpCard as createDingTalkHelpCard,
  createMainMenuCard as createDingTalkMainMenuCard,
} from '@process/channels/plugins/dingtalk/DingTalkCards';
import {
  createHelpCard as createLarkHelpCard,
  createMainMenuCard as createLarkMainMenuCard,
} from '@process/channels/plugins/lark/LarkCards';

describe('branding config helpers', () => {
  it('replaces legacy brand names in plain text', () => {
    expect(applyBrandingToText('AionUi - Sign In')).toBe(`${APP_BRAND_NAME} - Sign In`);
    expect(applyBrandingToText('QR Login - AionUI')).toBe(`QR Login - ${APP_BRAND_NAME}`);
    expect(applyBrandingToText('Aion CLI is ready')).toBe(`${APP_CLI_NAME} is ready`);
    expect(applyBrandingToText('Open AionCLI settings')).toBe(`Open ${APP_CLI_NAME} settings`);
  });

  it('preserves URLs while branding nested resource bundles', () => {
    const original = {
      title: 'What can AionUi do?',
      nested: {
        help: 'Open AionUi desktop',
        url: 'https://github.com/iOfficeAI/AionUi/wiki',
      },
    };

    const branded = applyBrandingToResourceBundle(original);

    expect(branded).toEqual({
      title: `What can ${APP_BRAND_NAME} do?`,
      nested: {
        help: `Open ${APP_BRAND_NAME} desktop`,
        url: 'https://github.com/iOfficeAI/AionUi/wiki',
      },
    });
    expect(original.nested.help).toBe('Open AionUi desktop');
  });

  it('builds repository links from the shared config', () => {
    expect(APP_REPOSITORY_URL).toBe(getRepositoryUrl());
    expect(APP_REPOSITORY_RELEASES_URL).toBe(`${APP_REPOSITORY_URL}/releases`);
    expect(APP_REPOSITORY_WIKI_URL).toBe(`${APP_REPOSITORY_URL}/wiki`);
    expect(getRepositoryWikiUrl('Remote-Agent-Guide-Chinese')).toBe(
      `${APP_REPOSITORY_URL}/wiki/Remote-Agent-Guide-Chinese`
    );
    expect(getRepositoryDiscussionUrl(1326)).toBe(`${APP_REPOSITORY_URL}/discussions/1326`);
  });

  it('uses shared branding in channel assistant cards', () => {
    const larkMainMenu = createLarkMainMenuCard();
    const larkHelp = createLarkHelpCard();
    const dingTalkMainMenu = createDingTalkMainMenuCard();
    const dingTalkHelp = createDingTalkHelpCard();

    expect(larkMainMenu.header?.title.content).toBe(APP_ASSISTANT_NAME);
    expect((larkHelp.elements[0] as { content: string }).content).toContain(APP_BRAND_NAME);
    expect(dingTalkMainMenu.title).toBe(APP_ASSISTANT_NAME);
    expect(dingTalkHelp.text).toContain(APP_ASSISTANT_NAME);
    expect(dingTalkHelp.text).toContain(APP_BRAND_NAME);
  });
});
