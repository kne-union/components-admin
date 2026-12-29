import { useRef, useState } from 'react';
import { Alert, App, Button, Input, Select } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { Panel } from '../../../utils/dashboard/ui';
import CardList from '../../MailGateway/CardList';
import { getCenterApps, readStoredApp, resolveApp } from '../center';
import { getColumns } from '../columns';
import { PRIVACY_FIELDS, findUserData } from '../privacy';
import { getLabel, getLinkPath } from '../schema';
import { formatTime, isBlank, requestApi, toCompact, toText } from '../utils';
import { getAppOptions } from './AppScope';
import { useAudit, useCursorList } from './hooks';
import { EmptyHint, RecordTable, RefreshButton } from './ui';
import style from '../style.module.scss';

const HISTORY_SPAN = 180 * 24 * 3600 * 1000;
const TARGETS = { actor: 'actorId', visitor: 'visitorId' };

/** 删除记录取自操作审计 */
const History = ({ app }) => {
  const { apis, center, formatMessage } = useAudit();
  const [to] = useState(() => Date.now() + 24 * 3600 * 1000);
  const { list, loading, error, hasMore, loadMore, reload } = useCursorList(
    apis.action?.list,
    toCompact({ action: 'audit.removeUserData', app, from: to - HISTORY_SPAN, to })
  );
  const t = id => formatMessage({ id });
  const typeOf = item => (TARGETS[item.targetType] ? getLabel(formatMessage, TARGETS[item.targetType]) : toText(item.targetType));
  const columns = getColumns(formatMessage, ['targetType', 'targetId', center && 'app', 'actorId', 'occurredAt'].filter(Boolean), {
    targetType: { width: 120, title: t('PrivacyField'), getValueOf: typeOf },
    targetId: { width: 280, title: t('PrivacyValue'), getValueOf: item => toText(item.targetId) },
    app: { width: 160, getValueOf: item => toText(item.payload?.app) },
    actorId: { title: t('PrivacyOperator'), getValueOf: item => toText(item.actorId) },
    occurredAt: { title: t('PrivacySubmittedAt'), getValueOf: item => formatTime(item.occurredAt) }
  });
  return (
    <Panel title={t('PrivacyHistory')} subtitle={t('PrivacyHistoryHint')} extra={<RefreshButton onClick={reload} />}>
      {error ? (
        <EmptyHint text={t('LoadFailed')}>
          <Button size="small" onClick={reload}>
            {t('Retry')}
          </Button>
        </EmptyHint>
      ) : (
        <RecordTable
          list={list}
          columns={columns}
          emptyText={t(loading ? 'PrivacyLoading' : 'PrivacyHistoryEmpty')}
          renderMobile={props => (
            <CardList
              {...props}
              renderItem={item => ({
                title: toText(item.targetId),
                subtitle: formatTime(item.occurredAt),
                fields: [
                  { label: t('PrivacyField'), value: typeOf(item) },
                  { label: t('PrivacyOperator'), value: toText(item.actorId) }
                ]
              })}
            />
          )}
        />
      )}
      {hasMore && !error ? (
        <Button type="link" loading={loading} onClick={loadMore}>
          {t('LoadMore')}
        </Button>
      ) : null}
    </Panel>
  );
};

