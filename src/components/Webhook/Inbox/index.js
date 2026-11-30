import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import ActionButton from '../components/ActionButton';
import CopyText from '../components/CopyText';
import RecordDetail from '../components/RecordDetail';
import createCardRenders from '../components/cardRenders';
import { formatDateTime, COLUMN_WIDTH } from '../utils';

/** 入站记录：经签名校验后落库的入站 webhook，只读 */
const Inbox = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:Modal@useModal']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset, useModal] = remoteModules;
    const { apis } = usePreset();
    const { formatMessage } = useIntl();
    const modal = useModal();

    const showPayload = item =>
      modal({
        title: formatMessage({ id: 'InboxRecord' }),
        size: 'default',
        footer: null,
        children: (
          <RecordDetail
            fields={[
              { label: formatMessage({ id: 'WebhookId' }), value: <CopyText value={item.webhookId} wrap />, full: true },
              { label: formatMessage({ id: 'EventType' }), value: item.type },
              { label: formatMessage({ id: 'Source' }), value: item.source || item.sourceId },
              { label: formatMessage({ id: 'ReceivedAt' }), value: formatDateTime(item.receivedAt) }
            ]}
            sections={[{ title: formatMessage({ id: 'Payload' }), data: item.payload || {} }]}
          />
        )
      });

    return (
      <BizUnit
        isNext
        name="webhook-inbox-list"
        allowKeywordSearch={false}
        page={Object.assign({ title: formatMessage({ id: 'Inbox' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={{ list: apis.webhookInbox.list }}
        getColumns={() => [
          {
            name: 'webhookId',
            width: COLUMN_WIDTH.id,
            title: formatMessage({ id: 'WebhookId' }),
            renderType: 'main',
            onClick: ({ colItem }) => showPayload(colItem)
          },
          {
            name: 'type',
            width: COLUMN_WIDTH.name,
            title: formatMessage({ id: 'EventType' }),
            renderType: 'tag-short',
            getValueOf: item => item.type && { type: 'default', text: item.type }
          },
          {
            name: 'source',
            width: COLUMN_WIDTH.application,
            title: formatMessage({ id: 'Source' }),
            getValueOf: item => item.source || item.sourceId || '-'
          },
          {
            name: 'receivedAt',
            width: COLUMN_WIDTH.time,
            title: formatMessage({ id: 'ReceivedAt' }),
            getValueOf: item => formatDateTime(item.receivedAt)
          }
        ]}
        getActionList={({ data, ...props }) => [
          { ...props, data, buttonComponent: ActionButton, children: formatMessage({ id: 'ViewPayload' }), onAction: () => showPayload(data) }
        ]}
        options={{
          tableProps: createCardRenders(item => ({
            title: <CopyText value={item.webhookId} />,
            subtitle: item.type,
            fields: [{ label: formatMessage({ id: 'ReceivedAt' }), value: formatDateTime(item.receivedAt) }]
          }))
        }}
      />
    );
  })
);

export default Inbox;
