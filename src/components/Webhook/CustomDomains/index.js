import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import CopyText from '../components/CopyText';
import StatusTag from '../components/StatusTag';
import { DOMAIN_SERVICES, DOMAIN_STATUS, TLS_STATUS, getStatus, toPlainOptions } from '../enums';
import { crudApis, mapListFilter, COLUMN_WIDTH } from '../utils';
import createCardRenders from '../components/cardRenders';

const CustomDomains = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, baseUrl, pageProps = {} }) => {
    const [usePreset] = remoteModules;
    const { apis } = usePreset();
    const { formatMessage } = useIntl();

    return (
      <BizUnit
        isNext
        name="webhook-domain-list"
        allowKeywordSearch={false}
        page={Object.assign({ title: formatMessage({ id: 'CustomDomains' }), menu: <Menu baseUrl={baseUrl} /> }, pageProps)}
        apis={crudApis(apis.webhookDomain)}
        getColumns={() => [
          { name: 'domain', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'Domain' }), renderType: 'main' },
          {
            name: 'service',
            width: COLUMN_WIDTH.kind,
            title: formatMessage({ id: 'DomainService' }),
            renderType: 'tag-short',
            getValueOf: item => item.service && { type: 'default', text: item.service }
          },
          {
            name: 'cnameTarget',
            width: COLUMN_WIDTH.url,
            title: formatMessage({ id: 'CnameTarget' }),
            getValueOf: item => <CopyText value={item.cnameTarget} />
          },
          {
            name: 'status',
            width: COLUMN_WIDTH.status,
            title: formatMessage({ id: 'DnsStatus' }),
            renderType: 'status',
            getValueOf: item => getStatus(DOMAIN_STATUS, item.status, formatMessage)
          },
          {
            name: 'tlsStatus',
            width: COLUMN_WIDTH.status,
            title: formatMessage({ id: 'TlsStatus' }),
            renderType: 'status',
            getValueOf: item => getStatus(TLS_STATUS, item.tlsStatus, formatMessage)
          }
        ]}
        getFormInner={({ action }) => (
          <FormFields
            fields={[
              {
                name: 'domain',
                label: formatMessage({ id: 'Domain' }),
                required: true,
                placeholder: 'hooks.example.com',
                disabled: action === 'edit'
              },
              {
                name: 'service',
                label: formatMessage({ id: 'DomainService' }),
                required: true,
                renderType: 'select',
                options: toPlainOptions(DOMAIN_SERVICES)
              },
              { name: 'region', label: formatMessage({ id: 'Region' }) }
            ]}
          />
        )}
        getActionList={({ data }) => [
          { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteDomainConfirm' }, { name: data.domain }) }) }
        ]}
        options={{
          bizName: formatMessage({ id: 'Domain' }),
          createButtonProps: { children: formatMessage({ id: 'CreateDomain' }) },
          mapFilterValue: mapListFilter,
          tableProps: createCardRenders(item => ({
            title: item.domain,
            extra: <StatusTag {...getStatus(DOMAIN_STATUS, item.status, formatMessage)} />,
            subtitle: item.service,
            fields: [
              { label: formatMessage({ id: 'CnameTarget' }), value: <CopyText value={item.cnameTarget} /> },
              { label: formatMessage({ id: 'TlsStatus' }), value: getStatus(TLS_STATUS, item.tlsStatus, formatMessage).text }
            ]
          }))
        }}
      />
    );
  })
);

export default CustomDomains;
