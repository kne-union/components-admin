import { createWithRemoteLoader } from '@kne/remote-loader';
import { useState } from 'react';
import { Button } from 'antd';
import withLocale from '../withLocale';
import { useIntl } from '@kne/react-intl';
import JsonView from '@kne/json-view';
import '@kne/json-view/dist/index.css';
import loadTaskDetail from './loadTaskDetail';

const ErrorDetail = createWithRemoteLoader({
  modules: ['components-core:Modal@useModal', 'components-core:InfoPage', 'components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, data, ...props }) => {
    const [useModal, InfoPage, usePreset] = remoteModules;
    const { formatMessage } = useIntl();
    const modal = useModal();
    const { apis, ajax } = usePreset();
    const [loading, setLoading] = useState(false);

    return (
      <Button
        {...props}
        loading={loading}
        onClick={async () => {
          setLoading(true);
          try {
            const task = await loadTaskDetail({ apis, ajax, id: data?.id });
            if (!task) {
              return;
            }
            modal({
              title: formatMessage({ id: 'ErrorDetailTitle' }),
              footer: null,
              children: (
                <InfoPage>
                  <InfoPage.Part title={formatMessage({ id: 'InputParams' })}>
                    <JsonView data={task.input} collapsedFrom={1} />
                  </InfoPage.Part>
                  <InfoPage.Part title={formatMessage({ id: 'ErrorInfo' })}>
                    <JsonView data={task.error} collapsedFrom={1} />
                  </InfoPage.Part>
                </InfoPage>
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

export default ErrorDetail;
