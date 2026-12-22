import { createWithRemoteLoader } from '@kne/remote-loader';
import { App, theme } from 'antd';
import { CaretRightOutlined, PauseOutlined } from '@ant-design/icons';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';

/** 暂停 / 启动周期计划：action 为 pause 或 resume；图标与文字按动作着色：暂停为警告色，启动为成功色 */
const ToggleScheduleInner = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:ConfirmButton']
})(({ remoteModules, data, action, onSuccess, children, ...props }) => {
  const [usePreset, ConfirmButton] = remoteModules;
  const { formatMessage } = useIntl();
  const { apis, ajax } = usePreset();
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const isPause = action === 'pause';
  const color = isPause ? token.colorWarning : token.colorSuccess;
  // 表格操作列里按钮是 block 布局，gap 不生效，用图标右边距隔开文字
  const iconStyle = { marginInlineEnd: token.marginXXS };
  const label = children || formatMessage({ id: isPause ? 'PauseSchedule' : 'ResumeSchedule' });
  return (
    <ConfirmButton
      {...props}
      style={Object.assign({}, props.style, { color })}
      icon={isPause ? <PauseOutlined style={iconStyle} /> : <CaretRightOutlined style={iconStyle} />}
      message={formatMessage({ id: isPause ? 'ConfirmPauseSchedule' : 'ConfirmResumeSchedule' })}
      isDelete={false}
      onClick={async () => {
        const { data: resData } = await ajax(
          Object.assign({}, isPause ? apis.task.pauseSchedule : apis.task.resumeSchedule, {
            data: { type: data.type, targetType: data.targetType ?? undefined, targetId: data.targetId ?? undefined }
          })
        );
        if (resData.code !== 0) {
          return;
        }
        message.success(formatMessage({ id: isPause ? 'PauseScheduleSuccess' : 'ResumeScheduleSuccess' }));
        onSuccess && onSuccess();
      }}
    >
      {label}
    </ConfirmButton>
  );
});

const ToggleSchedule = withLocale(ToggleScheduleInner);
export default ToggleSchedule;
