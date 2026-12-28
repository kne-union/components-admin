import { createWithRemoteLoader } from '@kne/remote-loader';
import { App, Button } from 'antd';
import withLocale from '../../withLocale';
import { useIntl } from '@kne/react-intl';
import { formatSyncSourceLabel } from '../../syncSourceLabels';
import { filterExternalUsers, openSendOrgMessage } from './openSendOrgMessage';

const SendMessage = createWithRemoteLoader({
  modules: ['components-core:FormInfo@useFormModal', 'components-core:FormInfo', 'components-admin:Editor', 'components-core:Global@usePreset']
})(({ remoteModules, apis, selectedRows, onSuccess, size, ...props }) => {
  const [useFormModal, FormInfo, Editor, usePreset] = remoteModules;
  const { ajax } = usePreset();
  const formModal = useFormModal();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();

  const externalUsers = filterExternalUsers(selectedRows);
  const syncSource = externalUsers.length > 0 ? externalUsers[0].syncSource : null;
  const sourceLabel = formatSyncSourceLabel(syncSource, formatMessage);

  const handleClick = () => {
    openSendOrgMessage({
      formModal,
      FormInfo,
      Editor,
      ajax,
      apis,
      formatMessage,
      message,
      selectedRows,
      onSuccess
    });
  };

  return (
    <Button size={size} disabled={externalUsers.length === 0} {...props} onClick={handleClick}>
      {formatMessage({ id: 'SendOrgMessage' }, { type: sourceLabel })}
    </Button>
  );
});

export default withLocale(SendMessage);
