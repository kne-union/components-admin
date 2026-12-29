import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Alert, App, Button, Collapse, Input, Select, Spin } from 'antd';
import { CheckCircleOutlined, ExclamationCircleOutlined, UploadOutlined } from '@ant-design/icons';
import classnames from 'classnames';
import { Panel } from '../../../utils/dashboard/ui';
import CardList from '../../MailGateway/CardList';
import CardActions from '../../Webhook/components/CardActions';
import { getEndpoint } from '../center';
import { getColumns } from '../columns';
import { getSourcemapCommand, groupReleases } from '../diagnostics';
import { getLabel } from '../schema';
import { formatBytes, formatNumber, formatTime, requestApi, toCompact, toSearch, toText } from '../utils';
import AppScope, { getAppOptions } from './AppScope';
import SourcemapUploader from './SourcemapUploader';
import { useAudit, useCursorList, useRequest } from './hooks';
import { CopyText, EmptyHint, RecordTable, RefreshButton, RequestView, StatusTag } from './ui';
import style from '../style.module.scss';

/** 已上传的文件；不指定版本时用于跨版本搜索 */
const FileList = ({ params, showRelease, onRemove }) => {
  const { apis, formatMessage } = useAudit();
  const { list, loading, error, hasMore, loadMore, reload } = useCursorList(apis.sourcemap.list, params);
  const t = id => formatMessage({ id });
  const actions = item => (onRemove ? [{ children: t('Remove'), danger: true, onClick: () => onRemove(item) }] : []);
  const columns = [
    ...getColumns(formatMessage, ['file', showRelease && 'release', 'bytes', 'createdAt', 'lastUsedAt'].filter(Boolean), {
      file: { width: 360, ellipsis: true, getValueOf: item => <CopyText value={toText(item.file)} /> },
      release: { width: 140, ellipsis: true, getValueOf: item => toText(item.release) },
      bytes: { width: 100, getValueOf: item => formatBytes(item.bytes) },
      createdAt: { width: 180, title: t('UploadedAt'), getValueOf: item => formatTime(item.createdAt) },
      lastUsedAt: { width: 180, getValueOf: item => formatTime(item.lastUsedAt) }
    }),
    ...(onRemove ? [{ name: 'options', title: t('Operations'), renderType: 'options', fixed: 'right', getValueOf: actions }] : [])
  ];
  return (
    <>
      {list.length || (!loading && !error) ? (
        <RecordTable
          list={list}
          columns={columns}
          emptyText={t('SourcemapNoFile')}
          renderMobile={props => (
            <CardList
              {...props}
              renderItem={item => ({
                title: toText(item.file),
                subtitle: formatTime(item.createdAt),
                actions: onRemove ? <CardActions list={actions(item)} /> : undefined,
                fields: [
                  { label: getLabel(formatMessage, 'release'), value: toText(item.release) },
                  { label: getLabel(formatMessage, 'bytes'), value: formatBytes(item.bytes) }
                ]
              })}
            />
          )}
        />
      ) : null}
      {loading ? <Spin className={style.listState} /> : null}
      {error ? (
        <EmptyHint text={t('LoadFailed')}>
          <Button size="small" onClick={list.length ? loadMore : reload}>
            {t('Retry')}
          </Button>
        </EmptyHint>
      ) : null}
      {hasMore && !loading && !error ? (
        <Button type="link" onClick={loadMore}>
          {t('LoadMore')}
        </Button>
      ) : null}
    </>
  );
};

const MissingList = ({ list }) => {
  const { formatMessage } = useAudit();
  const columns = getColumns(formatMessage, ['file', 'count', 'lastSeenAt'], {
    file: { width: 360, ellipsis: true, getValueOf: item => <CopyText value={toText(item.file)} /> },
    count: { width: 120, title: formatMessage({ id: 'SourcemapErrors' }), getValueOf: item => formatNumber(item.count) },
    lastSeenAt: { width: 180, title: formatMessage({ id: 'IssueLastSeen' }), getValueOf: item => formatTime(item.lastSeenAt) }
  });
  return (
    <RecordTable
      list={list}
      columns={columns}
      rowKey="file"
      renderMobile={props => (
        <CardList
          {...props}
          rowKey="file"
          renderItem={item => ({
            title: toText(item.file),
            subtitle: formatTime(item.lastSeenAt),
            fields: [{ label: formatMessage({ id: 'SourcemapErrors' }), value: formatNumber(item.count) }]
          })}
        />
      )}
    />
  );
};

