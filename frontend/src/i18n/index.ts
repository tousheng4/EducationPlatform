/**
 * i18n module entry point.
 * Currently only supports zh-CN. Add other locales here as needed.
 */

import zhCN from './zh-CN';

export { zhCN };

/** The active locale strings — default to zh-CN. */
export const t = zhCN;

export default zhCN;
