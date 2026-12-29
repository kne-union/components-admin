import { Fragment } from 'react';
import classnames from 'classnames';
import { getDetailPath, getLabel, getLogText } from '../schema';
import { formatClock, formatTime, isBlank, toText } from '../utils';
import { useAudit } from './hooks';
import style from '../style.module.scss';

/** 各类记录在终端里的一行：级别、标签、正文、附加信息与身份字段；身份取第一个有值的 */
const LINES = {
  log: record => ({ level: record.level, tag: record.module, text: getLogText(record) }),
  event: record => ({
    level: record.type === 'error' && record.level !== 'fatal' ? 'error' : record.level,
    tag: record.name,
    text: isBlank(record.message) ? null : toText(record.message),
    extra: record.route,
    identities: ['actorId', 'visitorId']
  })
};

const TerminalLine = ({ kind, record }) => {
  const { formatMessage, go } = useAudit();
  const { level, tag, text, extra, identities = [] } = LINES[kind](record);
  const identity = identities.find(field => !isBlank(record[field]));
  const open = () => {
    const target = getDetailPath(kind, record.id);
    go(target.path, target.query);
  };
  // 整行可点，但拖选文字复制时不跳转；键盘操作走时间按钮
  const onLineClick = () => {
    if (!window.getSelection()?.toString()) open();
  };
  return (
    <div className={classnames(style.terminalLine, style[`terminal_${level}`])} onClick={onLineClick}>
      <button
        type="button"
        className={style.terminalTime}
        title={formatTime(record.occurredAt)}
        aria-label={`${formatMessage({ id: 'ViewDetail' })} ${formatTime(record.occurredAt)}`}
        onClick={event => {
          event.stopPropagation();
          open();
        }}
      >
        {formatClock(record.occurredAt)}
      </button>
      <span className={style.terminalLevel}>{toText(level)}</span>
      <span className={style.terminalText}>
        {identity ? (
          <span className={style.terminalIdentity}>
            {getLabel(formatMessage, identity)} {toText(record[identity])}
          </span>
        ) : null}
        {isBlank(tag) ? null : <span className={style.terminalTag}>{toText(tag)}</span>}
        {text}
        {isBlank(extra) ? null : <span className={style.terminalExtra}>{toText(extra)}</span>}
      </span>
    </div>
  );
};

/** 终端面板：最新记录在上，向下滚动加载更早的记录；跨天时插入日期 */
const Terminal = ({ kind, list }) => {
  const { formatMessage } = useAudit();
  const getDay = item => formatTime(item.occurredAt).slice(0, 10);
  return (
    <div className={style.terminal}>
      {list.length ? (
        list.map((item, index) => (
          <Fragment key={item.id}>
            {index === 0 || getDay(item) !== getDay(list[index - 1]) ? <div className={style.terminalDay}>{getDay(item)}</div> : null}
            <TerminalLine kind={kind} record={item} />
          </Fragment>
        ))
      ) : (
        <div className={style.terminalEmpty}>{formatMessage({ id: 'NoData' })}</div>
      )}
    </div>
  );
};

const createView = kind => {
  const render = ({ dataSource }) => <Terminal kind={kind} list={dataSource || []} />;
  return { renderCard: render, renderMobile: render };
};

/** 以终端作为卡片视图的列表，由表格工具栏切换，触底加载下一页 */
export const TERMINAL_VIEWS = { log: createView('log'), event: createView('event') };
