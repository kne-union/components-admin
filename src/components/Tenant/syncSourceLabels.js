export const SOURCE_LOCALE_IDS = {
  wecom: 'SourceWecom',
  dingtalk: 'SourceDingtalk',
  beisen: 'SourceBeisen'
};

export const formatSyncSourceLabel = (source, formatMessage, fallback) => {
  if (!source) {
    return '';
  }
  const id = SOURCE_LOCALE_IDS[source];
  if (id && formatMessage) {
    return formatMessage({ id });
  }
  return fallback ?? source;
};