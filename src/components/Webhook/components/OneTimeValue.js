import { createWithRemoteLoader } from '@kne/remote-loader';
import { Alert, Flex } from 'antd';
import CopyText from './CopyText';
import style from '../style.module.scss';

/**
 * 展示只返回一次的敏感值（签名密钥、轮询凭证、Portal 链接等）
 * items: [{ label, value, copyable = true }]
 */
const OneTimeValue = createWithRemoteLoader({
  modules: ['components-core:InfoPage@CentralContent']
})(({ remoteModules, items, warning, description }) => {
  const [CentralContent] = remoteModules;
  const list = items.filter(item => item && item.value != null && item.value !== '');
  return (
    <Flex vertical gap={16}>
      {warning ? <Alert type="warning" showIcon message={warning} /> : null}
      {description ? <div className={style['muted']}>{description}</div> : null}
      <CentralContent
        col={1}
        dataSource={Object.fromEntries(
          list.map((item, index) => [`value${index}`, item.copyable === false ? String(item.value) : <CopyText value={item.value} wrap />])
        )}
        columns={list.map((item, index) => ({ name: `value${index}`, title: item.label, block: true }))}
      />
    </Flex>
  );
});

/** 用 components-core 的 useModal 打开结果弹窗 */
export const openOneTimeValue = ({ modal, title, ...props }) =>
  modal({
    title,
    size: 'small',
    footer: null,
    children: <OneTimeValue {...props} />
  });

export default OneTimeValue;
