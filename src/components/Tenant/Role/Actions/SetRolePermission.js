import { createWithRemoteLoader } from '@kne/remote-loader';
import { Button } from 'antd';
import merge from 'lodash/merge';
import TenantPermission from '../../TenantPermission';
import withLocale from '../../withLocale';
import { useIntl } from '@kne/react-intl';

const SetRolePermissionInner = createWithRemoteLoader({
  modules: ['components-core:Modal@useModal']
})(({ remoteModules, onSuccess, data, apis, options, getFormInner, readOnly = false, ...props }) => {
  const [useModal] = remoteModules;
  const modal = useModal();
  const { formatMessage } = useIntl();
  return (
    <Button
      {...props}
      onClick={() => {
        modal({
          title: formatMessage({ id: readOnly ? 'ViewRolePermission' : 'SetRolePermission' }),
          size: 'large',
          footer: null,
          bodyScroll: false,
          noPadding: false,
          children: (
            <TenantPermission
              disabled={readOnly}
              apis={{
                list: merge({}, apis.permissionList, {
                  params: {
                    id: data.id
                  }
                }),
                save: merge({}, apis.permissionSave, {
                  data: {
                    id: data.id
                  }
                })
              }}
            />
          )
        });
      }}
    />
  );
});

export default withLocale(SetRolePermissionInner);