/** 删除用户数据：先按 ID 查找，确认影响范围后再删除，提交后可复查 */
const Privacy = () => {
  const { apis, ajax, formatMessage, confirmModal, center, go } = useAudit();
  const { message } = App.useApp();
  const [app, setApp] = useState(() => (center ? resolveApp(center, null, readStoredApp(apis.app?.list)) : undefined));
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState([]);
  const [version, setVersion] = useState(0);
  const token = useRef(0);
  const t = (id, values) => formatMessage({ id }, values);
  const historyApp = center ? getCenterApps(center).find(item => item.self)?.app || center.selfApp : undefined;

  const reset = () => {
    token.current += 1;
    setLoading(false);
    setResult(null);
    setSubmitted([]);
  };
  const search = async (value, rechecked) => {
    token.current += 1;
    const current = token.current;
    setLoading(true);
    const next = await findUserData({ apis, ajax, value, app });
    if (current !== token.current) return;
    setLoading(false);
    setResult({ ...next, value, rechecked });
  };
  const onSearch = keyword => {
    const value = keyword.trim();
    if (!value || (center && !app)) return;
    setSubmitted([]);
    search(value);
  };

  const describe = match =>
    [
      ...match.counts.map(({ kind, count, more }) => t(`PrivacyCount_${kind}`, { count: more ? `${count}+` : count })),
      match.lastAt ? t('PrivacyLastAt', { time: formatTime(match.lastAt) }) : null
    ]
      .filter(Boolean)
      .join(' · ');

  const remove = (field, match) => {
    const { value } = result;
    confirmModal({
      danger: true,
      title: t('PrivacyConfirmTitle'),
      message: [
        t(app ? 'PrivacyConfirmApp' : 'PrivacyConfirm', { field: getLabel(formatMessage, field), value, app }),
        match ? t('PrivacyConfirmScope', { scope: describe(match) }) : null
      ]
        .filter(Boolean)
        .join(' '),
      onConfirm: async () => {
        const { ok } = await requestApi(ajax, apis.privacy?.remove, { data: toCompact({ app, [field]: value }) });
        if (!ok) return;
        message.success(t('PrivacyAccepted'));
        setSubmitted(list => [...list, field]);
        setVersion(prev => prev + 1);
      }
    });
  };

  const recheck = () => {
    setVersion(prev => prev + 1);
    search(result.value, true);
  };

  const renderResult = () => {
    const { value, matches, failed, rechecked } = result;
    const cleared = rechecked && !matches.length;
    if (failed) {
      return (
        <EmptyHint text={t('LoadFailed')}>
          <Button size="small" onClick={() => search(value, rechecked)}>
            {t('Retry')}
          </Button>
        </EmptyHint>
      );
    }
    return (
      <>
        {submitted.length ? (
          <Alert
            type={cleared ? 'success' : 'info'}
            showIcon
            title={t(cleared ? 'PrivacyCleared' : 'PrivacyRunning')}
            description={cleared ? undefined : t('PrivacyRunningHint')}
            action={
              cleared ? undefined : (
                <Button size="small" loading={loading} onClick={recheck}>
                  {t('PrivacyRecheck')}
                </Button>
              )
            }
          />
        ) : null}
        {matches.map(match => {
          const target = getLinkPath(match.field, value, app);
          return (
            <div key={match.field} className={style.settingRow}>
              <div className={style.settingMain}>
                <div className={`${style.settingLabel} ${style.wrap}`}>
                  {getLabel(formatMessage, match.field)} {value}
                </div>
                <div className={style.muted}>{describe(match)}</div>
              </div>
              <div className={style.settingValue}>
                <Button onClick={() => go(target.path, { ...target.query, range: '30d' })}>{t('PrivacyView')}</Button>
                <Button
                  danger
                  type="primary"
                  icon={<DeleteOutlined />}
                  disabled={submitted.includes(match.field)}
                  onClick={() => remove(match.field, match)}
                >
                  {t(submitted.includes(match.field) ? 'PrivacySubmitted' : 'PrivacyRemove')}
                </Button>
              </div>
            </div>
          );
        })}
        {!matches.length && !submitted.length ? (
          <EmptyHint text={t('PrivacyNotFound', { value })}>
            <div className={style.muted}>{t('PrivacyNotFoundHint')}</div>
            <div className={style.privacyFallback}>
              {PRIVACY_FIELDS.map(field => (
                <Button key={field} size="small" danger onClick={() => remove(field)}>
                  {t('PrivacyRemoveAs', { field: getLabel(formatMessage, field) })}
                </Button>
              ))}
            </div>
          </EmptyHint>
        ) : null}
      </>
    );
  };

  return (
    <>
      <Panel title={t('PrivacyTitle')} subtitle={t('PrivacyHint')}>
        <div className={style.stack}>
          <div className={style.privacySearch}>
            {center ? (
              <Select
                showSearch={{ optionFilterProp: 'label' }}
                aria-label={getLabel(formatMessage, 'app')}
                value={app}
                options={getAppOptions(formatMessage, center, app)}
                onChange={next => {
                  setApp(next);
                  reset();
                }}
              />
            ) : null}
            <Input.Search
              allowClear
              maxLength={128}
              loading={loading}
              enterButton={t('PrivacyFind')}
              placeholder={t('PrivacyPlaceholder')}
              aria-label={t('PrivacyPlaceholder')}
              value={text}
              onChange={event => {
                setText(event.target.value);
                // 输入变化后旧结果不再对应，避免误删
                if (result || loading) reset();
              }}
              onSearch={onSearch}
            />
          </div>
          {result ? renderResult() : null}
          <dl className={style.privacyScope}>
            <div>
              <dt>{t('PrivacyDeleted')}</dt>
              <dd>{t('PrivacyDeletedList')}</dd>
            </div>
            <div>
              <dt>{t('PrivacyKept')}</dt>
              <dd>{t('PrivacyKeptList')}</dd>
            </div>
          </dl>
        </div>
      </Panel>
      {apis.action?.list && (!center || !isBlank(historyApp)) ? <History key={version} app={historyApp} /> : null}
    </>
  );
};

export default Privacy;
