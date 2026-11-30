import { createWithRemoteLoader } from '@kne/remote-loader';

/** 移动端卡片底部操作：与表格操作列共用同一份动作数组 */
const CardActions = createWithRemoteLoader({
  modules: ['components-core:ButtonGroup']
})(({ remoteModules, list }) => {
  const [ButtonGroup] = remoteModules;
  if (!list || list.length === 0) return null;
  return <ButtonGroup list={list.map(item => Object.assign({ type: 'link', size: 'small' }, item))} moreType="link" />;
});

export default CardActions;
