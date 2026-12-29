import CopyText from '../../Webhook/components/CopyText';
import { isReporterOnline } from '../center';
import { formatField, getLabel } from '../schema';
import { formatBytes, formatNumber, isBlank } from '../utils';

export const getUsage = item => {
  const used = formatBytes(item.usedBytes ?? 0);
  return isBlank(item.quotaMB) ? used : `${used} / ${formatBytes(item.quotaMB * 1024 * 1024)}`;
};

export const getOnline = item => {
  const list = item.reporters || [];
  return `${list.filter(reporter => isReporterOnline(reporter)).length} / ${list.length}`;
};

export const getStatus = (formatMessage, item) =>
  item.enabled ? { type: 'success', text: formatMessage({ id: 'AppEnabled' }) } : { type: 'default', text: formatMessage({ id: 'AppDisabled' }) };

const getColumns = ({ formatMessage, onOpen }) => [
  {
    name: 'title',
    title: getLabel(formatMessage, 'title'),
    width: 180,
    renderType: 'main',
    getValueOf: item => item.title || item.app,
    onClick: ({ colItem }) => onOpen(colItem)
  },
  { name: 'app', title: formatMessage({ id: 'AppId' }), width: 140, getValueOf: item => formatField(formatMessage, 'app', item.app) },
  { name: 'enabled', title: formatMessage({ id: 'Status' }), width: 100, renderType: 'status', getValueOf: item => getStatus(formatMessage, item) },
  { name: 'reporters', title: formatMessage({ id: 'ReportersOnline' }), width: 130, getValueOf: getOnline },
  { name: 'usedBytes', title: formatMessage({ id: 'StorageUsage' }), width: 180, getValueOf: getUsage },
  { name: 'rateLimit', title: getLabel(formatMessage, 'rateLimit'), width: 150, getValueOf: item => formatNumber(item.rateLimit) },
  { name: 'env', title: getLabel(formatMessage, 'env'), width: 120, getValueOf: item => formatField(formatMessage, 'env', item.env) },
  { name: 'clientKey', title: getLabel(formatMessage, 'clientKey'), width: 240, getValueOf: item => <CopyText value={item.clientKey} /> }
];

export default getColumns;
