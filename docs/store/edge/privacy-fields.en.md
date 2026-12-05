# Partner Center privacy fields

Paste the text from each section into its corresponding field. These statements describe the production build; recheck them whenever its behavior changes.

## Single Purpose Description

Provide a modern reading layout for supported Wikipedia desktop article pages, including light and dark themes, article contents navigation, and loading transitions. Wikipedia article content is not translated or sent to the developer.

## Permission justification — storage

The extension uses chrome.storage.local to save the user's light or dark theme preference on their device. It does not use cloud sync, collect browsing history, or transmit these settings to a developer server. Development-only tools are excluded from the store build.

## Wikipedia site access / content-script matching

Content scripts and CSS are limited to https://*.wikipedia.org/wiki/* and https://*.wikipedia.org/zh-*/*. They read and restyle the current article DOM, create a section navigation sidebar, highlight the current section during scrolling, and show loading transitions. Running at document_start prevents the original page layout flashing before the reading view appears. Unsupported page types release the loading state and retain the original layout. The extension does not request access to all websites, the tabs API, or the history API.

## Are you using remote code?

Select: **No, I am not using remote code.**

All extension JavaScript and CSS are included in the uploaded package. Normal page resources loaded by Wikipedia are not remotely hosted extension code.

## Data usage

For the current production build, no user-data collection categories apply: page content is processed locally for the reading interface; no data is collected for the developer or transmitted to a developer service. The only persistent extension setting is the local theme preference. Do not describe the extension as never accessing page content: it needs the DOM to provide its disclosed functionality.

Review the exact dashboard wording before selecting the data-usage certifications. The extension does not sell user data, use or transfer it for unrelated purposes, or use it to assess creditworthiness or for lending purposes. If a field asks about local access or handling as well as collection, describe the local DOM processing and storage above rather than claiming the extension does not handle any data.

## Privacy Policy URL

https://github.com/RockerHX/wikipedia-modern/blob/main/PRIVACY.md

This URL is intended for submission only after the policy has been pushed to the public repository and verified accessible without signing in. Creating the local file alone does not publish the policy.
