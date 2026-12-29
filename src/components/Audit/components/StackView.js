import { useState } from 'react';
import { Button, Segmented, Tag } from 'antd';
import { RightOutlined } from '@ant-design/icons';
import classnames from 'classnames';
import { getStackInfo } from '../diagnostics';
import { isBlank } from '../utils';
import { useAudit, useFeature } from './hooks';
import { TextBlock } from './ui';
import style from '../style.module.scss';

const HIDDEN_PAYLOAD = ['stack', 'mappedStack', 'frames', 'componentStack'];
const CLIENT_ERRORS = ['js', 'promise', 'react'];

/** 已在堆栈区域展示的字段不再出现在附加数据里 */
export const omitStack = payload => Object.fromEntries(Object.entries(payload).filter(([key]) => !HIDDEN_PAYLOAD.includes(key)));

const CodeContext = ({ lines }) => (
  <div className={style.codeContext}>
    <div className={style.codeInner}>
      {lines.map(line => (
        <div key={line.number} className={classnames(style.codeLine, { [style.codeActive]: line.active })}>
          <span className={style.codeNumber}>{line.number}</span>
          <code>{line.code || ' '}</code>
        </div>
      ))}
    </div>
  </div>
);

const Frame = ({ frame, defaultOpen, mapped }) => {
  const { formatMessage } = useAudit();
  const [open, setOpen] = useState(defaultOpen);
  const expandable = frame.lines.length > 0;
  return (
    <li className={classnames(style.frame, { [style.frameMuted]: !frame.inApp })}>
      <button
        type="button"
        className={style.frameHead}
        disabled={!expandable}
        aria-expanded={expandable ? open : undefined}
        onClick={() => setOpen(!open)}
      >
        <span className={style.frameIcon}>{expandable ? <RightOutlined rotate={open ? 90 : 0} /> : null}</span>
        <span className={style.frameText}>
          <b>{frame.fn || formatMessage({ id: 'AnonymousFn' })}</b>
          <span>{frame.position}</span>
        </span>
        {mapped && !frame.mapped ? <Tag variant="filled">{formatMessage({ id: 'FrameUnmapped' })}</Tag> : null}
      </button>
      {expandable && open ? <CodeContext lines={frame.lines} /> : null}
    </li>
  );
};

/** 逐帧堆栈，支持还原前后切换与代码上下文 */
const StackView = ({ record }) => {
  const { formatMessage, go, center } = useAudit();
  const canUpload = useFeature('sourcemap');
  const info = getStackInfo(record.payload);
  const [mode, setMode] = useState('mapped');
  const [all, setAll] = useState(false);
  const componentStack =
    record.payload && typeof record.payload === 'object' && !Array.isArray(record.payload) ? record.payload.componentStack : null;
  if (!info && isBlank(componentStack)) return null;
  const t = id => formatMessage({ id });

  const { frames = [], stack, mappedStack, mapped } = info || {};
  const showFrames = mapped ? mode === 'mapped' : frames.length > 0;
  const inApp = frames.filter(frame => frame.inApp);
  const foldable = inApp.length > 0 && inApp.length < frames.length;
  const visible = foldable && !all ? inApp : frames;
  const firstContext = (inApp.find(frame => frame.lines.length) || frames.find(frame => frame.lines.length))?.key;
  const missing = info && !mapped && canUpload && CLIENT_ERRORS.includes(record.errorType);

  return (
    <div className={style.stack}>
      {info ? (
        <div className={style.tabRow}>
          <span className={style.blockLabel}>{t('StackTitle')}</span>
          {mapped && stack ? (
            <Segmented
              size="small"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'mapped', label: t('StackMapped') },
                { value: 'original', label: t('StackOriginal') }
              ]}
            />
          ) : null}
          {missing ? (
            <Button
              type="link"
              size="small"
              title={t('StackUnmappedHint')}
              onClick={() => go('/settings', { tab: 'sourcemap', app: center ? record.app : undefined, release: record.release })}
            >
              {t('StackUnmapped')}
            </Button>
          ) : null}
        </div>
      ) : null}
      {!info ? null : showFrames && frames.length ? (
        <ul className={style.frames}>
          {visible.map(frame => (
            <Frame key={frame.key} frame={frame} mapped={mapped} defaultOpen={frame.key === firstContext} />
          ))}
        </ul>
      ) : (
        <TextBlock value={showFrames ? mappedStack : stack} />
      )}
      {showFrames && foldable ? (
        <div>
          <Button type="link" size="small" onClick={() => setAll(!all)}>
            {all ? t('Collapse') : formatMessage({ id: 'ShowLibraryFrames' }, { count: frames.length - inApp.length })}
          </Button>
        </div>
      ) : null}
      {!mapped && frames.length && stack ? (
        <details className={style.details}>
          <summary>{t('StackRaw')}</summary>
          <TextBlock value={stack} />
        </details>
      ) : null}
      {isBlank(componentStack) ? null : (
        <>
          <span className={style.blockLabel}>{t('ComponentStack')}</span>
          <TextBlock value={componentStack} />
        </>
      )}
    </div>
  );
};

export default StackView;
