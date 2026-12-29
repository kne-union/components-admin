import { Button, Spin, Tooltip, Typography } from 'antd';
import { InfoCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import JsonView from '@kne/json-view';
import '@kne/json-view/dist/index.css';
import CopyText from '../../Webhook/components/CopyText';
import StatusTag from '../../Webhook/components/StatusTag';
import FieldGrid from '../../Webhook/components/FieldList';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import { ENUMS, formatField, getEnum, getLabel, getLinkPath } from '../schema';
import { isBlank, toText } from '../utils';
import { useAudit } from './hooks';
import style from '../style.module.scss';

export { CopyText, StatusTag };
export { default as DetailHero } from '../../Webhook/components/DetailHero';

export const EmptyHint = ({ text, children }) => {
  const { formatMessage } = useAudit();
  return (
    <div className={dashboardStyle.empty}>
      <div>{text || formatMessage({ id: 'NoData' })}</div>
      {children ? <div className={style.emptyActions}>{children}</div> : null}
    </div>
  );
};

export const RefreshButton = ({ onClick }) => {
  const { formatMessage } = useAudit();
  const label = formatMessage({ id: 'Refresh' });
  return (
    <Tooltip title={label}>
      <Button type="text" size="small" icon={<ReloadOutlined />} aria-label={label} onClick={onClick} />
    </Tooltip>
  );
};

/** 请求三态：加载、失败重试、空数据 */
export const RequestView = ({ request, onRetry, emptyText, children }) => {
  const { formatMessage } = useAudit();
  if (request.loading) {
    return (
      <div className={dashboardStyle.emptyLarge}>
        <Spin />
      </div>
    );
  }
  if (request.error) {
    return (
      <EmptyHint text={formatMessage({ id: 'LoadFailed' })}>
        <Button size="small" onClick={onRetry || request.reload}>
          {formatMessage({ id: 'Retry' })}
        </Button>
      </EmptyHint>
    );
  }
  if (!request.data || Object.keys(request.data).length === 0) return <EmptyHint text={emptyText} />;
  return children(request.data);
};

/** 带统计口径说明的标题 */
export const TipLabel = ({ label, tip }) => (
  <Tooltip title={tip}>
    <span className={style.tipLabel}>
      {label}
      <InfoCircleOutlined />
    </span>
  </Tooltip>
);

export const IdLink = ({ field, value, app }) => {
  const { go, center } = useAudit();
  const target = getLinkPath(field, value, center ? app : undefined);
  if (!target) return toText(value);
  return (
    <Typography.Link
      onClick={event => {
        event.stopPropagation();
        go(target.path, target.query);
      }}
    >
      {toText(value)}
    </Typography.Link>
  );
};

const COPY_FIELDS = ['id', 'eventId', 'actorId', 'visitorId', 'sessionId', 'traceId', 'bizId', 'clientKey', 'targetId'];
const FULL_FIELDS = [
  'ua',
  'pageUrl',
  'referrer',
  'identities',
  'sessionId',
  'traceId',
  'visitorId',
  'id',
  'eventId',
  'clientKey',
  'allowedOrigins',
  'path'
];

/** 记录字段网格：空值不展示，ID 可复制并跳转 */
export const FieldList = ({ data, fields, column = 1 }) => {
  const { formatMessage } = useAudit();
  const items = fields
    .filter(field => !isBlank(data[field]))
    .map(field => {
      const value = data[field];
      let content = formatField(formatMessage, field, value);
      if (ENUMS[field]) content = <StatusTag {...getEnum(formatMessage, field, value)} />;
      else if (COPY_FIELDS.includes(field)) {
        content = (
          <CopyText value={toText(value)} wrap>
            <IdLink field={field} value={value} app={data.app} />
          </CopyText>
        );
      }
      return { label: getLabel(formatMessage, field), value: content, full: FULL_FIELDS.includes(field) };
    });
  return items.length ? <FieldGrid items={items} column={column} /> : <EmptyHint />;
};

/** 上报的文本一律放进 <pre> 按纯文本输出 */
export const TextBlock = ({ value }) => <pre className={style.textBlock}>{toText(value)}</pre>;

export const DataBlock = ({ value }) =>
  value && typeof value === 'object' ? (
    <div className={style.jsonBlock}>
      <JsonView data={value} collapsedFrom={3} />
    </div>
  ) : (
    <TextBlock value={value} />
  );

export const RecordTable = ({ list, columns, rowKey = 'id', emptyText, renderMobile = true }) => {
  const { Table } = useAudit();
  if (!list || list.length === 0) return <EmptyHint text={emptyText} />;
  return <Table rowKey={rowKey} size="small" controllerOpen={false} renderMobile={renderMobile} dataSource={list} columns={columns} />;
};
