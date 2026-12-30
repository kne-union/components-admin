import { useState } from 'react';
import { Button, Segmented } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import classnames from 'classnames';
import { defaultColors } from '@kne/react-box';
import { Panel } from '../../../utils/dashboard/ui';
import dashboardStyle from '../../../utils/dashboard/dashboard.module.scss';
import { formatBytes, formatDuration, formatNumber, isBlank } from '../utils';
import { getCenterApps } from '../center';
import { useAudit } from './hooks';
import { Delta, DrillList, StatsSection, TrendPanel } from './StatsParts';
import { getPageSpeed, splitFile } from './statsData';
import { EmptyHint, TipLabel } from './ui';
import style from '../style.module.scss';

const LEVEL_COLORS = { good: defaultColors.Green, fair: defaultColors.Orange, poor: defaultColors.Red };
const LEVEL_STYLES = { good: style.levelGood, fair: style.levelFair, poor: style.levelPoor };
// 没有快慢标准的阶段用中性色，颜色只表示快慢
const NEUTRAL = '#c1c8cd';
const FILE_COLORS = { errors: defaultColors.Red, slow: defaultColors.Orange, calls: defaultColors.Blue, size: defaultColors.Purple };
const SHORT_LIST = 5;

/** 排行默认只露出前几条，避免两列高低悬殊 */
const ShortList = ({ items, emptyText }) => {
  const { formatMessage } = useAudit();
  const [open, setOpen] = useState(false);
  return (
    <>
      <DrillList items={open ? items : items.slice(0, SHORT_LIST)} emptyText={emptyText} />
      {items.length > SHORT_LIST ? (
        <Button type="link" size="small" className={style.perfMore} onClick={() => setOpen(!open)}>
          {formatMessage({ id: open ? 'PerfCollapse' : 'PerfExpand' }, { count: items.length })}
        </Button>
      ) : null}
    </>
  );
};

