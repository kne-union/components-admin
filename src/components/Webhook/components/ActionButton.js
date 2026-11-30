import { createWithRemoteLoader } from '@kne/remote-loader';

/**
 * BizUnit getActionList 自定义动作的 buttonComponent。
 * 动作收进「更多」下拉时只有 buttonComponent 自带的点击能生效，裸 { onClick } 对象点击无响应。
 * onAction({ data, onSuccess }) 返回 Promise 时按钮显示 loading；传 confirm 时先二次确认。
 */
const ActionButton = createWithRemoteLoader({
  modules: ['components-core:LoadingButton', 'components-core:ConfirmButton']
})(({ remoteModules, data, apis, onSuccess, options, getFormInner, fetchOptions, onAction, confirm, isDelete, ...props }) => {
  const [LoadingButton, ConfirmButton] = remoteModules;
  const onClick = () => onAction && onAction({ data, onSuccess });
  if (confirm) {
    return <ConfirmButton {...props} message={confirm} isDelete={!!isDelete} onClick={onClick} />;
  }
  return <LoadingButton {...props} onClick={onClick} />;
});

export default ActionButton;
