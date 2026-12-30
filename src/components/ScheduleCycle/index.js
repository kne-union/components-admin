import { createWithRemoteLoader } from '@kne/remote-loader';
import { useMemo } from 'react';
import { InputNumber, Select, Space } from 'antd';
import { useIntl } from '@kne/react-intl';
import withLocale from './withLocale';
import { HOUR_STEPS, TIME_OPTIONS, TIME_UNITS, WEEKDAYS, needsSendAt, normalizeSendAt, normalizeWeekday, unitOptions } from './scheduleCycle';
import style from './style.module.scss';

export { DEFAULT_SEND_AT, formatScheduleCycleLabel, needsSendAt, normalizeSchedule, normalizeSendAt, normalizeWeekday } from './scheduleCycle';

const CycleControl = ({ value, onChange, disabled, units, hourSteps }) => {
  const { formatMessage } = useIntl();
  const cycle = Object.assign({ every: 1, unit: units[0] }, value);
  const change = patch => onChange(Object.assign({}, cycle, patch));

  return (
    <div className={style.cycle}>
      <div className={style.row}>
        <span>{formatMessage({ id: 'ScheduleCyclePrefix' })}</span>
        <Space.Compact>
          {cycle.unit === 'hour' ? (
            <Select
              className={style.every}
              aria-label={formatMessage({ id: 'ScheduleCycleEvery' })}
              disabled={disabled}
              value={cycle.every}
              options={hourSteps.map(step => ({ value: step, label: step }))}
              onChange={every => change({ every })}
            />
          ) : (
            <InputNumber
              className={style.every}
              aria-label={formatMessage({ id: 'ScheduleCycleEvery' })}
              disabled={disabled}
              value={cycle.every}
              min={1}
              precision={0}
              onChange={every => change({ every })}
              onBlur={() => {
                if (!cycle.every) {
                  change({ every: 1 });
                }
              }}
            />
          )}
          <Select
            className={style.unit}
            aria-label={formatMessage({ id: 'ScheduleCycleUnit' })}
            disabled={disabled}
            value={cycle.unit}
            options={unitOptions(units, formatMessage)}
            onChange={unit => change(unit === 'hour' && !hourSteps.includes(cycle.every) ? { unit, every: hourSteps[0] } : { unit })}
          />
        </Space.Compact>
        {cycle.unit === 'week' && (
          <Select
            className={style.weekday}
            aria-label={formatMessage({ id: 'ScheduleCycleWeekday' })}
            disabled={disabled}
            value={normalizeWeekday(cycle.weekday)}
            options={WEEKDAYS.map(weekday => ({ value: weekday, label: formatMessage({ id: `ScheduleCycleWeekday${weekday}` }) }))}
            onChange={weekday => change({ weekday })}
          />
        )}
        {needsSendAt(cycle.unit) && (
          <Select
            className={style.time}
            aria-label={formatMessage({ id: 'ScheduleCycleTime' })}
            disabled={disabled}
            value={normalizeSendAt(cycle.sendAt)}
            options={TIME_OPTIONS}
            onChange={sendAt => change({ sendAt })}
          />
        )}
        <span>{formatMessage({ id: 'ScheduleCycleSuffix' })}</span>
      </div>
      {(cycle.unit === 'month' || cycle.unit === 'year') && <div className={style.hint}>{formatMessage({ id: 'ScheduleCycleDateHint' })}</div>}
    </div>
  );
};

/** 自动任务周期字段，值为 { every, unit, weekday, sendAt }，提交前用 normalizeSchedule 整理 */
const ScheduleCycleField = createWithRemoteLoader({
  modules: ['components-core:FormInfo@hooks']
})(({ remoteModules, units = TIME_UNITS, hourSteps = HOUR_STEPS, ...props }) => {
  const [hooks] = remoteModules;
  const { formatMessage } = useIntl();
  const render = hooks.useDecorator(Object.assign({ label: formatMessage({ id: 'ScheduleCycleLabel' }) }, props));
  // 引用保持稳定，避免输入时控件重新挂载而丢失焦点
  const Control = useMemo(
    () =>
      ({ value, onChange, disabled }) => <CycleControl value={value} onChange={onChange} disabled={disabled} units={units} hourSteps={hourSteps} />,
    [units, hourSteps]
  );
  return render(Control);
});

export default withLocale(ScheduleCycleField);