/** 左侧一句结论，右侧各阶段耗时 */
const Speed = ({ speed, samples, previous }) => {
  const { formatMessage } = useAudit();
  const { stages, level, cause } = speed;
  const main = ['lcp', 'fcp', 'load', 'domReady', 'ttfb'].map(key => stages.find(item => item.key === key)).find(Boolean);
  const max = Math.max(...stages.map(item => item.value), 1);
  return (
    <Panel>
      <div className={style.speed}>
        <div className={style.speedMain}>
          <span className={style.speedLabel}>{formatMessage({ id: `SpeedLabel_${main.key}` })}</span>
          <div className={style.speedValue}>
            <strong>{formatDuration(main.value)}</strong>
            {level ? <span className={classnames(style.level, LEVEL_STYLES[level])}>{formatMessage({ id: `StageLevel_${level}` })}</span> : null}
          </div>
          {level ? <p>{formatMessage({ id: `PageSpeedCause_${cause || 'none'}` })}</p> : null}
          <span className={style.speedLabel}>
            {formatMessage({ id: 'SpeedSamples' }, { count: formatNumber(samples) })}
            {' · '}
            <Delta value={main.value} previous={previous?.[main.key]} worse />
          </span>
        </div>
        <ul className={style.stageList}>
          {stages.map(({ key, value, level: stageLevel, target }) => (
            <li key={key} className={style.stageRow}>
              <TipLabel label={formatMessage({ id: `Stage_${key}` })} tip={formatMessage({ id: `StageTip_${key}` })} />
              <span className={dashboardStyle.barTrack}>
                <span
                  className={dashboardStyle.barFill}
                  style={{ width: `${Math.max((value / max) * 100, 1)}%`, background: LEVEL_COLORS[stageLevel] || NEUTRAL }}
                />
              </span>
              <b>{formatDuration(value)}</b>
              <span className={style.stageNote}>
                {stageLevel === 'good' ? formatMessage({ id: 'StageLevel_good' }) : null}
                {stageLevel && stageLevel !== 'good' ? formatMessage({ id: 'StageTarget' }, { time: formatDuration(target) }) : null}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
};

/** 随时间变化：没有样本的时段不画点，前后直接相连 */
const PerfTrend = ({ trend, granularity }) => {
  const { formatMessage } = useAudit();
  const t = id => formatMessage({ id });
  const line = (key, color) => ({ name: t(`Stage_${key}`), type: 'line', color, format: formatDuration, value: row => row[key] ?? null });
  const bar = (id, key, color) => ({ name: t(id), type: 'bar', color, value: row => row[key] || 0 });
  return (
    <TrendPanel
      title={t('PerfTrend')}
      data={{ trend, granularity }}
      modes={[
        {
          value: 'speed',
          label: t('PerfTrend_speed'),
          hint: t('PerfTrendHint_speed'),
          series: [
            line('ttfb', defaultColors.Green),
            line('fcp', defaultColors.Blue),
            line('lcp', defaultColors.Orange),
            line('load', defaultColors.Purple)
          ]
        },
        {
          value: 'opens',
          label: t('PerfTrend_opens'),
          hint: t('PerfTrendHint_opens'),
          series: [bar('PerfTrend_opens', 'samples', defaultColors.Blue)]
        },
        {
          value: 'files',
          label: t('PerfTrend_files'),
          hint: t('PerfTrendHint_files'),
          series: [bar('PerfTrendErrors', 'errors', defaultColors.Red), bar('PerfTrendSlow', 'slow', defaultColors.Orange)]
        }
      ]}
    />
  );
};

/** 哪个系统、哪个页面慢：等待最久的在前；点系统只看该系统 */
const SlowRank = ({ data, scope }) => {
  const { formatMessage, center } = useAudit();
  const { byApp = [], byPage = [] } = data;
  const [selected, setSelected] = useState('page');
  const multiple = byApp.length > 1;
  const mode = multiple ? selected : 'page';
  const names = Object.fromEntries(getCenterApps(center).map(item => [item.app, item.label]));
  const nameOf = app => names[app] || app;
  const list = (mode === 'app' ? byApp : byPage).map(item => ({ ...item, wait: item.lcp ?? item.fcp ?? item.load }));
  const max = Math.max(...list.map(item => item.wait || 0), 1);
  return (
    <Panel
      className={style.perfPanel}
      title={formatMessage({ id: 'SlowRank' })}
      subtitle={formatMessage({ id: `SlowRankHint_${mode}` })}
      extra={
        multiple ? (
          <Segmented
            size="small"
            className={dashboardStyle.segmented}
            value={mode}
            onChange={setSelected}
            options={['page', 'app'].map(value => ({ value, label: formatMessage({ id: `SlowRank_${value}` }) }))}
          />
        ) : null
      }
    >
      <ShortList
        key={mode}
        emptyText={formatMessage({ id: 'SlowRankEmpty' })}
        items={list.map(item => {
          const { level, cause } = getPageSpeed(item);
          return {
            key: `${item.app}|${item.route || ''}`,
            title: mode === 'app' ? nameOf(item.app) : item.route,
            value: formatDuration(item.wait),
            ratio: (item.wait || 0) / max,
            color: LEVEL_COLORS[level] || NEUTRAL,
            meta: [
              level ? formatMessage({ id: `StageLevel_${level}` }) : null,
              mode === 'page' && multiple ? nameOf(item.app) : null,
              formatMessage({ id: 'SlowRankSamples' }, { count: formatNumber(item.samples) }),
              cause === 'server' ? formatMessage({ id: 'SlowRankCause_server' }) : null
            ]
              .filter(Boolean)
              .join(' · '),
            onClick: mode === 'app' ? () => scope.setQuery({ ...scope.query, app: item.app }) : undefined
          };
        })}
      />
    </Panel>
  );
};

/** 文件排行：未手动切换时，先展示有问题的一类 */
const Files = ({ data }) => {
  const { formatMessage } = useAudit();
  const [selected, setSelected] = useState(null);
  const mode = selected || ['errors', 'slow'].find(key => data[key] > 0) || 'calls';
  const list = data.resources?.[mode] || [];
  const field = mode === 'size' ? 'avgBytes' : mode;
  const max = Math.max(...list.map(item => item[field]), 1);
  return (
    <Panel
      className={style.perfPanel}
      title={formatMessage({ id: 'PageFiles' })}
      subtitle={formatMessage({ id: `FileRankHint_${mode}` })}
      extra={
        <Segmented
          size="small"
          className={dashboardStyle.segmented}
          value={mode}
          onChange={setSelected}
          options={['errors', 'slow', 'size', 'calls'].map(value => ({ value, label: formatMessage({ id: `FileRank_${value}` }) }))}
        />
      }
    >
      <ShortList
        key={mode}
        emptyText={formatMessage({ id: `FileRankEmpty_${mode}` })}
        items={list.map(item => {
          const { name, place } = splitFile(item.route);
          const meta = [
            mode === 'calls' ? null : formatMessage({ id: 'FileCalls' }, { count: formatNumber(item.calls) }),
            formatMessage({ id: 'FileAvg' }, { time: formatDuration(item.avgMs) }),
            mode === 'size' ? null : isBlank(item.avgBytes) ? formatMessage({ id: 'FileSizeUnknown' }) : formatBytes(item.avgBytes),
            place
          ]
            .filter(Boolean)
            .join(' · ');
          return {
            key: item.route,
            title: name,
            value: mode === 'size' ? formatBytes(item.avgBytes) : formatMessage({ id: 'FileTimes' }, { count: formatNumber(item[mode]) }),
            ratio: item[field] / max,
            color: FILE_COLORS[mode],
            meta: (
              <span className={style.perfMeta} title={item.route}>
                {meta}
              </span>
            )
          };
        })}
      />
    </Panel>
  );
};

const FrontendPerf = ({ data, granularity, scope }) => {
  const { formatMessage } = useAudit();
  const front = data || {};
  const speed = getPageSpeed(front.pages);
  const hasSpeed = speed.stages.length > 0;
  const hasFiles = front.calls > 0;
  return (
    <StatsSection
      icon={<ThunderboltOutlined />}
      tone={defaultColors.Blue}
      title={formatMessage({ id: 'FrontendPerf' })}
      caption={formatMessage({ id: 'FrontendPerfHint' })}
    >
      {hasSpeed ? (
        <Speed speed={speed} samples={front.pages.samples} previous={front.previousPages} />
      ) : (
        <Panel>
          <EmptyHint text={formatMessage({ id: 'PageSpeedEmpty' })}>{formatMessage({ id: 'PageSpeedEmptyHint' })}</EmptyHint>
        </Panel>
      )}
      {(hasSpeed || hasFiles) && front.trend?.length ? <PerfTrend trend={front.trend} granularity={granularity} /> : null}
      {hasSpeed || hasFiles ? (
        <div className={classnames({ [style.half]: hasSpeed && hasFiles })}>
          {hasSpeed ? <SlowRank data={front} scope={scope} /> : null}
          {hasFiles ? <Files data={front} /> : null}
        </div>
      ) : null}
    </StatsSection>
  );
};

export default FrontendPerf;
