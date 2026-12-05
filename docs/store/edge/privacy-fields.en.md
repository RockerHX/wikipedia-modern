# Partner Center privacy fields

Paste the text from each section into its corresponding field. These statements describe the production build; recheck them whenever its behavior changes.

## Single Purpose Description

Provide a modern reading layout for supported Wikipedia desktop article pages, including light and dark themes, article contents navigation, and loading transitions. Article content is processed locally and is not sent to the developer.

## Permission justification — storage

The extension uses chrome.storage.local to save the user's light or dark theme preference on their device. It does not use cloud sync, collect browsing history, or transmit these settings to a developer server. Development-only tools are excluded from the store build.

## Wikipedia site access / content-script matching

Content scripts and CSS are limited to https://*.wikipedia.org/wiki/* and https://*.wikipedia.org/zh-*/*. They read and restyle the current article DOM, create a section navigation sidebar, highlight the current section during scrolling, and show loading transitions. Running at document_start prevents the original page layout flashing before the reading view appears. Unsupported page types release the loading state and retain the original layout. The extension does not request access to all websites, the tabs API, or the history API.

## Are you using remote code?

Select: **No, I am not using remote code.**

All extension JavaScript and CSS are included in the uploaded package. Normal page resources loaded by Wikipedia are not remotely hosted extension code.

## Data usage

To disclose the production build's local handling in the dashboard, select **Website content** and **User activity**. The extension reads the current article DOM (text, images, and links) to render its reading layout, and observes the visible section while the user scrolls so it can highlight that section. This processing stays on the device: article content, URLs, and interaction records are not sent to the developer or third parties, and no browsing or scroll history is stored. The only persistent setting is the light/dark theme preference in `chrome.storage.local`.

Leave personally identifiable information, health, financial/payment, authentication, personal communications, location, and web history unchecked. Select all three certification statements: the extension does not sell or transfer data to third parties; does not use or transfer it for purposes unrelated to its single purpose; and does not use it for creditworthiness or lending. These are accurate because the extension has no analytics, developer server, or third-party data transfer.

If the dashboard labels these categories as “collected,” its public disclosure should be read together with the privacy policy: the extension accesses this content and activity transiently to provide the reading feature, but does not retain or transmit them. Do not claim that the extension never accesses page content.

## Privacy Policy URL

https://github.com/RockerHX/wikipedia-modern/blob/main/PRIVACY.md

This URL is intended for submission only after the policy has been pushed to the public repository and verified accessible without signing in. Creating the local file alone does not publish the policy. The current local branch has not yet been pushed.
