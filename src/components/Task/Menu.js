import { createWithRemoteLoader } from '@kne/remote-loader';
import withLocale from './withLocale';
import { useIntl } from '@kne/react-intl';
import { DashboardOutlined, FieldTimeOutlined, UnorderedListOutlined, UserOutlined } from '@ant-design/icons';

const Menu = createWithRemoteLoader({
  modules: ['components-core:Menu']
})(withLocale(({ remoteModules, baseUrl }) => {
  const [Menu] = remoteModules;
  const { formatMessage } = useIntl();

  return (
    <Menu
      items={[
        { label: formatMessage({ id: 'Dashboard' }), key: 'dashboard', path: `${baseUrl}/task`, icon: <DashboardOutlined /> },
        {
          label: formatMessage({ id: 'AllTask' }),
          key: 'task',
          path: `${baseUrl}/task/all`,
          icon: <UnorderedListOutlined />
        },
        { label: formatMessage({ id: 'MyTask' }), key: 'myTask', path: `${baseUrl}/task/my`, icon: <UserOutlined /> },
        { label: formatMessage({ id: 'ScheduleTask' }), key: 'scheduleTask', path: `${baseUrl}/task/schedule`, icon: <FieldTimeOutlined /> }
      ]}
    />
  );
}));

export default Menu;
