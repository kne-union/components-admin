import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { Select, Space, Typography } from 'antd';
import { CloudServerOutlined } from '@ant-design/icons';
import { useEnvironment } from '../EnvironmentContext';
import { normalizeEnvironmentList } from '../utils';
import style from '../style.module.scss';

/** 侧栏顶部环境切换；选项来自 environment/list */
const EnvironmentSwitcher = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules }) => {
  const [usePreset] = remoteModules;
  const { apis } = usePreset();
  const { formatMessage } = useIntl();
  const { current, select, clear } = useEnvironment();

  return (
    <Fetch
      {...Object.assign({}, apis.webhookEnvironment.list, {
        transformData: data => normalizeEnvironmentList(data)
      })}
      data={{}}
      render={({ data }) => {
        const list = data?.pageData || [];
        const options = list.map(item => ({
          value: String(item.id),
          label: item.name || item.uid || String(item.id),
          env: item
        }));
        return (
          <div className={style['env-switcher']}>
            <Space size={6} className={style['env-switcher-label']}>
              <CloudServerOutlined />
              <Typography.Text type="secondary">{formatMessage({ id: 'CurrentEnvironment' })}</Typography.Text>
            </Space>
            <Select
              allowClear
              placeholder={formatMessage({ id: 'AllEnvironments' })}
              value={current?.id != null ? String(current.id) : undefined}
              options={options}
              onChange={(value, option) => {
                if (!value) {
                  clear();
                  return;
                }
                select(option?.env || list.find(item => String(item.id) === String(value)));
              }}
              style={{ width: '100%' }}
            />
          </div>
        );
      }}
    />
  );
});

export default EnvironmentSwitcher;
