const PREVIEW_BOT_REGEX =
  /TelegramBot|WhatsApp|Discordbot|Slackbot|Twitterbot|facebookexternalhit|Facebot|LinkedInBot|Pinterest|Snapchat|Applebot|iMessageLinkPreviews|vkShare|SkypeUriPreview|Google-InspectionTool|Mediapartners-Google/i;

/**
 * Identifies messaging/social link-preview crawlers so opening a preview snippet in chat
 * does not consume a One-Time View (`Once`) short link before the recipient clicks it.
 */
export function isPreviewBot(userAgent?: string): boolean {
  return Boolean(userAgent && PREVIEW_BOT_REGEX.test(userAgent));
}
