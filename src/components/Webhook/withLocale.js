import { createWithIntlProvider, createIntl } from '@kne/react-intl';
import zhCN from './locale/zh-CN';
import enUS from './locale/en-US';

const messages = {
  'zh-CN': zhCN,
  'en-US': enUS
};

const namespace = 'components-admin:Webhook';

const withLocale = createWithIntlProvider({
  defaultLocale: 'zh-CN',
  messages,
  namespace
});

export const createFormatMessage = locale => {
  const { formatMessage } = createIntl({ locale, messages, namespace });
  return formatMessage;
};

export default withLocale;
