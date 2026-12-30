import { ENUMS, KINDS, formatField, getEnum, getLabel, getLogText, getRecordStatus, getSummary } from './schema';
import createCardRenders from '../Webhook/components/cardRenders';
import { IdLink, StatusTag } from './components/ui';
import { formatDuration, formatTime, isBlank, toText } from './utils';

const WIDTHS = { message: 280, route: 200, occurredAt: 180, actorId: 150, target: 220, startedAt: 180, lastSeenAt: 180, visitorId: 220 };
const LINKS = ['actorId', 'visitorId', 'sessionId', 'traceId', 'bizId'];

/** 通用列：枚举用状态标签，关联 ID 可下钻，其余按字段类型格式化 */
export const getColumns = (formatMessage, fields, renders = {}) =>
  fields.map(name => {
    const column = { name, title: getLabel(formatMessage, name), width: WIDTHS[name] || 120 };
    if (renders[name]) return { ...column, ...renders[name] };
    if (ENUMS[name])
      return { ...column, renderType: 'status', getValueOf: item => (isBlank(item[name]) ? null : getEnum(formatMessage, name, item[name])) };
    if (LINKS.includes(name)) return { ...column, renderType: 'id', getValueOf: item => <IdLink field={name} value={item[name]} app={item.app} /> };
    return { ...column, ellipsis: true, getValueOf: item => formatField(formatMessage, name, item[name]) };
  });

const getTarget = item => [item.targetType, item.targetId].filter(value => !isBlank(value)).join(' / ') || '-';

/** 记录列表：首列为主信息，点击进入详情 */
export const getRecordColumns = ({ formatMessage, kind, onOpen, onTrace, hidden = [] }) => {
  const main = getValueOf => ({ renderType: 'main', width: 260, getValueOf, onClick: ({ colItem }) => onOpen(colItem) });
  const renders = {
    action: main(item => toText(item.action)),
    name: main(item => toText(item.name)),
    request: main(item => [item.method, item.route || item.path].filter(Boolean).join(' ') || '-'),
    target: { getValueOf: getTarget, ellipsis: true }
  };
  if (kind === 'log') {
    Object.assign(renders, {
      message: { ...main(getLogText), width: 420 },
      level: { width: 100, renderType: 'status', getValueOf: item => getEnum(formatMessage, 'logLevel', item.level) }
    });
  }
  return [
    ...getColumns(
      formatMessage,
      KINDS[kind].columns.filter(name => !hidden.includes(name)),
      renders
    ),
    {
      name: 'options',
      title: formatMessage({ id: 'Operations' }),
      renderType: 'options',
      fixed: 'right',
      getValueOf: item => [
        { children: formatMessage({ id: 'ViewDetail' }), onClick: () => onOpen(item) },
        ...(item.traceId ? [{ children: formatMessage({ id: 'ViewTrace' }), onClick: () => onTrace(item) }] : [])
      ]
    }
  ];
};

/** 移动端与卡片模式 */
export const getRecordCards = ({ formatMessage, kind, onOpen }) =>
  createCardRenders(item => ({
    title: getSummary({ ...item, kind }),
    extra: <StatusTag {...getRecordStatus(formatMessage, { ...item, kind })} />,
    subtitle: formatTime(item.occurredAt),
    onClick: () => onOpen(item),
    fields: [
      kind === 'log'
        ? { label: getLabel(formatMessage, 'module'), value: toText(item.module) }
        : { label: getLabel(formatMessage, 'actorId'), value: toText(item.actorId) },
      kind === 'log' && { label: getLabel(formatMessage, 'instanceId'), value: toText(item.instanceId) },
      kind === 'api_call' && { label: getLabel(formatMessage, 'durationMs'), value: formatDuration(item.durationMs) },
      kind === 'event' && { label: getLabel(formatMessage, 'route'), value: toText(item.route) },
      kind === 'action' && { label: getLabel(formatMessage, 'target'), value: getTarget(item) }
    ].filter(Boolean)
  }));
