import { useEffect, useState } from 'react';
import { Button, Input, Spin, Switch, Tag } from 'antd';
import {
  ApiOutlined,
  AuditOutlined,
  BugOutlined,
  ClockCircleOutlined,
  FieldTimeOutlined,
  IdcardOutlined,
  NodeIndexOutlined,
  RightOutlined,
  SearchOutlined,
  SolutionOutlined,
  UserOutlined
} from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import { Panel, toRgba } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import { getColumns } from '../columns';
import { RECORD_RANGES } from '../filters';
import { KINDS, getLabel, getLinkPath } from '../schema';
import { IDENTITY_FIELDS, clearRecent, probeId, pushRecent, readRecent } from '../troubleshoot';
import { buildPath, formatTime, pickRange } from '../utils';
import createCardRenders from '../../Webhook/components/cardRenders';
import FilterBar from './FilterBar';
import { CURSOR_PAGINATION, EmbeddedRecords, useCursorLoader } from './Records';
import { RecordLine } from './Timeline';
import { useAudit, useQuery, useRequest } from './hooks';
import { DetailHero, EmptyHint, RequestView } from './ui';
import style from '../style.module.scss';

const QUERY_FIELDS = ['q', 'tab', 'abnormal', ...IDENTITY_FIELDS];
const NO_FIELDS = [];
const PREVIEW = { limit: 6 };
const FIELD_ICONS = {
  traceId: <NodeIndexOutlined />,
  sessionId: <FieldTimeOutlined />,
  actorId: <UserOutlined />,
  visitorId: <IdcardOutlined />,
  bizId: <SolutionOutlined />
};
const ABNORMAL = { api_call: { outcome: 'failed' }, event: { type: 'error' }, action: { result: 'failure' } };
const SCENES = [
  { key: 'failed', path: '/api-calls', query: { outcome: 'failed' }, icon: <ApiOutlined />, color: defaultColors.Red },
  { key: 'error', path: '/events', query: { type: 'error' }, icon: <BugOutlined />, color: defaultColors.Orange },
  { key: 'slow', path: '/api-calls', query: { slow: 'true' }, icon: <ClockCircleOutlined />, color: defaultColors.Purple },
  { key: 'action', path: '/actions', query: {}, icon: <AuditOutlined />, color: defaultColors.Green }
];

const SearchInput = ({ value, onSearch, loading }) => {
  const { formatMessage } = useAudit();
  const [text, setText] = useState(value || '');
  return (
    <Input.Search
      size="large"
      allowClear
      loading={loading}
      prefix={<SearchOutlined />}
      enterButton={formatMessage({ id: 'Search' })}
      placeholder={formatMessage({ id: 'SearchPlaceholder' })}
      aria-label={formatMessage({ id: 'SearchPlaceholder' })}
      value={text}
      onChange={event => setText(event.target.value)}
      onSearch={keyword => keyword.trim() && onSearch(keyword.trim())}
    />
  );
};

/** 命中字段对应的打开方式：链路、会话进详情页，其余在本页展开 */
const useOpenMatch = () => {
  const { go, app, baseUrl } = useAudit();
  return (field, value, range, options) => {
    pushRecent({ field, value });
    const target = getLinkPath(field, value, app);
    // 返回检索首页，避免回到会再次自动跳转的地址
    const back = buildPath(baseUrl, '/search', { app });
    go(target.path, IDENTITY_FIELDS.includes(field) ? { ...target.query, ...range } : target.query, { back, ...options });
  };
};

const MatchList = ({ fields, value, range }) => {
  const { formatMessage } = useAudit();
  const openMatch = useOpenMatch();
  return (
    <div className={style.sceneGrid}>
      {fields.map(field => (
        <button key={field} type="button" className={style.scene} onClick={() => openMatch(field, value, range)}>
          <span className={style.sceneIcon} style={{ color: defaultColors.Blue, background: toRgba(defaultColors.Blue, 0.1) }}>
            {FIELD_ICONS[field]}
          </span>
          <span className={style.sceneMain}>
            <b>{formatMessage({ id: 'OpenAs' }, { name: getLabel(formatMessage, field) })}</b>
            <span>{formatMessage({ id: `MatchDesc_${field}` })}</span>
          </span>
          <RightOutlined />
        </button>
      ))}
    </div>
  );
};

