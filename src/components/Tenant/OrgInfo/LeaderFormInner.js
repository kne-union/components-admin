import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import merge from 'lodash/merge';
import get from 'lodash/get';
import withLocale from '../withLocale';
import OrgFormContext from './OrgFormContext';

const LeaderFormInnerCore = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-core:Global@usePreset']
})(({ remoteModules, apis, orgId, context }) => {
  const [FormInfo, usePreset] = remoteModules;
  const { formatMessage } = useIntl();
  const { plugins } = usePreset();
  const { SuperSelect } = FormInfo.fields;
  const list = [];
  if (apis?.userList) {
    list.push(
      <SuperSelect
        name="leaderUserId"
        label={formatMessage({ id: 'OrgLeader' })}
        api={merge({}, apis.userList, {
          params: merge(
            { perPage: 100, currentPage: 1 },
            apis.userList.params || {},
            orgId ? { filter: { tenantOrgId: orgId } } : {}
          )
        })}
        getSearchProps={({ searchText }) => ({
          filter: { keyword: searchText }
        })}
        pagination={{ paramsType: 'params' }}
        description={formatMessage({ id: 'OrgLeaderMustBeMember' })}
        interceptor="object-output-value"
        valueKey="id"
        labelKey="name"
        single
        allowClear
      />
    );
  }
  const OrgLeaderFormInner = get(plugins, 'tenantAdmin.OrgLeaderFormInner');
  const formBody =
    OrgLeaderFormInner && (OrgLeaderFormInner.$$typeof || typeof OrgLeaderFormInner.type === 'function') ? (
      <OrgLeaderFormInner column={1} list={list} apis={apis} orgId={orgId} />
    ) : (
      <FormInfo column={1} list={list} />
    );
  return (
    <>
      {context && <OrgFormContext {...context} />}
      {formBody}
    </>
  );
});

export default withLocale(LeaderFormInnerCore);
