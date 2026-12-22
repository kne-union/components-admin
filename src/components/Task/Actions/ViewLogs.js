import { createWithRemoteLoader } from '@kne/remote-loader';
import { useState } from 'react';
import { Button, Empty } from 'antd';
import style from '../style.module.scss';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import JsonView from '@kne/json-view';
import '@kne/json-view/dist/index.css';

const ViewLogs = createWithRemoteLoader({
  modules: ['components-core:Modal@useModal', 'components-core:InfoPage@Flow', 'components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, data, ...props }) => {
    const [useModal, Flow, usePreset] = remoteModules;
    const { formatMessage } = useIntl();
    const modal = useModal();
    const { apis, ajax } = usePreset();
    const [loading, setLoading] = useState(false);

    const columns = [
      {
        name: 'message',
        title: formatMessage({ id: 'Message' }),
        type: 'title'
      },
      {
        name: 'title',
        title: formatMessage({ id: 'LogItem' }),
        type: 'subTitle',
        format: 'datetime'
      },
      {
        name: 'data',
        type: 'content',
        render: data => {
          if (!data) return null;
          return <JsonView data={data} collapsedFrom={1} />;
        }
      }
    ];

    return (
      <Button
        {...props}
        loading={loading}
        onClick={async () => {
          setLoading(true);
          try {
            const { data: resData } = await ajax(Object.assign({}, apis.task.logs, { params: { taskId: data?.id } }));
            if (resData.code !== 0) {
              return;
            }
            const logs = resData.data?.pageData || [];
            const dataSource = logs.map(log => ({
              title: log.createdAt,
              message: log.message,
              data: log.data
            }));
            modal({
              title: formatMessage({ id: 'ViewLogsTitle' }),
              footer: null,
              children:
                dataSource.length > 0 ? (
                  <Flow dataSource={dataSource} columns={columns} direction="vertical" size="small" current={dataSource.length - 1} progressDot />
                ) : (
                  <Empty description={formatMessage({ id: 'NoData' })} />
                )
            });
          } finally {
            setLoading(false);
          }
        }}
      />
    );
  })
);

export default ViewLogs;