/** 识别输入的 ID：唯一命中直接打开，多个命中由用户选择，没有命中给出下一步 */
const Probe = ({ value, params, query, setQuery }) => {
  const { apis, ajax, app, formatMessage } = useAudit();
  const openMatch = useOpenMatch();
  const [result, setResult] = useState(null);
  const [nonce, setNonce] = useState(0);
  const range = pickRange(query);
  const { from, to } = params;

  useEffect(() => {
    let active = true;
    setResult(null);
    probeId({ apis, ajax, value, app, range: { from, to } }).then(next => {
      if (!active) return;
      if (next.matches.length === 1) openMatch(next.matches[0], value, range, { replace: true });
      else setResult(next);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, app, from, to, nonce]);

  if (!result) {
    return (
      <Panel>
        <div className={dashboardStyle.emptyLarge}>
          <Spin />
          <div className={style.probing}>{formatMessage({ id: 'Probing' })}</div>
        </div>
      </Panel>
    );
  }
  if (result.matches.length) {
    return (
      <Panel title={formatMessage({ id: 'MultipleMatches' }, { value })} subtitle={formatMessage({ id: 'MultipleMatchesHint' })}>
        <MatchList fields={result.matches} value={value} range={range} />
      </Panel>
    );
  }
  if (result.failed) {
    return (
      <Panel>
        <EmptyHint text={formatMessage({ id: 'LoadFailed' })}>
          <Button onClick={() => setNonce(prev => prev + 1)}>{formatMessage({ id: 'Retry' })}</Button>
        </EmptyHint>
      </Panel>
    );
  }
  const widest = query.range === '30d';
  return (
    <Panel title={formatMessage({ id: 'NoMatch' }, { value })} subtitle={formatMessage({ id: 'NoMatchHint' })}>
      {widest ? null : (
        <Button type="primary" ghost onClick={() => setQuery({ q: value, app, range: '30d' })}>
          {formatMessage({ id: 'WidenRange' })}
        </Button>
      )}
    </Panel>
  );
};

const RecentRecords = ({ kind, titleId, emptyId }) => {
  const { apis, app, center, formatMessage, go } = useAudit();
  const [window] = useState(() => {
    const to = Date.now();
    return { from: to - 24 * 3600 * 1000, to };
  });
  const request = useRequest(apis[KINDS[kind].api]?.list, center && !app ? null : { ...PREVIEW, ...ABNORMAL[kind], ...window, ...(app ? { app } : {}) });
  return (
    <Panel
      title={formatMessage({ id: titleId })}
      subtitle={formatMessage({ id: 'Range_24h' })}
      extra={
        <Button type="link" size="small" onClick={() => go(KINDS[kind].path, { ...ABNORMAL[kind], app })}>
          {formatMessage({ id: 'ViewAll' })}
        </Button>
      }
    >
      <RequestView request={request}>
        {data =>
          data.pageData?.length ? (
            <div className={style.timeline}>
              {data.pageData.map(item => (
                <RecordLine key={item.id} record={{ ...item, kind }} fullTime />
              ))}
            </div>
          ) : (
            <EmptyHint text={formatMessage({ id: emptyId })} />
          )
        }
      </RequestView>
    </Panel>
  );
};

const Start = () => {
  const { formatMessage, go, app } = useAudit();
  return (
    <>
      <Panel title={formatMessage({ id: 'SceneTitle' })} subtitle={formatMessage({ id: 'SceneHint' })}>
        <div className={style.sceneGrid}>
          {SCENES.map(({ key, path, query, icon, color }) => (
            <button key={key} type="button" className={style.scene} onClick={() => go(path, { ...query, app })}>
              <span className={style.sceneIcon} style={{ color, background: toRgba(color, 0.1) }}>
                {icon}
              </span>
              <span className={style.sceneMain}>
                <b>{formatMessage({ id: `Scene_${key}` })}</b>
                <span>{formatMessage({ id: `SceneDesc_${key}` })}</span>
              </span>
              <RightOutlined />
            </button>
          ))}
        </div>
      </Panel>
      <div className={style.half}>
        <RecentRecords kind="api_call" titleId="RecentFailures" emptyId="NoFailures" />
        <RecentRecords kind="event" titleId="RecentErrors" emptyId="NoErrors" />
      </div>
    </>
  );
};

const SessionTable = ({ params, hidden }) => {
  const { apis, formatMessage, go, TablePage } = useAudit();
  const loader = useCursorLoader(apis.session?.list, () => params);
  const open = item => go('/search/session', { sessionId: item.sessionId });
  const main = { renderType: 'main', getValueOf: item => formatTime(item.startedAt), onClick: ({ colItem }) => open(colItem) };
  const columns = getColumns(
    formatMessage,
    ['startedAt', 'durationMs', 'pvCount', 'entryRoute', 'exitRoute', 'actorId', 'browser', 'os', 'lastSeenAt'].filter(name => name !== hidden),
    { startedAt: main }
  );
  return (
    <TablePage
      isNext
      name="audit-session-list"
      loader={loader}
      pagination={CURSOR_PAGINATION}
      columns={columns}
      {...createCardRenders(item => ({
        title: formatTime(item.startedAt),
        subtitle: [item.browser, item.os].filter(Boolean).join(' · '),
        onClick: () => open(item),
        fields: [
          { label: getLabel(formatMessage, 'entryRoute'), value: item.entryRoute },
          { label: getLabel(formatMessage, 'pvCount'), value: item.pvCount }
        ]
      }))}
    />
  );
};

/** 某个用户、访客或业务单据的全部线索 */
const Identity = ({ field, value, query, params, version, setQuery }) => {
  const { formatMessage, StateBar, app, center } = useAudit();
  const tabs = ['session', ...Object.keys(KINDS).filter(kind => KINDS[kind].filters.includes(field))];
  const tab = tabs.includes(query.tab) ? query.tab : tabs[0];
  const abnormal = query.abnormal === '1' && tab !== 'session';
  const base = { [field]: value, from: params.from, to: params.to, ...(app ? { app } : {}) };
  const key = `${tab}|${abnormal}|${version}|${JSON.stringify(base)}`;

  return (
    <>
      <DetailHero
        icon={FIELD_ICONS[field]}
        title={value}
        tags={<Tag variant="filled">{getLabel(formatMessage, field)}</Tag>}
        description={formatMessage({ id: `MatchDesc_${field}` })}
        actions={<Button onClick={() => setQuery({ app })}>{formatMessage({ id: 'SearchAgain' })}</Button>}
      />
      <FilterBar
        fields={NO_FIELDS}
        ranges={RECORD_RANGES}
        query={query}
        setQuery={next => setQuery({ tab: query.tab, abnormal: query.abnormal, [field]: value, ...next })}
      />
      <Panel>
        <div className={style.stack}>
          <div className={style.tabRow}>
            <StateBar
              isInner
              activeKey={tab}
              onChange={next => setQuery({ ...query, tab: next })}
              stateOption={tabs.map(item => ({ key: item, tab: formatMessage({ id: item === 'session' ? 'Sessions' : KINDS[item].titleId }) }))}
            />
            {tab === 'session' ? null : (
              <label className={style.switchLabel}>
                <Switch size="small" checked={abnormal} onChange={checked => setQuery({ ...query, abnormal: checked ? '1' : undefined })} />
                {formatMessage({ id: 'OnlyAbnormal' })}
              </label>
            )}
          </div>
          {tab === 'session' ? (
            <SessionTable key={key} params={base} hidden={field} />
          ) : (
            <EmbeddedRecords key={key} kind={tab} params={abnormal ? { ...base, ...ABNORMAL[tab] } : base} hidden={[field]} />
          )}
        </div>
      </Panel>
    </>
  );
};

const Recent = ({ onOpen }) => {
  const { formatMessage } = useAudit();
  const [list, setList] = useState(readRecent);
  if (!list.length) return <div className={style.muted}>{formatMessage({ id: 'SearchHint' })}</div>;
  return (
    <div className={style.recent}>
      <span className={style.muted}>{formatMessage({ id: 'RecentSearch' })}</span>
      {list.map(item => (
        <Tag key={`${item.field}:${item.value}`} variant="filled" className={style.recentTag} onClick={() => onOpen(item)}>
          {getLabel(formatMessage, item.field)} {item.value}
        </Tag>
      ))}
      <Button
        type="link"
        size="small"
        onClick={() => {
          clearRecent();
          setList([]);
        }}
      >
        {formatMessage({ id: 'Clear' })}
      </Button>
    </div>
  );
};

const Search = () => {
  const { app } = useAudit();
  const { query, params, version, setQuery } = useQuery(QUERY_FIELDS, RECORD_RANGES);
  const openMatch = useOpenMatch();
  const field = IDENTITY_FIELDS.find(key => query[key]);
  const range = pickRange(query);

  if (field) return <Identity field={field} value={query[field]} query={query} params={params} version={version} setQuery={setQuery} />;
  return (
    <>
      <Panel>
        <div className={style.stack}>
          <SearchInput key={query.q || ''} value={query.q} onSearch={q => setQuery({ q, app, ...range })} />
          <Recent onOpen={item => openMatch(item.field, item.value, range)} />
          <div className={style.searchFilter}>
            <FilterBar bare fields={NO_FIELDS} ranges={RECORD_RANGES} query={query} setQuery={next => setQuery({ ...next, q: query.q })} />
          </div>
        </div>
      </Panel>
      {query.q ? <Probe value={query.q} params={params} query={query} setQuery={setQuery} /> : <Start />}
    </>
  );
};

export default Search;
