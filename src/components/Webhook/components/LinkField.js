import { useIntl } from '@kne/react-intl';
import { App, Button, Input, Space } from 'antd';
import { CopyOutlined, ExportOutlined, LinkOutlined } from '@ant-design/icons';
import style from '../style.module.scss';

/** 单行只读链接：超长省略，右侧复制；传 openText 时追加「新窗口打开」按钮 */
const LinkField = ({ value, openText }) => {
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    message.success(formatMessage({ id: 'CopySuccess' }));
  };
  return (
    <Space.Compact block>
      <Input
        readOnly
        value={value}
        prefix={<LinkOutlined className={style['muted']} />}
        className={style['link-input']}
        onFocus={event => event.target.select()}
      />
      <Button icon={<CopyOutlined />} onClick={copy}>
        {formatMessage({ id: 'Copy' })}
      </Button>
      {openText ? (
        <Button type="primary" icon={<ExportOutlined />} href={value} target="_blank" rel="noreferrer">
          {openText}
        </Button>
      ) : null}
    </Space.Compact>
  );
};

export default LinkField;