/** 一个版本：先列缺少的文件，再列已上传的文件 */
const ReleaseFiles = ({ group, params, onRemove }) => {
  const { formatMessage } = useAudit();
  const t = (id, values) => formatMessage({ id }, values);
  return (
    <div className={style.stack}>
      {group.name ? null : <Alert type="warning" showIcon title={t('SourcemapNoRelease')} description={t('SourcemapNoReleaseHint')} />}
      {group.missing.length ? (
        <section>
          <div className={style.blockLabel}>{t('SourcemapMissing')}</div>
          <MissingList list={group.missing} />
        </section>
      ) : null}
      {group.uploaded ? (
        <section>
          <div className={style.blockLabel}>{t('SourcemapFiles')}</div>
          <FileList params={{ ...params, release: group.name }} onRemove={onRemove} />
        </section>
      ) : null}
    </div>
  );
};

const SourcemapContent = ({ switcher }) => {
  const { apis, ajax, app, endpoint, formatMessage, confirmModal } = useAudit();
  const { message } = App.useApp();
  const [searchParams] = useSearchParams();
  const group = apis.sourcemap;
  const scope = toCompact({ app });
  // 只取可用状态与版本列表，文件在展开版本后加载
  const meta = useRequest(group.list, { ...scope, limit: 1 });
  const missing = useRequest(group.missing, group.missing ? scope : null);
  const [keyword, setKeyword] = useState('');
  const [version, setVersion] = useState(0);
  const [uploader, setUploader] = useState(null);
  // 从错误堆栈进入时直接展开对应版本
  const [opened, setOpened] = useState(() => [searchParams.get('release')].filter(Boolean).map(name => `r:${name}`));
  const t = (id, values) => formatMessage({ id }, values);
  const info = meta.data || meta.latest;

  const refresh = () => {
    setVersion(value => value + 1);
    meta.reload();
    missing.reload();
  };

  const render = data => {
    const canUpload = data.uploadEnabled !== false && !!group.upload;
    const groups = groupReleases(data.releases, (missing.data || missing.latest)?.pageData);
    const lacking = groups.filter(item => item.missing.length);
    const openUploader = release => setUploader(prev => ({ key: (prev?.key || 0) + 1, release }));
    const uploadButton = (
      <Button type="primary" icon={<UploadOutlined />} onClick={() => openUploader(lacking.find(item => item.name)?.name)}>
        {t('SourcemapUpload')}
      </Button>
    );

    const remove = item =>
      confirmModal({
        danger: true,
        title: t('SourcemapRemove'),
        message: t('SourcemapRemoveConfirm', { file: toText(item.file), release: toText(item.release) }),
        onConfirm: async () => {
          const { ok } = await requestApi(ajax, group.remove, { data: { id: item.id } });
          if (!ok) return;
          message.success(t('SourcemapRemoved'));
          refresh();
        }
      });
    const onRemove = group.remove ? remove : null;

    const state = missing.error || (missing.loading && !missing.latest) ? null : lacking.length ? 'Lacking' : groups.length ? 'Ready' : 'Empty';
    const count = lacking.reduce((total, item) => total + item.missing.length, 0);

    return (
      <>
        {switcher ? <div className={style.toolbar}>{switcher}</div> : null}
        {canUpload ? null : (
          <Alert
            type={data.sharedSource ? 'info' : 'warning'}
            showIcon
            title={t(data.enabled === false ? 'SourcemapDisabled' : 'SourcemapUploadDisabled')}
            description={data.reason ? <span className={style.wrap}>{toText(data.reason)}</span> : undefined}
          />
        )}
        {data.sharedSource ? <Alert type="info" showIcon title={t('SourcemapShared')} description={t('SourcemapSharedHint')} /> : null}
        {uploader && canUpload ? (
          <SourcemapUploader
            key={uploader.key}
            defaultRelease={uploader.release}
            groups={groups}
            maxBytes={Number(data.maxBytes)}
            onUploaded={release => {
              setOpened(keys => [...new Set([...keys, `r:${release}`])]);
              refresh();
            }}
            onClose={() => setUploader(null)}
          />
        ) : state ? (
          <div className={classnames(style.conclusion, { [style.conclusionBad]: state === 'Lacking', [style.conclusionPlain]: state === 'Empty' })}>
            {state === 'Ready' ? <CheckCircleOutlined /> : <ExclamationCircleOutlined />}
            <span className={style.conclusionText}>
              <b>{t(`Sourcemap${state}`, { count })}</b>
              <span>{t(`Sourcemap${state}Desc`, { count: lacking.length })}</span>
            </span>
            {canUpload ? uploadButton : null}
          </div>
        ) : canUpload ? (
          <div>{uploadButton}</div>
        ) : null}
        {missing.error ? (
          <Alert
            type="warning"
            showIcon
            title={t('SourcemapMissingFailed')}
            action={
              <Button size="small" onClick={missing.reload}>
                {t('Retry')}
              </Button>
            }
          />
        ) : null}
        {groups.length || keyword ? (
          <Panel title={t('SourcemapReleases')} subtitle={t('SourcemapReleasesHint')} extra={<RefreshButton onClick={refresh} />}>
            <div className={style.stack}>
              <div className={style.toolbar}>
                <Input.Search
                  allowClear
                  maxLength={100}
                  placeholder={t('SearchTip_sourcemap')}
                  aria-label={t('SearchTip_sourcemap')}
                  onSearch={value => setKeyword(value.trim())}
                />
              </div>
              {keyword ? (
                <FileList key={version} params={{ ...scope, keyword }} showRelease onRemove={onRemove} />
              ) : (
                <Collapse
                  activeKey={opened}
                  onChange={keys => setOpened([].concat(keys))}
                  destroyOnHidden
                  items={groups.map(item => ({
                    key: `r:${item.name}`,
                    label: (
                      <span className={style.release}>
                        <b>{item.name || t('SourcemapNoRelease')}</b>
                        <StatusTag
                          type={item.missing.length ? 'error' : 'success'}
                          text={item.missing.length ? t('SourcemapLack', { count: item.missing.length }) : t('SourcemapComplete')}
                        />
                        <span className={style.muted}>
                          {[
                            t('SourcemapUploadedFiles', { count: formatNumber(item.uploaded) }),
                            item.missing.length
                              ? t('SourcemapAffected', { count: formatNumber(item.errors), time: formatTime(item.lastSeenAt) })
                              : null
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                    ),
                    extra:
                      canUpload && item.name ? (
                        <Button
                          size="small"
                          onKeyDown={event => event.stopPropagation()}
                          onClick={event => {
                            event.stopPropagation();
                            openUploader(item.name);
                          }}
                        >
                          {t('SourcemapUploadOne')}
                        </Button>
                      ) : null,
                    children: <ReleaseFiles key={version} group={item} params={scope} onRemove={onRemove} />
                  }))}
                />
              )}
            </div>
          </Panel>
        ) : null}
        {canUpload && data.pushEnabled !== false ? (
          <Panel title={t('SourcemapCli')} subtitle={t(app ? 'SourcemapCliHintCenter' : 'SourcemapCliHint')}>
            <pre className={style.textBlock}>
              <CopyText value={getSourcemapCommand(endpoint || getEndpoint(null, apis.app?.list), app)} wrap />
            </pre>
          </Panel>
        ) : null}
      </>
    );
  };

  // 刷新状态期间保留列表
  if (info && !meta.error) return render(info);
  return (
    <>
      {switcher ? <div className={style.toolbar}>{switcher}</div> : null}
      <RequestView request={meta}>{render}</RequestView>
    </>
  );
};

/** Source Map 管理；中心模式下按应用查看 */
const Sourcemaps = () => {
  const { center, app, formatMessage } = useAudit();
  const [, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  if (center && !app) {
    return (
      <AppScope fallback={<RequestView request={{ loading: true }} />}>
        <Sourcemaps />
      </AppScope>
    );
  }
  const switcher = center ? (
    <Select
      showSearch={{ optionFilterProp: 'label' }}
      aria-label={getLabel(formatMessage, 'app')}
      value={app}
      options={getAppOptions(formatMessage, center, app)}
      onChange={next => setSearchParams(toSearch({ tab: 'sourcemap', app: next }), { replace: true, state })}
    />
  ) : null;
  return <SourcemapContent key={app || ''} switcher={switcher} />;
};

export default Sourcemaps;
